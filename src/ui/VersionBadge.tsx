/** Esquina superior izquierda del título: el icono del juego y la versión actual (versión.mayor.menor). */
export function VersionBadge() {
  return (
    <div className="version-badge" title="Pokémon: Clash of Elements">
      <img src="/favicon.svg" alt="" width={16} height={16} draggable={false} />
      <span>v{__APP_VERSION__}</span>
    </div>
  );
}
