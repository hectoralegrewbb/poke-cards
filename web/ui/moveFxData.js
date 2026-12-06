// Mapa tipo de técnica → sprites animados (proyectil + impacto). Datos puros, sin DOM: se testea en node.
// Las tiras viven en assets/fx (ver tools/buildMoveFx.py) y sus medidas en moveFxSheets.js.
import { fxSheets } from "./moveFxSheets.js";

// shot: proyectil que viaja (null = ataque de contacto, solo impacto). hit: animación sobre el blanco.
const byType = {
  normal: { shot: "orbWhite", hit: "smallHit" },
  fire: { shot: "fireball", hit: "explosion2" },
  water: { shot: "waterBolt", hit: "splash" },
  electric: { shot: "boltLight", hit: "smallHit" },
  grass: { shot: "plant", hit: "tentacles" },
  ice: { shot: "iceLance", hit: "constellation" },
  fighting: { shot: null, hit: "impact" },
  poison: { shot: "orbPurple", hit: "worm" },
  ground: { shot: "rock", hit: "magma" },
  flying: { shot: "wind", hit: "wheel" },
  psychic: { shot: "boltArcane", hit: "anima" },
  bug: { shot: "boltStar", hit: "puff" },
  rock: { shot: "rock", hit: "impact" },
  ghost: { shot: "orbDark", hit: "vortex" },
  dragon: { shot: "boltArcane", hit: "eldenRing" },
  dark: { shot: "boltDark", hit: "vortex" },
  steel: { shot: "boltLight", hit: "hyperspeed" }
};
// Ritmo del combate (ms): cada técnica ocupa un "beat"; el proyectil vuela `shot` y el impacto dura `hit`.
export const fxTiming = { beat: 1000, shot: 650, hit: 700 };

const fallback = byType.normal;
const bigPower = 80;

export const moveFxTypes = Object.keys(byType);

// Escala de dibujo: el pixel art nativo (≤48px) se agranda; los efectos de 100+px van casi 1:1.
const displayScale = (sheet) => (fxSheets[sheet].w <= 48 ? 4 : 0.9);

export function moveFxFor(type, power = 0) {
  const entry = byType[type] ?? fallback;
  const big = power >= bigPower;
  const describe = (sheet, boost = 1) => sheet && fxSheets[sheet]
    ? { sheet, ...fxSheets[sheet], size: Math.round(fxSheets[sheet].w * displayScale(sheet) * boost) }
    : null;
  return { shot: describe(entry.shot, big ? 1.3 : 1), hit: describe(big ? "bigHit" : entry.hit), hitExtra: big ? describe(entry.hit) : null };
}
