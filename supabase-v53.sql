-- v53: تثبيت search_path لدالة client_ip (تحذير function_search_path_mutable من فاحص Supabase)
-- الدالة تستعمل دوال pg_catalog فقط فلا حاجة لأي مخطط آخر.
alter function public.client_ip() set search_path = '';
