-- v61: يُسمح بحفظ/تصحيح البريد قبل تأكيده، ويُقفل بعد التأكيد (التغيير بطلب للإدارة)
create or replace function public.update_profile(p_id uuid, p_token text, p jsonb) returns boolean
language plpgsql security definer set search_path to 'public' as $$
declare pr providers; q jsonb := p - 'whatsapp';
begin
  select * into pr from providers where id = p_id and token = p_token;
  if not found then raise exception 'forbidden'; end if;
  if pr.email_verified and pr.email is not null then q := q - 'email'; end if;
  if pr.birth_date is not null then q := q - 'birth_date'; end if;
  perform apply_profile(p_id, q, false);
  return true;
end $$;
