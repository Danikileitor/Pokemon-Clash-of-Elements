import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from '@/ui/App';
import { LegalPage, matchLegalRoute } from '@/ui/LegalPage';
import { initAuth } from '@/game/auth';
import '@/ui/styles.css';

// Las páginas legales son públicas: no necesitan sesión ni cargar el juego.
const legal = matchLegalRoute(window.location.pathname);
if (!legal) initAuth();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    {legal ? <LegalPage kind={legal.kind} lang={legal.lang} /> : <App />}
  </StrictMode>,
);
