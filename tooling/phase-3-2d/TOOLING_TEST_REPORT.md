# Test report (Phase 3.2-D)

Environment: local PostgreSQL 16.15 (disposable cluster, unix socket, /var/tmp, removed after run); Python 3 (`-I`). No network, no Supabase.
Command: `python3 -I run_tests.py -v`
**Result: ran=52 failures=0 errors=0 skipped=0 passed=52**

| File | Tests | Passed |
|---|---|---|
| test_structure_diff.py (synthetic captures) | 17 | 17 |
| test_sanitize_schema.py (files, incl. real snapshot) | 24 | 24 |
| test_db_tools.py (disposable local PG) | 11 | 11 |

Bug found and fixed during testing: `isolation_check.sql` kept the placeholder text in its own check, so replacing the placeholder made check 1 fail even with a valid ref (fixed with a split literal; test `test_isolation_passes_on_clean_dev` covers it).

Negative tests included: tampered capture, malformed input, external URL, unknown Supabase project, secret-like content (not printed), dynamic URL, dangerous statements, seed on production-like state (4 cases, DB unchanged), isolation on 8 hazard cases and on a production-like DB, placeholder/prod-as-dev refused.

Not covered: see TOOLING_LIMITATIONS.md (Supabase hosted services, PG17, pg_cron/pg_net/storage present-branch, real full schema).

## Test list
```
test_capture_detects_structure_changes .. ok
test_capture_is_read_only_and_diffable .. ok
test_capture_misses_nothing_it_claims_to_cover .. ok
test_isolation_fails_on_a_production_like_database .. ok
test_isolation_fails_on_each_hazard .. ok
test_isolation_handles_missing_cron_net_storage_as_documented .. ok
test_isolation_output_never_contains_secret_values .. ok
test_isolation_passes_on_clean_dev .. ok
test_isolation_refuses_placeholder_and_prod_as_dev .. ok
test_seed_aborts_on_production_like_state_and_writes_nothing .. ok
test_seed_on_clean_dev_db_is_minimal_and_idempotent .. ok
test_bad_ref_format_and_missing_input_and_output_inside_input .. ok
test_case_insensitive_prod_ref .. ok
test_dangerous_statements_rejected .. ok
test_data_statement_rejected_in_schema_mode .. ok
test_dev_equal_prod_rejected .. ok
test_dynamic_url_construction_rejected .. ok
test_http_call_without_literal_url_rejected .. ok
test_input_files_never_modified .. ok
test_non_empty_output_dir_refused_without_force .. ok
test_non_utf8_file_rejected .. ok
test_only_documented_changes_are_made .. ok
test_prod_push_url_replaced .. ok
test_prod_ref_in_comment_is_redacted .. ok
test_prod_storage_url_replaced .. ok
test_real_seed_file_passes_seed_mode .. ok
test_real_snapshot_functions_are_sanitized_exactly_as_expected .. ok
test_second_prod_ref_can_be_supplied .. ok
test_secret_like_content_rejected_and_never_printed .. ok
test_seed_mode_rules .. ok
test_unexpected_external_url_rejected .. ok
test_unknown_supabase_project_rejected .. ok
test_unrelated_content_untouched .. ok
test_unterminated_dollar_quote_is_a_sanitization_failure .. ok
test_unterminated_string_rejected .. ok
test_allowed_difference_needs_reason_and_matches_exactly .. ok
test_changed_function_body_fails_and_shows_diff .. ok
test_changed_function_security_mode_fails .. ok
test_documented_substitution_is_explained .. ok
test_extra_object_fails .. ok
test_identical_passes .. ok
test_major_version_difference_is_not_silent .. ok
test_malformed_inputs_exit_2 .. ok
test_missing_file_exit_2 .. ok
test_missing_function_fails .. ok
test_scope_limits_comparison .. ok
test_structural_change_column_type_fails .. ok
test_substitution_does_not_hide_other_changes .. ok
test_supabase_wrapper_and_psql_formats_load .. ok
test_tampered_or_truncated_definition_exit_2 .. ok
test_unexplained_privilege_difference_fails .. ok
test_unused_rule_fails .. ok
```
