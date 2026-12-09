/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
  readonly VITE_SPRITES_BASE_URL?: string;
  readonly VITE_CRIES_BASE_URL?: string;
  readonly VITE_LEGAL_OWNER_NAME?: string;
  readonly VITE_LEGAL_CONTACT_EMAIL?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}

/** Versión del juego (package.json), inyectada por Vite. */
declare const __APP_VERSION__: string;
