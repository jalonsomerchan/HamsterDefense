import { extraArt, heroFrame } from "./art";
import {
  Application,
  Assets,
  Graphics,
  Rectangle,
  Sprite,
  Texture,
  Container,
} from "pixi.js";
import { cells, dist, hex, buildable, type P } from "./maps";
import { bugs, heroes } from "./catalog";
import { step, range, type Game } from "./engine";
export type Selection = { hero: number; k: number; moving: number };
export async function mount(
  host: HTMLElement,
  get: () => Game,
  selection: () => Selection,
  choose: (k: number) => void,
  update: () => void,
  paused: () => boolean,
) {
  const app = new Application();
  await app.init({
    backgroundAlpha: 0,
    antialias: true,
    resolution: Math.min(devicePixelRatio, 2),
    autoDensity: true,
    resizeTo: host,
    preference: "webgl",
  });
  const [atlas, items] = await Promise.all(
    ["/atlas.webp", "/items.webp"].map((url) => Assets.load<Texture>(url)),
  );
  const frames = Array.from(
    { length: 48 },
    (_, i) =>
      new Texture({
        source: atlas.source,
        frame: new Rectangle((i % 4) * 192, Math.floor(i / 4) * 192, 192, 192),
      }),
  );
  for (let i = 0; i < 16; i++)
    frames[96 + i] = new Texture({
      source: items.source,
      frame: new Rectangle((i % 4) * 192, Math.floor(i / 4) * 192, 192, 192),
    });
  await Promise.all(
    Object.entries(extraArt).map(async ([id, url]) => {
      frames[Number(id)] = await Assets.load<Texture>(url);
    }),
  );
  let loading = false;
  function loadLevels() {
    if (loading) return;
    loading = true;
    void Assets.load<Texture>("/levels.webp").then((a) => {
      for (let i = 0; i < 48; i++)
        frames[48 + i] = new Texture({
          source: a.source,
          frame: new Rectangle(
            (i % 4) * 192,
            Math.floor(i / 4) * 192,
            192,
            192,
          ),
        });
    });
  }
  host.appendChild(app.canvas);
  const world = new Container(),
    field = new Sprite(),
    overlay = new Graphics(),
    actors = new Container(),
    bars = new Graphics();
  app.stage.addChild(world);
  world.addChild(field, overlay, actors, bars);
  let zoom = 1,
    dx = 0,
    dy = 0,
    unit = 1,
    vertical = false,
    last = "",
    elapsed = 0,
    acc = 0,
    ui = 0;
  const pos = (p: P) =>
    vertical
      ? { x: (7.36 - p.y) * 100, y: p.x * 100 }
      : { x: p.x * 100, y: p.y * 100 };
  const sprites: Sprite[] = [];
  let count = 0;
  function draw(icon: number, x: number, y: number, size: number) {
    let s = sprites[count++];
    if (!s) {
      s = new Sprite();
      s.anchor.set(0.5);
      sprites.push(s);
      actors.addChild(s);
    }
    s.texture = frames[icon];
    s.visible = true;
    s.position.set(x, y);
    s.width = s.height = size;
    s.rotation = 0;
    s.alpha = 1;
    s.tint = 0xffffff;
    return s;
  }
  function polygon(p: P) {
    const { x, y } = pos(p);
    return Array.from({ length: 6 }, (_, i) => {
      const a = ((i + (vertical ? 0 : 0.5)) * Math.PI) / 3;
      return [x + 57.7 * Math.cos(a), y + 57.7 * Math.sin(a)];
    }).flat();
  }
  function paint(g: Game) {
    const c = document.createElement("canvas");
    c.width = vertical ? 840 : 1690;
    c.height = vertical ? 1690 : 840;
    const ctx = c.getContext("2d")!;
    ctx.translate(50, 50);
    const b = g.board;
    for (const cell of cells) {
      const arr = polygon(cell);
      ctx.beginPath();
      for (let i = 0; i < 12; i += 2) ctx.lineTo(arr[i], arr[i + 1]);
      ctx.closePath();
      ctx.fillStyle =
        b.tiles[cell.id] === 4
          ? "#5ecae6aa"
          : cell.id % 3
            ? "#ffffff07"
            : "#faffcf18";
      ctx.fill();
      ctx.strokeStyle = "#ffffdb47";
      ctx.lineWidth = 2;
      ctx.stroke();
    }
    ctx.lineJoin = ctx.lineCap = "round";
    const road = new Path2D();
    for (const path of b.paths) {
      const pts = path.map((k) => pos(cells[k]));
      road.moveTo(pts[0].x, pts[0].y);
      pts.slice(1).forEach((p, i) => {
        const a = pts[i];
        road.quadraticCurveTo(a.x, a.y, (a.x + p.x) / 2, (a.y + p.y) / 2);
      });
      const z = pts.at(-1)!;
      road.lineTo(z.x, z.y);
    }
    for (const [w, color] of [
      [109, "#67882188"],
      [100, "#b77937"],
      [94, "#ffe4a0"],
      [84, ["#f6c379", "#da9a5d", "#ffda94", "#c8f2ff", "#ffb9cf"][b.family]],
    ] as const) {
      ctx.strokeStyle = color;
      ctx.lineWidth = w;
      ctx.stroke(road);
    }
    function prop(i: number, p: P, size: number) {
      ctx.save();
      ctx.shadowColor = "#44270955";
      ctx.shadowBlur = 6;
      ctx.shadowOffsetY = 6;
      ctx.drawImage(
        frames[i].source.resource as CanvasImageSource,
        (i % 4) * 192,
        Math.floor((i % 48) / 4) * 192,
        192,
        192,
        p.x - size / 2,
        p.y - size * 0.57,
        size,
        size,
      );
      ctx.restore();
    }
    for (const a of cells) {
      const p = pos(a),
        t = b.tiles[a.id],
        k = a.id;
      if (t === 1) {
        if (
          (b.id === 10 && Math.abs(a.x - 7 - Math.sin(a.r) * 1.6) < 0.7) ||
          (b.id === 26 && [4, 10].includes(Math.floor(a.x)))
        )
          prop(108, p, 114);
        if (b.ice.includes(k)) {
          ctx.fillStyle = "#feffff99";
          ctx.beginPath();
          ctx.arc(p.x, p.y, 39, 0, 7);
          ctx.fill();
        }
        for (let j = 1; j <= 9; j++) {
          ctx.fillStyle = j % 2 ? "#a562262e" : "#ffedb966";
          ctx.beginPath();
          ctx.ellipse(
            p.x + Math.sin(k * 57 + j * 9) * 30,
            p.y + Math.cos(k * 11 + j * 5) * 27,
            2 + (j % 5),
            2 + (j % 3),
            0,
            0,
            7,
          );
          ctx.fill();
        }
      } else if (t >= 3)
        prop(
          t === 3
            ? ((
                { 2: 106, 8: 38, 17: 110, 27: 111, 28: 109 } as Record<
                  number,
                  number
                >
              )[b.id] ?? (k % 3 ? [36, 40, 41, 42, 43][b.family] : 32))
            : t === 4
              ? 37
              : t === 5
                ? k % 2
                  ? 33
                  : 39
                : t === 6
                  ? 34
                  : 35,
          p,
          t === 5 ? 68 : 96,
        );
      else if ((k + b.id) % 17 === 0)
        prop(b.family === 1 ? 38 : 33, { x: p.x + 24, y: p.y + 24 }, 32);
    }
    for (const k of new Set(b.paths.map((r) => r[0]))) {
      const p = pos(cells[k]),
        next = pos(cells[b.paths.find((r) => r[0] === k)![1]]);
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.atan2(next.y - p.y, next.x - p.x));
      prop(31, { x: 0, y: 0 }, 105);
      ctx.restore();
    }
    for (const k of new Set(b.paths.map((r) => r.at(-1)!)))
      prop(30, pos(cells[k]), 171);
    if (field.texture !== Texture.EMPTY) field.texture.destroy(true);
    field.texture = Texture.from(c);
    field.position.set(-50, -50);
  }
  function layout() {
    const w = host.clientWidth,
      h = host.clientHeight;
    vertical = w / h < 0.94;
    unit =
      Math.min(w / (vertical ? 820 : 1650), h / (vertical ? 1700 : 780)) * zoom;
    const mx = (w * (zoom - 1)) / 2,
      my = (h * (zoom - 1)) / 2;
    dx = Math.max(-mx, Math.min(mx, dx));
    dy = Math.max(-my, Math.min(my, dy));
    world.scale.set(unit);
    world.position.set(
      w / 2 + dx - unit * (vertical ? 368 : 790),
      h / 2 + dy - unit * (vertical ? 790 : 368),
    );
  }
  const pointers = new Map<number, P>();
  let drag = false;
  const gap = () =>
    dist(...(Array.from(pointers.values()).slice(0, 2) as [P, P]));
  const change = (n: number) => {
    zoom = Math.min(3, Math.max(1, n));
    layout();
  };
  host.onpointerdown = (e) => {
    host.setPointerCapture(e.pointerId);
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    drag = pointers.size > 1;
  };
  host.onpointermove = (e) => {
    const a = pointers.get(e.pointerId);
    if (!a) return;
    const p = { x: e.clientX, y: e.clientY };
    if (!drag && dist(a, p) < 7) return;
    drag = true;
    const d = pointers.size === 2 ? gap() : 0;
    pointers.set(e.pointerId, p);
    if (d) change((zoom * gap()) / d);
    else {
      dx += p.x - a.x;
      dy += p.y - a.y;
      layout();
    }
  };
  host.onpointercancel = (e) => pointers.delete(e.pointerId);
  host.onpointerup = (e) => {
    pointers.delete(e.pointerId);
    if (drag) return;
    const rect = host.getBoundingClientRect(),
      p = {
        x: (e.clientX - rect.left - world.x) / unit,
        y: (e.clientY - rect.top - world.y) / unit,
      };
    const c = cells.reduce((a, b) =>
      dist(pos(a), p) < dist(pos(b), p) ? a : b,
    );
    choose(dist(pos(c), p) < 60 ? c.id : -1);
  };
  host.onwheel = (e) => {
    e.preventDefault();
    change(zoom - e.deltaY * 0.002);
  };
  app.ticker.add((clock) => {
    const g = get(),
      sel = selection();
    layout();
    const key = g.board.id + "-" + vertical + "-" + g.board.paths[0].join(",");
    if (last !== key) {
      last = key;
      change(1);
      paint(g);
    }
    const d = Math.min(0.1, clock.deltaMS / 1000);
    if (!paused()) {
      elapsed += d;
      acc += d * g.speed;
      while (acc >= 1 / 30) {
        step(g);
        acc -= 1 / 30;
      }
    }
    ui += d;
    if (ui > 0.12) {
      ui = 0;
      update();
    }
    count = 0;
    overlay.clear();
    bars.clear();
    const t = g.towers.find((a) => a.k === sel.k),
      id = t?.id ?? sel.hero;
    if (sel.hero >= 0 && sel.k < 0) {
      for (const a of cells)
        if (buildable(g.board, a.id) && !g.towers.some((t) => t.k === a.id))
          overlay
            .poly(polygon(a))
            .fill({ color: 0xffffff, alpha: 0.11 })
            .stroke({ width: 2, color: 0xffffcf, alpha: 0.7 });
    }
    if (id >= 0 && sel.k >= 0 && buildable(g.board, sel.k)) {
      const radius = range(
        g.board,
        t ?? { k: sel.k, id, level: 0, spent: 0, cd: 0 },
      );
      for (const a of cells)
        if (hex(a, cells[sel.k]) <= radius)
          overlay
            .poly(polygon(a))
            .fill({ color: 0x5df4ff, alpha: 0.31 })
            .stroke({ width: 2, color: 0xffffff, alpha: 0.75 });
      overlay.poly(polygon(cells[sel.k])).stroke({ width: 6, color: 0xffffff });
      if (!t) {
        const p = pos(cells[sel.k]);
        draw(heroFrame(id), p.x, p.y, 98).alpha = 0.72;
      }
    }
    for (const a of g.towers) {
      const p = pos(cells[a.k]),
        attack = a.cd > heroes[a.id].delay - 0.13;
      overlay
        .ellipse(p.x, p.y + 31, 45, 13)
        .fill({ color: 0x46341a, alpha: 0.28 });
      if (a.level) loadLevels();
      const s = draw(
        frames[heroFrame(a.id, a.level)]
          ? heroFrame(a.id, a.level)
          : heroFrame(a.id),
        p.x,
        p.y - 12 + Math.sin(elapsed * 3 + a.k) * 2,
        97 + a.level * 5 + (attack ? 7 : 0),
      );
      s.rotation = attack ? -0.09 : 0;
      if (a.level) draw(43 + a.level, p.x + 29, p.y + 22, 43);
    }
    for (const e of g.enemies) {
      const f = acc * 30,
        p = pos({ x: e.px + (e.x - e.px) * f, y: e.py + (e.y - e.py) * f }),
        b = bugs[e.id],
        size = b.boss ? 111 : 66;
      overlay
        .ellipse(p.x, p.y + 22, 26, 9)
        .fill({ color: 0x543317, alpha: 0.28 });
      p.y -= Math.abs(Math.sin(e.age * 10)) * 6 + (b.air ? 22 : 0);
      const s = draw(b.sprite, p.x, p.y, size);
      s.scale.x *= pos(e).x < pos({ x: e.px, y: e.py }).x ? -1 : 1;
      s.rotation = Math.sin(e.age * 12) * 0.08;
      s.tint =
        e.hit > 0
          ? 0xff9999
          : e.stop > 0
            ? 0x75edff
            : e.poison > 0
              ? 0xc1ff64
              : e.slow > 0
                ? 0x99ccff
                : e.fast
                  ? 0xffbf70
                  : 0xffffff;
      if (e.stop > 0) draw(98, p.x, p.y, size * 1.35).alpha = 0.47;
      if (e.hp < e.max || b.boss) {
        bars
          .roundRect(p.x - 27, p.y - size * 0.6, 54, 10, 5)
          .fill(0x482118)
          .roundRect(
            p.x - 25,
            p.y - size * 0.6 + 2,
            50 * Math.max(0, e.hp / e.max),
            6,
            3,
          )
          .fill(0x85ec40);
      }
    }
    for (const f of g.fx) {
      const a = pos(f),
        z = pos(f.to),
        v = 1 - f.left / f.total,
        x = a.x + (z.x - a.x) * v,
        y = a.y + (z.y - a.y) * v;
      if (f.icon >= 0) {
        const s = draw(
          f.icon,
          x,
          y - (["poof", "up"].includes(f.kind) ? v * 85 : 0),
          f.kind === "poof"
            ? 65
            : f.kind === "up"
              ? 48
              : f.kind === "roll"
                ? 67
                : 39,
        );
        s.alpha = f.icon >= 96 ? 1 : 1 - v * v;
        s.rotation = f.kind === "bee" || f.kind === "lure" ? 0 : v * 6;
      } else if (f.kind === "honey")
        overlay.circle(x, y, 78).fill({ color: 0xff9b00, alpha: 0.42 });
      else
        bars
          .circle(x, y, f.kind === "area" ? 110 * v : 11)
          .stroke({ color: 0xffffff, width: 4, alpha: 1 - v })
          .fill({
            color: f.kind === "bee" ? 0xffd600 : 0x8febff,
            alpha: 0.65 * (1 - v),
          });
    }
    for (let i = count; i < sprites.length; i++) sprites[i].visible = false;
  });
  return {
    zoom: (n: number) => change(zoom + n),
    destroy: () => app.destroy(true, { children: true }),
  };
}
