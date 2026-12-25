/**
 * Geometría de las piezas: triángulos sueltos `[[x,y,z], [x,y,z], [x,y,z]]` con orientación antihoraria vista desde fuera
 * (la que usa glTF). Las formas se crean con la base en y = 0 y centradas en x/z, y se colocan con `place`.
 * Todo es determinista: no hay nada aleatorio salvo lo que se pida con un generador con semilla.
 */

const TAU = Math.PI * 2;

export const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (v) => Math.hypot(v[0], v[1], v[2]);
export const norm = (v) => {
  const l = len(v) || 1;
  return [v[0] / l, v[1] / l, v[2] / l];
};

/** Normal de la cara de un triángulo. */
export const faceNormal = (t) => norm(cross(sub(t[1], t[0]), sub(t[2], t[0])));

const quad = (a, b, c, d) => [
  [a, b, c],
  [a, c, d],
];

/** Caja de `w × h × d` con la base en y = 0. */
export function box(w, h, d) {
  const x = w / 2;
  const z = d / 2;
  const p = [
    [-x, 0, -z], [x, 0, -z], [x, 0, z], [-x, 0, z],
    [-x, h, -z], [x, h, -z], [x, h, z], [-x, h, z],
  ];
  return [
    ...quad(p[3], p[2], p[6], p[7]), // +z
    ...quad(p[1], p[0], p[4], p[5]), // -z
    ...quad(p[2], p[1], p[5], p[6]), // +x
    ...quad(p[0], p[3], p[7], p[4]), // -x
    ...quad(p[7], p[6], p[5], p[4]), // arriba
    ...quad(p[0], p[1], p[2], p[3]), // abajo
  ];
}

/**
 * Cilindro o tronco de cono con la base en y = 0. `radiusTop = 0` es un cono. `capBottom` cierra la base.
 * `sides` caras laterales (pocas = más facetado).
 */
export function cylinder({ radius = 0.5, radiusTop = radius, height = 1, sides = 8, capBottom = true, capTop = true }) {
  const out = [];
  const ring = (r, y) => Array.from({ length: sides }, (_, i) => [Math.cos((i / sides) * TAU) * r, y, Math.sin((i / sides) * TAU) * r]);
  const bottom = ring(radius, 0);
  const top = ring(radiusTop, height);
  for (let i = 0; i < sides; i++) {
    const j = (i + 1) % sides;
    if (radiusTop > 0) out.push(...quad(bottom[i], top[i], top[j], bottom[j]));
    else out.push([bottom[i], [0, height, 0], bottom[j]]);
  }
  if (capTop && radiusTop > 0) for (let i = 0; i < sides; i++) out.push([[0, height, 0], top[(i + 1) % sides], top[i]]);
  if (capBottom) for (let i = 0; i < sides; i++) out.push([[0, 0, 0], bottom[i], bottom[(i + 1) % sides]]);
  return out;
}

export const cone = (opts) => cylinder({ ...opts, radiusTop: 0 });

/** Esfera achatable (elipsoide) con el centro en y = radius·sy, es decir, apoyada en y = 0. */
export function sphere({ radius = 0.5, rings = 4, sides = 8, sy = 1 }) {
  const out = [];
  const point = (ring, side) => {
    const phi = (ring / rings) * Math.PI; // 0 = polo norte
    const th = (side / sides) * TAU;
    return [Math.sin(phi) * Math.cos(th) * radius, radius * sy + Math.cos(phi) * radius * sy, Math.sin(phi) * Math.sin(th) * radius];
  };
  for (let r = 0; r < rings; r++) {
    for (let s = 0; s < sides; s++) {
      const a = point(r, s);
      const b = point(r, s + 1);
      const c = point(r + 1, s + 1);
      const d = point(r + 1, s);
      if (r === 0) out.push([a, c, d]);
      else if (r === rings - 1) out.push([a, b, d]);
      else out.push(...quad(a, b, c, d));
    }
  }
  return out;
}

/** Prisma triangular tumbado a lo largo de x (tejados a dos aguas): base `w × d`, cumbrera a altura `h`. */
export function roof(w, h, d) {
  const x = w / 2;
  const z = d / 2;
  const a = [-x, 0, z], b = [x, 0, z], c = [x, 0, -z], e = [-x, 0, -z];
  const r1 = [-x, h, 0], r2 = [x, h, 0];
  return [
    ...quad(a, b, r2, r1), // vertiente +z
    ...quad(c, e, r1, r2), // vertiente -z
    [b, c, r2], // hastial +x
    [e, a, r1], // hastial -x
    ...quad(e, c, b, a), // abajo
  ];
}

/** Aplica escala, giro (grados: x, y, z, en ese orden) y traslación a una lista de triángulos. */
export function place(tris, { at = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1] } = {}) {
  const s = Array.isArray(scale) ? scale : [scale, scale, scale];
  const [rx, ry, rz] = rot.map((d) => (d * Math.PI) / 180);
  const apply = (p) => {
    let [x, y, z] = [p[0] * s[0], p[1] * s[1], p[2] * s[2]];
    let c = Math.cos(rx), n = Math.sin(rx);
    [y, z] = [y * c - z * n, y * n + z * c];
    c = Math.cos(ry); n = Math.sin(ry);
    [x, z] = [x * c + z * n, -x * n + z * c];
    c = Math.cos(rz); n = Math.sin(rz);
    [x, y] = [x * c - y * n, x * n + y * c];
    return [x + at[0], y + at[1], z + at[2]];
  };
  // Una escala negativa invierte la orientación de los triángulos: se corrige para que sigan mirando hacia fuera
  const flip = s[0] * s[1] * s[2] < 0;
  return tris.map((t) => (flip ? [apply(t[0]), apply(t[2]), apply(t[1])] : [apply(t[0]), apply(t[1]), apply(t[2])]));
}

/**
 * Deforma los vértices para que las formas no sean perfectas (copas, rocas). El desplazamiento depende solo de la
 * posición del vértice, así que los vértices compartidos se mueven juntos y no se abren grietas.
 */
export function wobble(tris, amount, seed = 1) {
  const cache = new Map();
  const jitter = (p) => {
    const key = `${p[0].toFixed(4)},${p[1].toFixed(4)},${p[2].toFixed(4)}`;
    let v = cache.get(key);
    if (!v) {
      let h = seed >>> 0;
      for (const ch of key) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
      const f = () => {
        h = Math.imul(h ^ (h >>> 15), 2246822519);
        h = Math.imul(h ^ (h >>> 13), 3266489917);
        h ^= h >>> 16;
        return ((h >>> 0) / 4294967296 - 0.5) * 2 * amount;
      };
      v = [f(), f(), f()];
      cache.set(key, v);
    }
    // La base no se mueve en vertical: las piezas siguen apoyadas en y = 0
    return [p[0] + v[0], p[1] <= 1e-6 ? p[1] : p[1] + v[1], p[2] + v[2]];
  };
  return tris.map((t) => t.map(jitter));
}

/** Quita los triángulos degenerados (área casi nula) que dejan la deformación o las formas con radio 0. */
export const clean = (tris) => tris.filter((t) => len(cross(sub(t[1], t[0]), sub(t[2], t[0]))) > 1e-9);
