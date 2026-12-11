export const ADMIN_PATH = '/admin';

/** ¿La URL es la del panel de administración? (con o sin barra final) */
export const isAdminPath = (pathname: string) => (pathname.replace(/\/+$/, '') || '/') === ADMIN_PATH;
