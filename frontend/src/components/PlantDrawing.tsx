import { colors } from "../services/metrics";
import type { State } from "../types";

// Orthographic view of the twelve simulated stations, grouped into three lines.
export function PlantDrawing({ states = [] }: { states?: State[] }) {
  const project = (x: number, y: number, z = 0) =>
    [262 + (x - y) * 0.88, 62 + (x + y) * 0.4 - z].join(",");
  const face = (coords: number[][]) =>
    coords.map(([x, y, z]) => project(x, y, z)).join(" ");
  function box(
    x: number,
    y: number,
    w: number,
    h: number,
    z: number,
    base: number,
    palette: string[],
    key: string,
  ) {
    return (
      <g key={key} stroke="#8bb9ef" strokeWidth=".8" strokeLinejoin="round">
        <polygon
          fill={palette[0]}
          points={face([
            [x, y, z],
            [x + w, y, z],
            [x + w, y + h, z],
            [x, y + h, z],
          ])}
        />
        <polygon
          fill={palette[1]}
          points={face([
            [x + w, y, z],
            [x + w, y + h, z],
            [x + w, y + h, base],
            [x + w, y, base],
          ])}
        />
        <polygon
          fill={palette[2]}
          points={face([
            [x, y + h, z],
            [x + w, y + h, z],
            [x + w, y + h, base],
            [x, y + h, base],
          ])}
        />
      </g>
    );
  }
  const stations = Array.from({ length: 12 }, (_, i) => ({
    i,
    x: (i % 4) * 59,
    y: Math.floor(i / 4) * 65,
  })).sort((a, b) => a.x + a.y - (b.x + b.y));
  return (
    <svg
      className="plant-drawing"
      viewBox="45 4 460 246"
      role="img"
      aria-label="Esquema isométrico da planta com doze postos em três linhas"
    >
      <defs>
        <pattern id="mesh" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r=".65" fill="#91baff" opacity=".45" />
        </pattern>
      </defs>
      <rect x="42" width="465" height="250" fill="url(#mesh)" />
      {box(
        -18,
        -15,
        244,
        203,
        0,
        -5,
        ["#183b61", "#112846", "#0c213f"],
        "slab",
      )}
      {Array.from({ length: 13 }, (_, i) => (
        <line
          key={i}
          x1={project(i * 18, -15).split(",")[0]}
          y1={project(i * 18, -15).split(",")[1]}
          x2={project(i * 18, 187).split(",")[0]}
          y2={project(i * 18, 187).split(",")[1]}
          stroke="#709dd3"
          opacity=".22"
          strokeWidth=".8"
        />
      ))}
      {stations.map(({ i, x, y }) => (
        <g key={i}>
          {box(
            x - 3,
            y - 3,
            44,
            33,
            4,
            0,
            ["#456589", "#304d71", "#213d5f"],
            "base",
          )}
          {box(
            x,
            y,
            36,
            24,
            21 + (i % 3) * 3,
            4,
            ["#6892bd", "#305782", "#416b97"],
            "shell",
          )}
          {box(
            x + 4,
            y + 3,
            18,
            15,
            30 + (i % 3) * 3,
            21 + (i % 3) * 3,
            ["#83a8ce", "#41698d", "#537eaa"],
            "head",
          )}
          <polygon
            fill="#153855"
            stroke="#aac8e9"
            strokeWidth=".8"
            points={face([
              [x + 4, y + 24, 17],
              [x + 22, y + 24, 17],
              [x + 22, y + 24, 8],
              [x + 4, y + 24, 8],
            ])}
          />
          <polygon
            fill={colors[states[i] ?? "production"]}
            points={face([
              [x + 25, y + 24, 17],
              [x + 32, y + 24, 17],
              [x + 32, y + 24, 13],
              [x + 25, y + 24, 13],
            ])}
          />
        </g>
      ))}
    </svg>
  );
}
