import copy, json, os, pathlib, tempfile, unittest
from common import *


class DiffTests(unittest.TestCase):
    def setUp(self):
        self.t = pathlib.Path(tempfile.mkdtemp())

    def diff(self, ref, cand, *extra):
        r = write_json(self.t / 'ref.json', ref); c = write_json(self.t / 'cand.json', cand)
        return run('structure_diff.py', r, c, *extra)

    def test_identical_passes(self):
        code, out, err = self.diff(base_capture(), base_capture())
        self.assertEqual(code, 0, out + err); self.assertIn('IDENTICAL', out)

    def test_missing_function_fails(self):
        cand = base_capture(funcs=[func_entry('f_one')])
        code, out, _ = self.diff(base_capture(), cand)
        self.assertEqual(code, 1); self.assertIn('MISSING  func:public.f_two(p text)', out)

    def test_extra_object_fails(self):
        cand = base_capture(); cand.append(func_entry('f_extra'))
        code, out, _ = self.diff(base_capture(), cand)
        self.assertEqual(code, 1); self.assertIn('EXTRA    func:public.f_extra()', out)

    def test_changed_function_body_fails_and_shows_diff(self):
        cand = base_capture(funcs=[func_entry('f_one', body='select 999'), func_entry('f_two', 'p text', 'select 2')])
        code, out, _ = self.diff(base_capture(), cand)
        self.assertEqual(code, 1); self.assertIn('CHANGED  func:public.f_one()', out); self.assertIn('select 999', out)

    def test_changed_function_security_mode_fails(self):
        cand = base_capture(funcs=[func_entry('f_one', secdef=False), func_entry('f_two', 'p text', 'select 2')])
        code, out, _ = self.diff(base_capture(), cand)
        self.assertEqual(code, 1); self.assertIn('secdef', out)

    def test_structural_change_column_type_fails(self):
        cand = base_capture()
        for x in cand:
            if x['k'] == 'col:public.t1.name': x['type'] = 'integer'
        code, out, _ = self.diff(base_capture(), cand)
        self.assertEqual(code, 1); self.assertIn("type: 'text' -> 'integer'", out)

    def test_unexplained_privilege_difference_fails(self):
        cand = base_capture(funcs=[func_entry('f_one', anon=True), func_entry('f_two', 'p text', 'select 2')])
        code, out, _ = self.diff(base_capture(), cand)
        self.assertEqual(code, 1); self.assertIn('anon', out)

    def test_documented_substitution_is_explained(self):
        ref = base_capture(funcs=[func_entry('f_one', body=f"select '{PROD_REF}'")])
        cand = base_capture(funcs=[func_entry('f_one', body=f"select '{DEV_REF}'")])
        rules = {'version': 1, 'substitutions': [{'from': PROD_REF, 'to': DEV_REF, 'keys': ['func:public.f_one()'], 'reason': 'documented sanitization'}]}
        rp = write_json(self.t / 'rules.json', rules)
        code, out, _ = self.diff(ref, cand, '--sanitized', rp)
        self.assertEqual(code, 0, out); self.assertIn('EXPLAINED  func:public.f_one()', out)

    def test_substitution_does_not_hide_other_changes(self):
        ref = base_capture(funcs=[func_entry('f_one', body=f"select '{PROD_REF}'")])
        cand = base_capture(funcs=[func_entry('f_one', body=f"select '{DEV_REF}' || 'tampered'")])
        rules = {'version': 1, 'substitutions': [{'from': PROD_REF, 'to': DEV_REF, 'keys': ['func:public.f_one()'], 'reason': 'documented'}]}
        code, out, _ = self.diff(ref, cand, '--sanitized', write_json(self.t / 'rules.json', rules))
        self.assertEqual(code, 1); self.assertIn('CHANGED', out)

    def test_unused_rule_fails(self):
        rules = {'version': 1, 'substitutions': [{'from': 'not-there', 'to': 'x', 'keys': ['func:public.f_one()'], 'reason': 'r'}]}
        code, out, _ = self.diff(base_capture(), base_capture(), '--sanitized', write_json(self.t / 'rules.json', rules))
        self.assertEqual(code, 1); self.assertIn('UNUSED RULE', out)

    def test_allowed_difference_needs_reason_and_matches_exactly(self):
        cand = base_capture()
        for x in cand:
            if x['k'] == 'meta:server': x['major'] = 17
            if x['k'] == 'ext:pgcrypto': x['version'] = '1.4'
        rules = {'version': 1, 'allowed_differences': [{'key': 'ext:pgcrypto', 'field': 'version', 'reference': '1.3', 'candidate': '1.4', 'reason': 'platform version'}]}
        code, out, _ = self.diff(base_capture(), cand, '--sanitized', write_json(self.t / 'rules.json', rules))
        self.assertEqual(code, 0, out); self.assertIn('EXPLAINED  ext:pgcrypto', out)
        bad = {'version': 1, 'allowed_differences': [{'key': 'ext:pgcrypto', 'field': 'version', 'reason': ''}]}
        code, out, err = self.diff(base_capture(), cand, '--sanitized', write_json(self.t / 'rules2.json', bad))
        self.assertEqual(code, 2, out + err)

    def test_major_version_difference_is_not_silent(self):
        cand = base_capture()
        cand[0] = {'k': 'meta:server', 'major': 15, 'version': 'PostgreSQL 15.x'}
        code, out, err = self.diff(base_capture(), cand)
        self.assertEqual(code, 1); self.assertIn('major', out + err)

    def test_malformed_inputs_exit_2(self):
        for name, content in [('empty', '[]'), ('notjson', '{{{'), ('nokey', '[{"x":1}]'), ('nometa', '[{"k":"a"}]'),
                              ('dupkey', json.dumps([{'k': 'meta:server', 'major': 17}, {'k': 'a'}, {'k': 'a'}]))]:
            p = self.t / f'{name}.json'; p.write_text(content)
            good = write_json(self.t / 'good.json', base_capture())
            code, out, err = run('structure_diff.py', good, str(p))
            self.assertEqual(code, 2, f'{name}: {out}{err}')

    def test_tampered_or_truncated_definition_exit_2(self):
        bad = base_capture(); 
        for x in bad:
            if x['k'].startswith('func:public.f_one'): x['def'] = x['def'][:-10]   # truncated: md5/len no longer match
        code, out, err = self.diff(base_capture(), bad)
        self.assertEqual(code, 2); self.assertIn('md5', err)

    def test_missing_file_exit_2(self):
        code, out, err = run('structure_diff.py', str(self.t / 'nope1.json'), str(self.t / 'nope2.json'))
        self.assertEqual(code, 2)

    def test_scope_limits_comparison(self):
        cand = base_capture(funcs=[func_entry('f_one')])
        code, out, _ = self.diff(base_capture(), cand, '--scope', 'col,rel')
        self.assertEqual(code, 0, out)

    def test_supabase_wrapper_and_psql_formats_load(self):
        cap = base_capture()
        wrapped = {'result': 'Below...\n<untrusted-data-abc>\n' + json.dumps([{'capture': cap}]) + '\n</untrusted-data-abc>\n\nUse this'}
        a = write_json(self.t / 'a.json', wrapped)
        (self.t / 'b.txt').write_text(json.dumps(cap) + '\n')
        code, out, err = run('structure_diff.py', a, str(self.t / 'b.txt'))
        self.assertEqual(code, 0, out + err)


if __name__ == '__main__':
    unittest.main()
