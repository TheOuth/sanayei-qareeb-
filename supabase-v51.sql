-- v51: توحيد زمن الرد عند الدخول (لا فرق بين حساب غير موجود وكلمة سر خاطئة)
do $$ declare f text; d text; begin
  foreach f in array array['public.account_login(text,text,text)','public.provider_login(text,text)'] loop
    d := pg_get_functiondef(f::regprocedure);
    d := replace(d, 'pg_sleep(1.5)', 'pg_sleep(1)');
    execute d;
  end loop;
end $$;
