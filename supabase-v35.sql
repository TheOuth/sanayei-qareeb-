-- v35: تثبيت search_path لثلاث دوال مساعدة
alter function public.client_ip() set search_path = public;
alter function public.tier_rank(text) set search_path = public;
alter function public.tier_name_ar(text) set search_path = public;
