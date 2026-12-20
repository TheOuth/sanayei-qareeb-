-- v64: السماح بحالتي doc_requested و doc_sent في providers.gray_status (كان القيد يرفضهما فيفشل تأكيد البريد)
alter table public.providers drop constraint providers_gray_status_check;
alter table public.providers add constraint providers_gray_status_check check (gray_status = any (array['none','pending','doc_requested','doc_sent','approved','rejected']));
-- v63: حذف مجدول للوثائق والإيصالات (انظر migration purge_cron_v63)
