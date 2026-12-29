import { Asset, type AppBase, type Material, type Mesh } from 'playcanvas';
import { PIECE_IDS, pieceUrl, type PieceId } from '@/engine/models/catalog';

import { MODELS_TIMEOUT_MS } from './timeouts';

/** Tiempo máximo esperando a los modelos: pasado, el mundo sigue con lo que haya y el dibujo mejorado avisa del fallo. */
export { MODELS_TIMEOUT_MS };

const baseUrl = (): string => {
  try {
    return import.meta.env.BASE_URL.replace(/\/$/, '');
  } catch {
    return '';
  }
};

const bytesCache = new Map<PieceId, Promise<ArrayBuffer>>();

/**
 * Descarga los `.glb` (una sola vez) para que estén en memoria antes de que el mundo los pida. No decodifica nada: eso
 * lo hace PlayCanvas al instanciarlos. Si alguno falla, la promesa de ese modelo se rechaza y se vuelve a intentar la
 * próxima vez (no se guarda el fallo).
 */
export function fetchPieceBytes(id: PieceId): Promise<ArrayBuffer> {
  let p = bytesCache.get(id);
  if (!p) {
    p = fetch(pieceUrl(id, baseUrl())).then((r) => {
      if (!r.ok) throw new Error(`${id}: HTTP ${r.status}`);
      return r.arrayBuffer();
    });
    p.catch(() => bytesCache.delete(id));
    bytesCache.set(id, p);
  }
  return p;
}

/** Descarga los modelos pedidos (todos por defecto). Nunca falla: devuelve los que no se pudieron bajar. */
export async function preloadModelBytes(ids: readonly PieceId[] = PIECE_IDS, timeoutMs = MODELS_TIMEOUT_MS): Promise<PieceId[]> {
  const failed = new Set<PieceId>();
  const all = Promise.all(ids.map((id) => fetchPieceBytes(id).catch(() => void failed.add(id)))).then(() => undefined);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<void>((resolve) => {
    timer = setTimeout(() => {
      for (const id of ids) failed.add(id);
      resolve();
    }, timeoutMs);
  });
  await Promise.race([all, timeout]);
  clearTimeout(timer);
  return [...failed];
}

/** Una pieza cargada: las mallas con su material (una por material del modelo), listas para instanciar. */
export interface LoadedPiece {
  id: PieceId;
  parts: { mesh: Mesh; material: Material }[];
}

const pieceCache = new WeakMap<AppBase, Map<PieceId, Promise<LoadedPiece>>>();

function parse(app: AppBase, id: PieceId, bytes: ArrayBuffer): Promise<LoadedPiece> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(new Blob([bytes], { type: 'model/gltf-binary' }));
    const asset = new Asset(`piece:${id}`, 'container', { url, filename: `${id}.glb` });
    const done = () => URL.revokeObjectURL(url);
    asset.once('load', () => {
      try {
        const root = (asset.resource as { instantiateRenderEntity: () => import('playcanvas').Entity }).instantiateRenderEntity();
        const parts: LoadedPiece['parts'] = [];
        for (const render of root.findComponents('render') as unknown as { meshInstances: { mesh: Mesh; material: Material }[] }[]) {
          for (const mi of render.meshInstances) parts.push({ mesh: mi.mesh, material: mi.material });
        }
        root.destroy();
        done();
        if (parts.length === 0) reject(new Error(`${id}: el modelo no tiene mallas`));
        else resolve({ id, parts });
      } catch (e) {
        done();
        reject(e);
      }
    });
    asset.once('error', (err: unknown) => {
      done();
      reject(new Error(`${id}: ${String(err)}`));
    });
    app.assets.add(asset);
    app.assets.load(asset);
  });
}

/** Carga (y guarda en caché por aplicación) una pieza: devuelve sus mallas y materiales. */
export function loadPiece(app: AppBase, id: PieceId): Promise<LoadedPiece> {
  let cache = pieceCache.get(app);
  if (!cache) pieceCache.set(app, (cache = new Map()));
  let p = cache.get(id);
  if (!p) {
    p = fetchPieceBytes(id).then((bytes) => parse(app, id, bytes));
    p.catch(() => cache!.delete(id));
    cache.set(id, p);
  }
  return p;
}

/** Aviso de «modelos listos»: el cargador del mundo espera a esto antes de quitar la pantalla de carga. */
let readyResolve: (() => void) | null = null;
let readyPromise: Promise<void> | null = null;

export function modelsReady(): Promise<void> {
  if (!readyPromise) readyPromise = new Promise((r) => (readyResolve = r));
  return readyPromise;
}

/** El dibujo mejorado ya ha cargado (o dado por perdidos) sus modelos. */
export function markModelsReady(): void {
  modelsReady();
  readyResolve?.();
}

/** Solo para pruebas. */
export function resetModelsReady(): void {
  readyPromise = null;
  readyResolve = null;
}
