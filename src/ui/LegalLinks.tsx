/** Enlaces a los textos legales (visibles sin iniciar sesión, como exige la verificación de Google). */
export function LegalLinks() {
  return (
    <nav className="legal-links" aria-label="Información legal">
      <a href="/privacidad">Política de privacidad</a>
      <span aria-hidden="true">·</span>
      <a href="/condiciones">Condiciones del servicio</a>
    </nav>
  );
}
