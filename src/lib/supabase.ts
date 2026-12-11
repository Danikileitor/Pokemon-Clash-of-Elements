import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const publishableKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export const supabase = url && publishableKey ? createClient(url, publishableKey) : null;

export const hasSupabase = supabase !== null;

/**
 * Cliente SOLO para el panel de administración. Comparte la sesión del cliente normal pero envía la cabecera
 * `x-admin-panel: 1`, que es lo que activa los permisos de administrador sobre las partidas de todos (políticas RLS
 * `admin_panel_request()`). El juego no debe usarlo nunca: con el cliente normal, un administrador ve únicamente lo
 * suyo, igual que cualquier jugador. Hay una prueba que impide importarlo fuera del panel.
 */
export const adminDb =
  url && publishableKey && supabase
    ? createClient(url, publishableKey, {
        accessToken: async () => (await supabase.auth.getSession()).data.session?.access_token ?? null,
        global: { headers: { 'x-admin-panel': '1' } },
      })
    : null;
