-- Retira privilegios sobrantes que Supabase concede por defecto a anon y authenticated.
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;
revoke insert, update, delete on all tables in schema public from anon;
