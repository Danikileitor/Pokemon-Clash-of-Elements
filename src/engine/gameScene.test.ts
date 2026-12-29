import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// Dos cosas hacen que cambiar de pantalla (un diálogo, el menú, la tienda, el mapa) no borre el ambiente de la zona:
// la escena no recibe propiedades y no se vuelve a dibujar con cada cambio de la interfaz, y la cámara y el sol son
// elementos fijos que React no revisa de nuevo. Importar la escena necesita un navegador, así que se vigila el código.
const src = readFileSync(new URL('./GameScene.tsx', import.meta.url), 'utf8');

describe('la escena del mundo no se vuelve a dibujar por cambios de la interfaz (#208)', () => {
  it('GameScene es un componente memorizado y sin propiedades', () => {
    expect(src).toMatch(/export const GameScene = memo\(GameSceneImpl\)/);
    expect(src).toMatch(/function GameSceneImpl\(\) \{/);
  });
  it('la cámara y el sol son elementos fijos, fuera del componente', () => {
    const body = src.slice(src.indexOf('function GameSceneImpl'));
    expect(body).not.toMatch(/<Camera\b/);
    expect(body).not.toMatch(/<Light\b/);
    expect(body).toContain('{CAMERA_ELEMENT}');
    expect(body).toContain('{SUN_ELEMENT}');
    expect(src).toMatch(/export const CAMERA_ELEMENT = \(\s*<Entity name="MainCamera"/);
    expect(src).toMatch(/export const SUN_ELEMENT = \(\s*<Entity name="Sun"/);
  });
});
