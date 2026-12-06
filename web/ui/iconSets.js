import { typeColors } from "./labels.js";
// Sets de íconos pixel (grillas de texto) para habilidades, categorías de técnica y tipos.
// Mismas convenciones que pixelIcons.js: "o" contorno, "#" principal, "a" sombra, "w" brillo, "." vacío.
const shade = (hex, factor) => `#${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * factor).toString(16).padStart(2, "0")).join("")}`;

// ---- Habilidades: una categoría por función (ver src/engine/abilityCategory.js) ----
const abilityIcons = {
  abilityWeather: { main: "#a9c9ff", alt: "#41a6f6", rows: [
    "..ooo....",
    ".o###oo..",
    "o#w####o.",
    "o#######o",
    ".ooooooo.",
    "..a.a.a..",
    ".a.a.a...",
    "..a.a.a.."
  ] },
  abilityImmune: { main: "#73eff7", alt: "#41a6f6", rows: [
    "..ooooo..",
    ".o#####o.",
    "o#w#####o",
    "o###o###o",
    "o##o#o##o",
    "o###o###o",
    ".o##a##o.",
    "..ooooo.."
  ] },
  abilityCure: { main: "#38b764", alt: "#257179", rows: [
    "...ooo...",
    "...o#o...",
    "ooo#w#ooo",
    "o#######o",
    "ooo#a#ooo",
    "...o#o...",
    "...ooo..."
  ] },
  abilityHeal: { main: "#ef7d9a", alt: "#b13e53", rows: [
    ".oo...oo.",
    "o##o.o#wo",
    "o###o###o",
    "o#######o",
    ".o#####o.",
    "..o###o..",
    "...o#ao..",
    "....o...."
  ] },
  abilityEvade: { main: "#c9e8f5", alt: "#94b0c2", rows: [
    ".oooo....",
    "o####oo..",
    ".oooo##o.",
    ".....oo#o",
    ".oooooa#o",
    "o####a#o.",
    ".oooo.o.."
  ] },
  abilityLuck: { main: "#ffcd75", alt: "#ef7d57", rows: [
    "..oo.oo..",
    ".o##o##o.",
    "o#w#####o",
    ".o#####o.",
    "..o###o..",
    "..oo#oo..",
    ".o#ooo#o.",
    ".oooooo.."
  ] },
  abilityTempo: { main: "#73eff7", alt: "#3b5dc9", rows: [
    "..ooooo..",
    ".o##a##o.",
    "o#w#a###o",
    "o#######o",
    "o###aaa#o",
    "o#######o",
    ".o#####o.",
    "..ooooo.."
  ] },
  abilityCards: { main: "#f4f4f4", alt: "#94b0c2", rows: [
    ".ooooo...",
    "o#w##o...",
    "o####ooo.",
    "o####o##o",
    ".oooo#a#o",
    "...o####o",
    "...o##ao.",
    "...ooooo."
  ] },
  abilityStat: { main: "#a7f070", alt: "#38b764", rows: [
    "....o....",
    "...o#o...",
    "..o#w#o..",
    ".o##a##o.",
    "ooo#a#ooo",
    "..o#a#o..",
    "..o#a#o..",
    "..ooooo.."
  ] },
  abilityThorns: { main: "#ef7d57", alt: "#b13e53", rows: [
    "o...o...o",
    ".o..o..o.",
    "..o.#.o..",
    "...o#o...",
    "oo##w##oo",
    "...o#o...",
    "..o.#.o..",
    ".o..o..o.",
    "o...o...o"
  ] },
  abilityAfflict: { main: "#b55088", alt: "#6b2d6b", rows: [
    "....o....",
    "...o#o...",
    "..o#w#o..",
    ".o#####o.",
    "o#######o",
    "o###a###o",
    ".o#####o.",
    "..ooooo.."
  ] },
  abilityGuard: { main: "#41a6f6", alt: "#3b5dc9", rows: [
    "ooooooooo",
    "o#w#####o",
    "o#w##o##o",
    "o###ooo#o",
    "oa##o#o#o",
    ".oa####ao",
    ".oaa##aao",
    "..oaaaao.",
    "...ooooo."
  ].map((row) => row.slice(0, 9)) },
  abilityPower: { main: "#d0dae0", alt: "#ef7d57", rows: [
    "......ooo",
    ".....o##o",
    "....o#w#o",
    "...o#w#o.",
    "o.o#w#o..",
    ".o#w#o...",
    "..o#o....",
    ".oaoo....",
    "oao.o...."
  ] },
  abilityTrick: { main: "#ffcd75", alt: "#ef7d57", rows: [
    "....o....",
    "...o#o...",
    "...o#o...",
    "oooo#oooo",
    "o###w###o",
    "oooo#oooo",
    "...o#o...",
    "...o#o...",
    "....o...."
  ] }
};

// ---- Categoría de técnica ----
const moveCategoryIcons = {
  categoryPhysical: { main: "#ffcd75", alt: "#ef7d57", rows: [
    "o...o...o",
    ".o.o#o.o.",
    "..o###o..",
    "oo#####oo",
    ".o##w##o.",
    "oo#####oo",
    "..o###o..",
    ".o.o#o.o.",
    "o...o...o"
  ] },
  categorySpecial: { main: "#b55088", alt: "#6b2d6b", rows: [
    "...o.o...",
    ".ooo#ooo.",
    ".o#####o.",
    "oo#w###oo",
    "o###a###o",
    "oo#####oo",
    ".o#####o.",
    "..ooooo.."
  ] },
  categoryStatus: { main: "#73eff7", alt: "#3b5dc9", rows: [
    "....o....",
    "...o#o...",
    "..o#w#o..",
    ".o#####o.",
    "o###a###o",
    ".o#####o.",
    "..o###o..",
    "...o#o...",
    "....o...."
  ] }
};

// ---- Glifos de tipo (el color sale de typeColors, así nunca se desincronizan) ----
const typeGlyphRows = {
  normal: ["..ooooo..", ".o#####o.", "o##w####o", "o###o###o", "o##o#o##o", "o###o###o", ".o####ao.", "..ooooo.."],
  fire: ["....o....", "...o#o...", "..o##oo..", ".o#w##o..", ".o###a#o.", "o###a###o", "o##aaa##o", ".o#####o.", "..ooooo.."],
  water: ["....o....", "...o#o...", "..o#w#o..", "..o###o..", ".o#w###o.", ".o#####o.", ".o####ao.", "..o##ao..", "...ooo..."],
  electric: ["....ooo..", "...o##o..", "..o##ao..", ".o##aoo..", "o###aaao.", "oooo##ao.", "...o##ao.", "..o#aao..", "..oao...."],
  grass: [".....oooo", "...ooo##o", "..o###w#o", ".o####a#o", ".o###a#o.", "o#o#aoo..", "o.o.o....", "o........"],
  ice: ["....o....", ".o..o..o.", "..o.#.o..", "...o#o...", "oo##w##oo", "...o#o...", "..o.#.o..", ".o..o..o.", "....o...."],
  fighting: [".ooooooo.", "o#o#o#o#o", "o#######o", "o#w#####o", "o#######o", ".o#####o.", "..o###o..", "..ooooo.."],
  poison: ["..ooo....", ".o###o...", "o#w###o.o", "o#####o.o", ".o###o.o#o", "..ooo..o##o", ".......o#o.", "........oo."],
  ground: ["....o....", "...o#o...", "..o#w#o..", ".o#####o.", "o#a###a#o", "oaaaaaaao", "ooooooooo"],
  flying: ["oo.......", "o##oo....", ".o###oo..", ".o#w###oo", "..o#####o", "...o####o", "....oaao.", ".....oo.."],
  psychic: ["...ooo...", ".oo###oo.", "o###o###o", "o##owo##o", "o###o###o", ".oo###oo.", "...ooo..."],
  bug: ["o.......o", ".o.ooo.o.", "..o###o..", ".oo#w#oo.", "o.o###o.o", "..o#a#o..", ".o.ooo.o."],
  rock: ["...ooo...", ".oo###oo.", "o##w####o", "o#######o", "o####a##o", ".o##aaao.", "..ooooooo"],
  ghost: ["..ooooo..", ".o#####o.", "o##w####o", "o#oo#oo#o", "o#oo#oo#o", "o#######o", "o#######o", "o#o###o#o", ".o.o#o.o."],
  dragon: ["o.......o", "oo.....oo", "o#o...o#o", ".o#ooo#o.", "..o###o..", "..o#w#o..", "...o#o...", "....o...."],
  dark: ["..ooooo..", ".o####o..", "o###oo...", "o##o.....", "o##o.....", "o###oo...", ".o####oo.", "..ooooo.."],
  steel: ["..ooooo..", ".o#w###o.", "o###o###o", "o##o.o##o", "o###o###o", ".o###a#o.", "..ooooo.."]
};
const typeIcons = Object.fromEntries(Object.entries(typeGlyphRows).map(([type, rows]) =>
  [`type_${type}`, { main: typeColors[type], alt: shade(typeColors[type], 0.72), rows }]));

export const extraIcons = { ...abilityIcons, ...moveCategoryIcons, ...typeIcons };
