import { extraArt, heroFrame } from "./art";
import type { Game } from "./engine";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import {
  Map,
  Settings,
  Pause,
  Play,
  House,
  ChevronLeft,
  ChevronRight,
  Plus,
  Minus,
  X,
  Volume2,
  VolumeX,
  RotateCcw,
  Flag,
  FastForward,
  Check,
  Lock,
  Move,
  Star,
} from "lucide-react";
import confetti from "canvas-confetti";
import { maps, families, terrains, cells, buildable, type Board } from "./maps";
import { heroes, bugs, rules, modes, difficulties } from "./catalog";
import {
  allowed,
  place,
  price,
  upgrade,
  sell,
  refund,
  movable,
  relocate,
} from "./engine";
import { mount } from "./render";
import { save } from "./save";
import { hasPwaUpdate, subscribePwaUpdate } from "./pwa";
import { tone } from "./audio";
import { wave } from "./waves";
import {
  home,
  resume,
  s,
  open,
  choose,
  reset,
  start,
  sync,
  subscribe,
} from "./navigation";
function Art({ i, size = 30 }: { i: number; size?: number }) {
  if (extraArt[i])
    return (
      <i
        style={{
          width: size,
          height: size,
          background: "center/contain no-repeat url(" + extraArt[i] + ")",
        }}
      />
    );
  return (
    <i
      style={{
        width: size,
        height: size,
        backgroundPosition:
          ((i % 4) * 100) / 3 + "% " + (Math.floor(i / 4) * 100) / 11 + "%",
      }}
    />
  );
}
function Seed({ n }: { n: number }) {
  return (
    <span className="seed">
      <Art i={14} size={22} />
      {n}
    </span>
  );
}
function toggle(g: Game) {
  g.speed =
    rules.speeds[(rules.speeds.indexOf(g.speed) + 1) % rules.speeds.length];
}
function Mini({ b }: { b: Board }) {
  return (
    <svg viewBox="0 0 16 7.5" className={"mini f" + b.family}>
      {b.paths.map((r, j) => (
        <polyline
          key={j}
          points={r.map((k) => [cells[k].x, cells[k].y].join(",")).join(" ")}
          stroke="#ffe0a2"
          strokeWidth=".85"
          strokeLinejoin="round"
          fill="none"
        />
      ))}
    </svg>
  );
}
export default function App() {
  const [loading, setLoading] = useState(true),
    [failed, setFailed] = useState(false);
  const [, refresh] = useState(0),
    host = useRef<HTMLDivElement>(null),
    row = useRef<HTMLDivElement>(null),
    view = useRef<Awaited<ReturnType<typeof mount>> | null>(null);
  const { g, sel, menu, stats } = s,
    b = g.board;
  const [map, setMap] = useState(b),
    [diff, setDiff] = useState(g.difficulty),
    [mode, setMode] = useState(g.mode);
  useEffect(() => {
    const unsubscribe = subscribe(() => refresh((n) => n + 1));
    let alive = true,
      stamp = "",
      lastKills = 0;
    function update() {
      const g = s.g;
      if (g.end && !s.done) {
        s.done = true;
        const id = g.board.id,
          prev = stats[id],
          stars = g.food
            ? g.food === rules.food[g.difficulty]
              ? 3
              : g.food >= rules.food[g.difficulty] / 2
                ? 2
                : 1
            : 0;
        stats[id] = {
          stars: Math.max(prev?.stars || 0, stars),
          record: Math.max(prev?.record || 0, g.round),
          kills: (prev?.kills || 0) + g.kills,
        };
        if (g.food) confetti({ particleCount: 100, spread: 110 });
        save(g, stats);
        s.menu = "end";
      }
      if (g.kills > lastKills) tone(540);
      lastKills = g.kills;
      const key = [
        g.end,
        g.food,
        g.seeds,
        g.round,
        g.spawned,
        g.running,
        g.enemies.length,
      ].join();
      if (stamp !== key) {
        stamp = key;
        sync();
      }
    }
    void mount(
      host.current!,
      () => s.g,
      () => s.sel,
      choose,
      update,
      () => !!s.menu,
    )
      .then((v) => {
        if (alive) {
          view.current = v;
          setLoading(false);
        } else v.destroy();
      })
      .catch(() => setFailed(true));
    const persist = () => {
        if (!s.home) save(s.g, stats);
      },
      id = setInterval(persist, 1800);
    function hide() {
      if (document.hidden) {
        persist();
        if (!s.menu && s.g.running) open("pause");
      }
    }
    document.addEventListener("visibilitychange", hide);
    window.addEventListener("pagehide", persist);
    return () => {
      unsubscribe();
      alive = false;
      view.current?.destroy();
      clearInterval(id);
      document.removeEventListener("visibilitychange", hide);
      window.removeEventListener("pagehide", persist);
    };
  }, [stats]);
  const pwaUpdate = useSyncExternalStore(subscribePwaUpdate, hasPwaUpdate);
  const reloading = useRef(false);
  // Only reload on the home screen. Do not lose an active wave or
  // overwrite a nonexistent save with the initial board.
  useEffect(() => {
    if (!pwaUpdate || reloading.current || !s.home || menu !== "home") return;
    if ((s.resumable || s.g.end) && !save(s.g, s.stats)) return;
    reloading.current = true;
    location.reload();
  }, [pwaUpdate, menu]);
  const t = g.towers.find(
      (t) => t.k === (sel.moving >= 0 ? sel.moving : sel.k),
    ),
    h = heroes[t?.id ?? sel.hero],
    k = sel.k,
    canMove = t && cells.some((c) => movable(g, t, c.id));
  const unlocked = (a: Board) =>
    a.id === 1 || stats[a.id]?.stars || stats[a.id - 1]?.stars;
  function atlas() {
    setMap(b);
    setMode(g.mode);
    setDiff(g.difficulty);
    open("maps");
  }
  const group = g.running ? wave(b, g.round + 1) : g.queue;
  const total = g.mode === 2 ? "∞" : b.waves;
  const active = !!g.running;
  return (
    <main className={"f" + b.family} onClick={() => tone(320)}>
      <div className="garden" />
      <div ref={host} className="board" />
      {!s.home && (
        <>
          {" "}
          <header>
            <button className="location" onClick={atlas}>
              <Map />
              <span>
                <small>
                  {families[b.family]} · {String(b.id).padStart(2, "0")}
                </small>
                {b.name}
              </span>
              <ChevronRight size={19} />
            </button>
            <div className="resources">
              <strong>
                <Art i={14} size={36} />
                {g.seeds}
              </strong>
              <strong>
                <Art i={15} size={36} />
                {g.food}
              </strong>
            </div>
            <div className="tools">
              <button
                onClick={() => {
                  toggle(g);
                  sync();
                }}
                aria-label="Velocidad"
              >
                <FastForward fill="currentColor" size={19} />
                {g.speed}x
              </button>
              <button aria-label="Pausa" onClick={() => open("pause")}>
                <Pause fill="currentColor" />
              </button>
              <button aria-label="Ajustes" onClick={() => open("settings")}>
                <Settings />
              </button>
            </div>
          </header>
          <aside>
            <button
              aria-label="Acercar"
              onClick={() => view.current?.zoom(0.3)}
            >
              <Plus />
            </button>
            <button
              aria-label="Alejar"
              onClick={() => view.current?.zoom(-0.3)}
            >
              <Minus />
            </button>
          </aside>
          <footer>
            {(h || k >= 0) && (
              <section
                className={
                  "context panel " + (k >= 0 && cells[k].x > 10 ? "north" : "")
                }
              >
                {h && <Art i={heroFrame(t?.id ?? sel.hero)} size={58} />}
                <div>
                  <b>
                    {h?.name ?? terrains[b.tiles[k]]}{" "}
                    {t && " · Nv. " + (t.level + 1)}
                  </b>
                  <small>
                    {k >= 0 && terrains[b.tiles[k]] + " · "}
                    {sel.moving >= 0
                      ? "Elige el destino"
                      : h
                        ? h.description +
                          (h.air ? " Aire y tierra." : "") +
                          (b.tiles[k] === 5 && h.support
                            ? " Apoyo +50 %."
                            : b.tiles[k] === 7
                              ? " Túnel disponible."
                              : "")
                        : buildable(b, k)
                          ? "Elige un defensor"
                          : "No se puede construir"}
                  </small>
                  {h && (
                    <small>
                      Alcance {h.range + (b.tiles[k] === 6 ? rules.hill : 0)} ·
                      Potencia{" "}
                      {Math.round(h.power * (1 + (t?.level ?? 0) * 0.5))} ·{" "}
                      {h.delay} s
                    </small>
                  )}
                </div>
                {t ? (
                  sel.moving >= 0 ? (
                    <button
                      className="green"
                      disabled={!movable(g, t, k)}
                      onClick={() => {
                        relocate(g, t, k);
                        reset();
                      }}
                    >
                      Mover aquí
                    </button>
                  ) : (
                    <>
                      {t.level < 3 && (
                        <button
                          className="green"
                          disabled={price(t) > g.seeds}
                          onClick={() => {
                            upgrade(g, t);
                            sync();
                          }}
                        >
                          {h.perks[t.level]} <Seed n={price(t)} />
                        </button>
                      )}
                      {canMove && (
                        <button
                          aria-label="Mover"
                          onClick={() => {
                            sel.moving = t.k;
                            sync();
                          }}
                        >
                          <Move />
                        </button>
                      )}
                      <button onClick={() => open("sell")}>
                        Vender <Seed n={refund(t)} />
                      </button>
                    </>
                  )
                ) : (
                  h && (
                    <button
                      className="green"
                      disabled={!allowed(g, sel.hero, k)}
                      onClick={() => {
                        place(g, sel.hero, k);
                        reset();
                      }}
                    >
                      {k < 0
                        ? "Elige casilla"
                        : !buildable(b, k)
                          ? "Bloqueada"
                          : g.seeds < h.cost
                            ? "Faltan semillas"
                            : !allowed(g, sel.hero, k)
                              ? "Límite alcanzado"
                              : "Colocar"}{" "}
                      <Seed n={h.cost} />
                    </button>
                  )
                )}
                <button aria-label="Cancelar" onClick={reset}>
                  <X />
                </button>
              </section>
            )}
            <div className="dock">
              <button
                aria-label="Anteriores"
                onClick={() =>
                  row.current?.scrollBy({
                    left: -row.current.clientWidth * 0.8,
                    behavior: "smooth",
                  })
                }
              >
                <ChevronLeft />
              </button>
              <div className="cards" ref={row}>
                {heroes.map((a, i) => (
                  <button
                    key={a.name}
                    className={"card " + (sel.hero === i ? "chosen" : "")}
                    style={
                      {
                        "--tone": [
                          "#bcea75",
                          "#ffbc75",
                          "#9fe8ff",
                          "#bde3ff",
                          "#d9afff",
                          "#ffe66e",
                          "#ffc591",
                          "#ff9e7a",
                        ][i % 8],
                      } as CSSProperties
                    }
                    onClick={() => {
                      s.sel = { hero: i, k: t ? -1 : k, moving: -1 };
                      sync();
                    }}
                  >
                    <Art i={heroFrame(i)} size={70} />
                    <b>{a.name}</b>
                    <Seed n={a.cost} />
                  </button>
                ))}
              </div>
              <button
                aria-label="Siguientes"
                onClick={() =>
                  row.current?.scrollBy({
                    left: row.current.clientWidth * 0.8,
                    behavior: "smooth",
                  })
                }
              >
                <ChevronRight />
              </button>
            </div>
            <div className="wave panel">
              <button onClick={() => open("waves")}>
                <Flag fill="#ff9940" size={21} /> Oleada {g.round}/{total}
                <ChevronRight size={18} />
              </button>
              <button
                className="green"
                disabled={active}
                onClick={() => {
                  g.running = true;
                  reset();
                }}
              >
                {active ? (
                  <>
                    {Math.round(
                      ((g.spawned - g.enemies.length) / g.queue.length) * 100,
                    )
                      .toString()
                      .replace(/^-.*/, "0")}{" "}
                    %
                  </>
                ) : (
                  <>
                    <Play fill="white" />
                    Iniciar
                  </>
                )}
              </button>
            </div>
          </footer>
        </>
      )}
      {s.home && (
        <section
          className="welcome"
          aria-label="Hamster Defense"
          inert={menu !== "home"}
        >
          <div className="welcomeActions">
            {failed ? (
              <button onClick={() => location.reload()}>
                Error al cargar · Reintentar
              </button>
            ) : loading ? (
              <div className="panel loader" role="status">
                Cargando el jardín…
                <progress />
              </div>
            ) : (
              <>
                {s.resumable && (
                  <button className="green" onClick={resume}>
                    <Play fill="white" />
                    <span>
                      Continuar partida
                      <small>
                        {b.name} · Oleada {g.round}
                      </small>
                    </span>
                  </button>
                )}
                <button
                  className={s.resumable ? "" : "green"}
                  onClick={() => {
                    setMap(maps[0]);
                    setDiff(1);
                    setMode(0);
                    open("new");
                  }}
                >
                  {s.resumable ? <Plus /> : <Play fill="white" />}Nueva partida
                </button>
                <button onClick={atlas}>
                  <Map />
                  Elegir mapa
                </button>
                <button onClick={() => open("guide")}>
                  <Flag />
                  Cómo jugar
                </button>
              </>
            )}
          </div>
        </section>
      )}
      {menu && menu !== "home" && (
        <div className="veil">
          <section className={"dialog panel " + menu}>
            {menu !== "end" && (
              <button
                className="close"
                aria-label="Cerrar"
                onClick={() => open(s.home ? "home" : g.end ? "end" : "")}
              >
                <X />
              </button>
            )}
            {menu === "replace" ? (
              <>
                <h2>¿Sustituir la partida?</h2>
                <p>
                  Perderás el progreso en {b.name}, oleada {g.round}.
                  Conservarás tus estrellas y récords.
                </p>
                <button onClick={() => open(s.home ? "home" : "")}>
                  Cancelar
                </button>
                <button
                  className="green"
                  onClick={() => start(map, diff, mode)}
                >
                  Empezar en {map.name}
                </button>
              </>
            ) : menu === "maps" || menu === "new" ? (
              <>
                <h2>
                  {menu === "maps" ? "Elige tu aventura" : "Nueva partida"}
                </h2>
                <nav>
                  {modes.map((a, i) => (
                    <button
                      key={a}
                      className={mode === i ? "green" : ""}
                      onClick={() => setMode(i)}
                    >
                      {a}
                    </button>
                  ))}
                </nav>
                {menu === "new" ? (
                  <button className="firstMap" onClick={() => open("maps")}>
                    <Mini b={map} />
                    Cambiar mapa
                  </button>
                ) : (
                  <div className="list">
                    {maps.map((a) => (
                      <button
                        key={a.id}
                        disabled={mode === 1 && !unlocked(a)}
                        className={map === a ? "selected" : ""}
                        onClick={() => {
                          setMap(a);
                          setDiff(a.recommended);
                        }}
                      >
                        <Mini b={a} />
                        {a.id}. {a.name}
                        {!!stats[a.id]?.stars && (
                          <span>
                            <Star fill="gold" size={16} />
                            {stats[a.id].stars}
                          </span>
                        )}
                        {mode === 1 && !unlocked(a) && <Lock size={16} />}
                      </button>
                    ))}
                  </div>
                )}
                <b>
                  {map.name} · {families[map.family]}
                </b>
                <small>
                  {map.desc} · Récord {stats[map.id]?.record || 0} · Repelidos{" "}
                  {stats[map.id]?.kills || 0} · Recomendada{" "}
                  {difficulties[map.recommended]}
                </small>
                <nav>
                  {difficulties.map((a, i) => (
                    <button
                      key={a}
                      className={diff === i ? "selected" : ""}
                      onClick={() => setDiff(i)}
                    >
                      {a}
                    </button>
                  ))}
                </nav>
                <button
                  className="green"
                  disabled={mode === 1 && !unlocked(map)}
                  onClick={() =>
                    s.resumable && !g.end
                      ? open("replace")
                      : start(map, diff, mode)
                  }
                >
                  Empezar nueva partida
                </button>
              </>
            ) : menu === "sell" ? (
              <>
                <h2>¿Vender a {h.name}?</h2>
                <button
                  onClick={() => {
                    if (t) sell(g, t);
                    open();
                    reset();
                  }}
                >
                  Recuperar {t && <Seed n={refund(t)} />}
                </button>
              </>
            ) : menu === "end" ? (
              <>
                <Art i={g.food ? 47 : 0} size={115} />
                <h2>{g.end}</h2>
                {pwaUpdate && <p role="status">Actualización lista · se aplicará al volver al inicio</p>}
                <p>
                  {b.name} · Oleada {g.round} · {g.kills} repelidos
                </p>
                {!!g.food && (
                  <div>
                    {Array.from(
                      {
                        length:
                          g.food === rules.food[g.difficulty]
                            ? 3
                            : g.food >= rules.food[g.difficulty] / 2
                              ? 2
                              : 1,
                      },
                      (_, i) => (
                        <Star key={i} fill="gold" />
                      ),
                    )}
                  </div>
                )}
                {g.food > 0 && maps[b.id] && (
                  <button
                    className="green"
                    onClick={() => start(maps[b.id], g.difficulty, g.mode)}
                  >
                    Siguiente mapa
                  </button>
                )}
                <button onClick={() => start(b, g.difficulty, g.mode)}>
                  Reintentar
                </button>
                <button onClick={atlas}>Ver mapas</button>
                <button onClick={home}>Inicio</button>
              </>
            ) : menu === "guide" ? (
              <>
                <h2>Cómo jugar</h2>
                <Art i={0} size={80} />
                <p>
                  Elige una tarjeta y toca un hexágono libre. Comprueba el
                  alcance y confirma con Colocar. Toca de nuevo al defensor para
                  evolucionarlo.
                </p>
                <div className="enemy">
                  <Art i={34} size={47} />
                  Las colinas añaden un anillo de alcance.
                </div>
                <div className="enemy">
                  <Art i={33} size={47} />
                  Las flores potencian cosechas y auras de velocidad y fuerza.
                </div>
                <div className="enemy">
                  <Art i={35} size={47} />
                  Viaja entre madrigueras. Un Excavador permite trasladar
                  vecinos a cualquier casilla válida.
                </div>
                <div className="enemy">
                  <Art i={22} size={47} />
                  Consulta la próxima oleada. Para las polillas necesitas
                  ataques aéreos.
                </div>
                <p>
                  Conserva toda la comida para ganar tres estrellas. Completar
                  un mapa desbloquea el siguiente en partida libre.
                </p>
                <button onClick={() => open(s.home ? "home" : "settings")}>
                  Volver
                </button>
              </>
            ) : menu === "waves" ? (
              <>
                <h2>
                  Oleada{" "}
                  {g.round +
                    (active && (g.mode === 2 || g.round < b.waves) ? 1 : 0)}
                </h2>
                {active && g.round === b.waves && g.mode !== 2
                  ? "Última oleada en curso"
                  : Array.from(new Set(group)).map((id) => (
                      <div className="enemy" key={id}>
                        <Art i={bugs[id].sprite} size={40} />
                        {bugs[id].name} {bugs[id].air ? " · Aire" : ""} ×{" "}
                        {group.filter((a) => a === id).length}
                      </div>
                    ))}
                <button
                  onClick={() => {
                    g.auto = !g.auto;
                    sync();
                  }}
                >
                  Inicio automático {g.auto ? <Check /> : <X />}
                </button>
              </>
            ) : (
              <>
                <h2>{menu === "pause" ? "En pausa" : "Ajustes"}</h2>
                {pwaUpdate && <p role="status">Actualización lista · se aplicará al volver al inicio</p>}
                <b>
                  {b.name} · {difficulties[g.difficulty]}
                </b>
                <button
                  onClick={() => {
                    localStorage.muted = localStorage.muted === "1" ? "0" : "1";
                    sync();
                  }}
                >
                  {localStorage.muted === "1" ? <VolumeX /> : <Volume2 />}{" "}
                  Sonido
                </button>
                <button
                  onClick={() => {
                    g.auto = !g.auto;
                    sync();
                  }}
                >
                  Oleadas automáticas {g.auto ? <Check /> : <X />}
                </button>
                <button onClick={atlas}>
                  <Map /> Cambiar mapa o modo
                </button>
                <button onClick={() => open("guide")}>Cómo jugar</button>
                <button onClick={home}>
                  <House />
                  Guardar y volver al inicio
                </button>
                <button onClick={() => open("restart")}>
                  <RotateCcw /> Reiniciar
                </button>
                {menu === "restart" && (
                  <button onClick={() => start(b, g.difficulty, g.mode)}>
                    Confirmar reinicio
                  </button>
                )}
                <button className="green" onClick={() => open()}>
                  Continuar
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
