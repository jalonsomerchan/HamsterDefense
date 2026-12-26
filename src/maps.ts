export const families = ["Jardín", "Bosque", "Desierto", "Nieve", "Fantasía"];
export const terrains = [
  "Césped",
  "Camino",
  "Arena",
  "Roca",
  "Agua",
  "Flores",
  "Colina",
  "Madriguera",
];
export const W = 15,
  H = 8;
export function point(id: number) {
  const r = Math.floor(id / W),
    q = (id % W) - Math.floor(r / 2);
  return { id, q, r, x: q + r / 2 + 0.65, y: r * 0.866 + 0.65 };
}
export const cells = Array.from({ length: W * H }, (_, i) => point(i));
export type P = { x: number; y: number };
export const dist = (a: P, b: P) => Math.hypot(a.x - b.x, a.y - b.y);
export function hex(a: (typeof cells)[number], b: typeof a) {
  const q = a.q - b.q,
    r = a.r - b.r;
  return Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r));
}
export function line(a: number, b: number) {
  const path = [a];
  while (a !== b) {
    const p = cells[a],
      t = cells[b];
    a = cells
      .filter((c) => hex(c, p) === 1)
      .sort((u, v) => dist(u, t) - dist(v, t))[0].id;
    path.push(a);
  }
  return path;
}
const specs = [
  "El primer sendero|Dos curvas largas para practicar|04 34 52 82 a5 c5 e3",
  "Huerto de zanahorias|Dos ramas que se reúnen|03 33 51 91 b3 e3,03 33 55 95 b3 e3",
  "Jardín de girasoles|Apoya cada giro con flores|01 c1 c3 23 26 e6",
  "Estanque de nenúfares|Vigila las dos orillas|04 24 41 a1 d4 e4,04 24 56 b6 d4 e4",
  "Laberinto de setos|Domina los pasillos estrechos|06 26 21 51 56 86 81 c1 c5 e5",
  "Gran despensa|Tres accesos a una reserva|01 41 74 b4 e2,04 74 b4 e2,07 47 74 b4 e2",
  "Tronco hueco|Usa túneles alrededor del tronco|02 42 46 a6 a2 e2,02 42 70 a2 e2",
  "Claro de setas|Protege el centro de la espiral|00 d0 d7 17 12 a2 a5 45 43 73",
  "Bosque de bellotas|Dos almacenes alejados|03 63 91 e1,03 63 96 e6",
  "Río serpenteante|Controla los puentes|01 31 65 95 b2 e2,06 36 62 92 c6 e6",
  "Colina del roble|Aprovecha las alturas interiores|03 00 e0 e7 27 24 84",
  "Madriguera ancestral|Intercepta las tres rutas|00 46 86 b3 e3,07 41 81 b3 e3,70 73 b3 e3",
  "Oasis de semillas|Rodea el agua|03 23 51 a1 c4 96 46 24 04",
  "Dunas doradas|Construye entre dunas|06 36 61 a1 d6 e6",
  "Cañón de arena|Cubre la salida del desfiladero|04 74 90 d0 e3,04 74 a7 d7 e3",
  "Rocas del sol|Defiende desde el perímetro|20 25 57 b7 d4 d1 81",
  "Ruinas diminutas|Tres puertas entre ruinas|02 52 55 a5 e1,07 55 a5 e1,e7 a5 e1",
  "Valle de los cactus|Divide los apoyos|00 40 43 a3 a0 e0,07 67 64 c4 c7 e7",
  "Sendero helado|Tramos rápidos sobre hielo|02 62 96 d6 d2 e2",
  "Lago congelado|Protege ambos extremos del lago|70 30 16 77,70 c0 d5 b7 77",
  "Acantilado blanco|Controla las terrazas|07 37 34 84 81 e1",
  "Bosque nevado|Embosca en las curvas|03 31 65 92 c6 e4",
  "Refugio polar|Ataques en sentidos opuestos|01 51 96 e6,e1 91 56 06",
  "Montaña de hielo|Conecta los cruces con túneles|00 b6 e6,07 91 e1,70 76 b6 e6",
  "Jardín luminoso|Combina cristales y flores|05 25 50 85 b0 e5",
  "Islas flotantes|Tres plataformas sobre el vacío|03 23 71 c4 e4,27 23 71 c4 e4",
  "Reino de caramelo|Dos espirales hacia el centro|70 00 07 57 52 22 24 74,70 e0 e7 97 92 c2 c4 74",
  "Castillo de juguetes|Cuatro accesos al patio|01 31 35 75 73,e1 b1 b5 75 73,47 45 75 73,a7 a5 75 73",
  "Cueva de gemas|Poco espacio entre ramales|00 33 71 a4 e4,06 33 76 a4 e4,00 33 76 d6 e4",
  "Fortaleza de Chispa|Tres reservas y cuatro frentes|00 54 91 e1,07 54 96 e6,70 74 b4 e4,37 71 b4 e4,00 54 96 e6",
];
export type Board = {
  ice: number[];
  jumpStride: number;
  interval: number;
  groups?: Record<number, number[]>;
  id: number;
  name: string;
  desc: string;
  family: number;
  paths: number[][];
  tiles: number[];
  waves: number;
  recommended: number;
};
export const maps: Board[] = specs.map((s, i) => {
  const [name, desc, data] = s.split("|"),
    family = Math.floor(i / 6),
    id = i + 1;
  const paths = data.split(",").map((str) =>
    str
      .split(" ")
      .map((v) => parseInt(v[0], 16) + W * Number(v[1]))
      .reduce<number[]>(
        (p, b) => (p.length ? p.concat(line(p.at(-1)!, b).slice(1)) : [b]),
        [],
      ),
  );
  const tiles = cells.map(({ id: k, x, y, r }) => {
    const t = (k * 37 + id * 71 + k * k * 7) % 101;
    if (paths.some((p) => p.includes(k))) return 1;
    if (id === 30 && [3, 4, 5, 85, 86].includes(k)) return 4;
    if (id === 30 && k === 6) return 7;
    if (
      ([4, 13, 20].includes(id) && Math.hypot((x - 7.5) * 0.62, y - 3.6) < 2) ||
      (id === 10 && Math.abs(x - 7 - Math.sin(r) * 1.6) < 1) ||
      (id === 26 &&
        Math.min(...[2, 7, 13].map((a) => Math.hypot(a - x, 3 - y))) > 3)
    )
      return 4;
    if (
      (id === 7 && r === 4 && x > 5 && x < 10) ||
      (id === 16 && x > 4 && x < 11 && r > 1 && r < 6) ||
      t < ([5, 8, 15, 17, 22, 29].includes(id) ? 38 : 10)
    )
      return 3;
    if (t < ([7, 12, 24].includes(id) ? 25 : 13)) return 7;
    if (t < ([11, 21].includes(id) ? 41 : 19)) return 6;
    if (t < ([3, 25].includes(id) ? 50 : id === 18 ? 20 : 26)) return 5;
    return family === 2 || (id === 30 && t < 52) ? 2 : 0;
  });
  return {
    ice: id === 19 || id === 30 ? paths.flat().filter((k) => k % 3 === 0) : [],
    jumpStride: 4,
    interval: 0.85,
    name,
    desc,
    id,
    family,
    paths,
    tiles,
    waves: 10 + family * 2,
    recommended: Math.min(3, Math.floor(i / 8)),
  };
});
export const buildable = (b: Board, k: number) =>
  [0, 2, 5, 6, 7].includes(b.tiles[k]);
export function validate(b: Board) {
  if (
    !Number.isInteger(b.jumpStride) ||
    b.jumpStride < 1 ||
    b.waves < 1 ||
    b.interval <= 0
  )
    return "Reglas inválidas";
  if (b.tiles.length !== cells.length || b.tiles.some((t) => !terrains[t]))
    return "Terreno inválido";
  if (
    !b.paths.length ||
    b.paths.some(
      (p) =>
        p.length < 2 ||
        p.some(
          (k, i) =>
            !cells[k] ||
            b.tiles[k] !== 1 ||
            (i > 0 && hex(cells[k], cells[p[i - 1]]) !== 1),
        ),
    )
  )
    return "Ruta incompleta o desconectada";
  if (b.tiles.some((t, k) => t === 1 && !b.paths.some((p) => p.includes(k))))
    return "Camino sin conectar";
  if (
    b.paths.some(
      (p) =>
        cells.filter(
          (c) => buildable(b, c.id) && p.some((k) => hex(c, cells[k]) < 3),
        ).length < 4,
    )
  )
    return "Faltan posiciones útiles";
  return "";
}

// Editor exports are appended in numeric order so existing save IDs remain stable.
const additions = Object.values(
  import.meta.glob<Board>("./boards/*.json", {
    import: "default",
    eager: true,
  }),
).sort((a, b) => a.id - b.id);
for (const board of additions) {
  const error = validate(board);
  if (error || board.id !== maps.length + 1)
    throw new Error(board.name + " " + (error || "ID fuera de secuencia"));
  maps.push(board);
}
