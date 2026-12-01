import json, pathlib, subprocess, sys, tempfile, unittest
T = pathlib.Path(__file__).resolve().parent.parent / 'dump_review.py'
SYN = """--
SET statement_timeout = 0;
SELECT pg_catalog.set_config('search_path', '', false);
CREATE EXTENSION IF NOT EXISTS pgcrypto WITH SCHEMA extensions;
CREATE TABLE public.t1 (
    id uuid NOT NULL,
    name text DEFAULT 'a;b' NOT NULL
);
CREATE FUNCTION public.f1(p text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER AS $$ begin perform 1; -- ; in comment
end $$;
CREATE INDEX t1_idx ON public.t1 USING btree (name);
ALTER TABLE ONLY public.t1 ADD CONSTRAINT t1_pkey PRIMARY KEY (id);
ALTER TABLE public.t1 ENABLE ROW LEVEL SECURITY;
CREATE TRIGGER trg1 AFTER INSERT ON public.t1 FOR EACH ROW EXECUTE FUNCTION public.f1();
GRANT EXECUTE ON FUNCTION public.f1(p text) TO service_role;
"""

def run(text, *extra):
    with tempfile.TemporaryDirectory() as d:
        p = pathlib.Path(d) / 'x.sql'; p.write_text(text)
        r = subprocess.run([sys.executable, '-I', str(T), str(p), *extra], capture_output=True, text=True)
        return r.returncode, r.stdout + r.stderr

class DumpReviewTests(unittest.TestCase):
    def test_clean_schema_only_passes_and_inventories(self):
        c, o = run(SYN); self.assertEqual(c, 0, o)
        for s in ('tables=1', 'functions=1', 'triggers=1', 'indexes=1', 'constraints=1', 'rls_tables=1', 'extensions=1', 'columns=2'): self.assertIn(s, o)
    def test_data_blocks(self):
        for stmt in ("COPY public.t1 (id) FROM stdin;\n1\n\\.\n", "INSERT INTO public.t1 VALUES (1);"):
            c, o = run(SYN + stmt)
            self.assertEqual(c, 1, o)
    def test_drop_and_server_level_block(self):
        for stmt in ('DROP TABLE public.t1;', 'CREATE ROLE evil;', 'TRUNCATE public.t1;'):
            self.assertEqual(run(SYN + stmt)[0], 1)
    def test_secret_blocks_and_is_not_printed(self):
        s = 'xkeysib-' + 'ab12cd34' * 4
        c, o = run(SYN + f"COMMENT ON TABLE public.t1 IS '{s}';"); self.assertEqual(c, 1); self.assertNotIn(s, o)
    def test_prod_ref_and_urls_are_flagged_for_review(self):
        c, o = run(SYN.replace("'a;b'", "'https://" + 'pwqtvixj' + "kpvyajqmfqpa.supabase.co/functions/v1/send-push'"))
        self.assertIn('PRODUCTION_REF', o); self.assertIn('URL_HOST', o)
    def test_unterminated_and_invalid_utf8_fail_closed(self):
        self.assertEqual(run(SYN + "SELECT '")[0], 1); self.assertIn('FATAL', run(SYN + "SELECT '")[1])
        with tempfile.TemporaryDirectory() as d:
            p = pathlib.Path(d) / 'b.sql'; p.write_bytes(b'\xff\xfe')
            self.assertEqual(subprocess.run([sys.executable, '-I', str(T), str(p)], capture_output=True).returncode, 1)
    def test_unknown_statement_blocks_and_input_unmodified(self):
        with tempfile.TemporaryDirectory() as d:
            p = pathlib.Path(d) / 'x.sql'; p.write_text(SYN + 'VACUUM;'); h = p.read_bytes()
            r = subprocess.run([sys.executable, '-I', str(T), str(p)], capture_output=True, text=True)
            self.assertEqual(r.returncode, 1); self.assertEqual(p.read_bytes(), h)
    def test_missing_file_and_usage_exit_2(self):
        self.assertEqual(subprocess.run([sys.executable, '-I', str(T), '/nonexistent.sql'], capture_output=True).returncode, 2)
        self.assertEqual(subprocess.run([sys.executable, '-I', str(T)], capture_output=True).returncode, 2)
    def test_snapshot_comparison_reports_missing_extra_and_body_mismatch(self):
        with tempfile.TemporaryDirectory() as d:
            r = pathlib.Path(d)
            for sub in ('00_metadata', '01_extensions', '02_tables', '03_constraints_indexes', '04_functions', '05_triggers'): (r / sub).mkdir()
            (r / '00_metadata/functions_manifest.json').write_text(json.dumps([{'n': 'f1', 'file': 'f1.sql'}, {'n': 'gone', 'file': 'gone.sql'}]))
            (r / '04_functions/f1.sql').write_text('CREATE FUNCTION public.f1() AS $$ DIFFERENT $$;'); (r / '04_functions/gone.sql').write_text('CREATE FUNCTION gone() AS $$ x $$;')
            (r / '02_tables/tables.json').write_text(json.dumps([{'name': 't1', 'kind': 'r', 'rls': True, 'cols': [{'n': 'id'}, {'n': 'name'}, {'n': 'extra'}]}]))
            (r / '03_constraints_indexes/indexes.txt').write_text('CREATE INDEX t1_idx ON x;\n'); (r / '03_constraints_indexes/constraints.txt').write_text('t1\tt1_pkey\tp\tx\n')
            (r / '05_triggers/t.txt').write_text('-- t1.trg1 enabled=O function=f1\n'); (r / '01_extensions/extensions.txt').write_text('pgcrypto 1.3 (schema extensions)\n')
            c, o = run(SYN, '--snapshot', str(r))
            self.assertEqual(c, 1, o); self.assertIn('MISSING gone', o); self.assertIn('MISSING t1.extra', o); self.assertIn('function bodies differing from snapshot: 1', o)

if __name__ == '__main__': unittest.main()
