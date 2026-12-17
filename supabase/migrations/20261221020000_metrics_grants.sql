-- Solo lectura para el panel (las políticas la limitan a administradores con la cabecera); nadie escribe directamente.
revoke all on public.metric_defs, public.player_metrics, public.metric_daily from anon, authenticated;
grant select on public.metric_defs, public.player_metrics, public.metric_daily to authenticated;
