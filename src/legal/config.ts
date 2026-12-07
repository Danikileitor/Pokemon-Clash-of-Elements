/**
 * Datos del responsable que aparecen en la Política de Privacidad y en las Condiciones del Servicio.
 * Se leen de variables de entorno para no tener que escribirlos en el código:
 *   VITE_LEGAL_OWNER_NAME     nombre (o alias) de la persona responsable del proyecto
 *   VITE_LEGAL_CONTACT_EMAIL  correo de contacto para privacidad y solicitudes de borrado
 * En Netlify: Site configuration → Environment variables. En local: .env.local.
 */
const PLACEHOLDER_NAME = '[NOMBRE DEL RESPONSABLE]';
const PLACEHOLDER_EMAIL = '[CORREO DE CONTACTO]';

export const LEGAL = {
  siteName: 'Pokémon: Clash of Elements',
  ownerName: (import.meta.env.VITE_LEGAL_OWNER_NAME as string | undefined)?.trim() || PLACEHOLDER_NAME,
  contactEmail: (import.meta.env.VITE_LEGAL_CONTACT_EMAIL as string | undefined)?.trim() || PLACEHOLDER_EMAIL,
  /** Fecha de la última revisión de los textos (ISO, AAAA-MM-DD). */
  lastUpdated: '2026-12-07',
  /** Edad mínima para crear una cuenta (en España, 14 años para consentir el tratamiento de datos). */
  minAge: 14,
};

/** True si faltan los datos del responsable (la página mostrará un aviso). */
export const legalIsIncomplete =
  LEGAL.ownerName === PLACEHOLDER_NAME || LEGAL.contactEmail === PLACEHOLDER_EMAIL;
