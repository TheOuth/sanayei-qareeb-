#!/usr/bin/env python3
"""Run all Phase 3.2-D tests:  python3 -I run_tests.py [-v] [pattern]. Files + a disposable local PostgreSQL only; no network, no production.
Tests that need a local PostgreSQL server are SKIPPED (and reported as skipped, never as passed) when none can be started."""
import pathlib, sys, unittest
here = pathlib.Path(__file__).resolve().parent / 'tests'
sys.path.insert(0, str(here))
pattern = next((a for a in sys.argv[1:] if not a.startswith('-')), 'test_*.py')
suite = unittest.defaultTestLoader.discover(str(here), pattern=pattern, top_level_dir=str(here))
res = unittest.TextTestRunner(verbosity=2 if '-v' in sys.argv else 1).run(suite)
print(f'SUMMARY ran={res.testsRun} failures={len(res.failures)} errors={len(res.errors)} skipped={len(res.skipped)} passed={res.testsRun - len(res.failures) - len(res.errors) - len(res.skipped)}')
sys.exit(0 if res.wasSuccessful() else 1)
