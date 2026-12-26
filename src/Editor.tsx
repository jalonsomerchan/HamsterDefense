import { useState } from "react";
import { maps, cells, terrains, line, validate, type Board } from "./maps";
export default function Editor() {
  const [b, set] = useState<Board>(structuredClone(maps[0])),
    [brush, select] = useState(0),
    [route, setRoute] = useState<number[]>([]);
  const error = validate(b);
  function paint(k: number) {
    const next = structuredClone(b);
    if (brush === 8) {
      setRoute([k]);
      select(1);
      return;
    }
    if (brush === 1 || brush === 9) {
      if (!route.length) return;
      const p = route.concat(line(route.at(-1)!, k).slice(1));
      if (brush === 1) {
        setRoute(p);
        return;
      }
      next.paths.push(p);
      p.forEach((a) => (next.tiles[a] = 1));
      setRoute([]);
      select(8);
    } else next.tiles[k] = brush;
    set(next);
  }
  return (
    <div style={{ height: "100dvh", overflow: "auto", textAlign: "center" }}>
      <h2>Editor de mapas</h2>
      <nav style={{ flexWrap: "wrap", justifyContent: "center" }}>
        {[...terrains, "Entrada", "Despensa"].map((a, i) => (
          <button
            key={i}
            className={brush === i ? "green" : ""}
            onClick={() => select(i)}
          >
            {a}
          </button>
        ))}
        <button
          onClick={() => {
            set({ ...b, tiles: b.tiles.map(() => 0), paths: [] });
            setRoute([]);
            select(8);
          }}
        >
          Limpiar
        </button>
      </nav>
      <p>Marca una entrada, los giros del camino y finalmente la despensa.</p>
      <svg viewBox="0 0 16 7.5" style={{ width: "min(96vw,120vh)" }}>
        {cells.map((a) => (
          <g
            key={a.id}
            onClick={() => paint(a.id)}
            style={{ cursor: "pointer" }}
          >
            <polygon
              points={Array.from({ length: 6 }, (_, i) =>
                [
                  a.x + 0.56 * Math.sin((i * Math.PI) / 3),
                  a.y + 0.56 * Math.cos((i * Math.PI) / 3),
                ].join(","),
              ).join(" ")}
              fill={
                route.includes(a.id)
                  ? "orange"
                  : [
                      "#cdec87",
                      "tan",
                      "gold",
                      "gray",
                      "skyblue",
                      "pink",
                      "green",
                      "brown",
                    ][b.tiles[a.id]]
              }
            />
            <text x={a.x} y={a.y + 0.1} textAnchor="middle" fontSize=".32">
              {b.paths.some((p) => p[0] === a.id)
                ? "E"
                : b.paths.some((p) => p.at(-1) === a.id)
                  ? "D"
                  : a.id}
            </text>
          </g>
        ))}
      </svg>
      <p>{route.length ? "Falta despensa" : error || "Mapa válido"}</p>
      {!error && !route.length && (
        <>
          <a
            href={
              "data:application/json;charset=utf-8," +
              encodeURIComponent(JSON.stringify(b, null, 2))
            }
            download="mapa.json"
          >
            Exportar JSON
          </a>
          <button
            style={{ margin: "10px auto" }}
            onClick={() => {
              sessionStorage.preview = JSON.stringify(b);
              window.location.search = "?preview";
            }}
          >
            Probar mapa
          </button>
        </>
      )}
    </div>
  );
}
