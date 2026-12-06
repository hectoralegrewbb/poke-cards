// Habilidades (data/abilities.json): una por especie, también en los rivales. Este módulo resuelve sus partes
// "pasivas" (inmunidades, multiplicadores, esquiva, clima) y ejecuta sus disparadores. Los efectos nuevos viven
// en abilityEffects.js; los efectos genéricos (curar, escudo, estado...) se reutilizan de effects.js.
import { emit, getLiving } from "./combatState.js";
import { conditionHolds } from "./conditions.js";
import { applyEffects } from "./effects.js";
import { isAlive } from "./pokemon.js";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const weatherTypes = Object.freeze({ rain: { water: 1.3, fire: 0.7 }, sun: { fire: 1.3, water: 0.7 } });
const weatherSafeTypes = Object.freeze({ sand: ["rock", "ground", "steel"], hail: ["ice"] });

// Una habilidad copiada (Calco, Momia, Impostor) solo dura el combate: passiveOverride se limpia en resetForCombat.
export function getAbility(pokemon) {
  return pokemon?.passiveOverride ?? pokemon?.passive ?? null;
}

export function abilityFlag(pokemon, flag) {
  return getAbility(pokemon)?.flags?.[flag];
}

export function abilityState(pokemon) {
  return (pokemon.abilityState ??= { flags: {}, wasHit: false, spent: {} });
}

// Rompemoldes / Turbollama / Terravoltaje: el atacante ignora la habilidad defensiva del rival.
export function breaksMold(attacker) {
  return Boolean(abilityFlag(attacker, "moldBreaker"));
}

const defensive = (attacker, defender) => (breaksMold(attacker) ? null : getAbility(defender));

// ---- Clima ----
export function activeWeather(state) {
  if (!state.weather) return null;
  const all = [...getLiving(state, "player"), ...getLiving(state, "enemy")];
  return all.some((pokemon) => abilityFlag(pokemon, "airLock")) ? null : state.weather.type;
}

export function fieldOf(state) {
  return { weather: activeWeather(state), turn: state.turn };
}

export function weatherMultiplier(weather, moveType) {
  return weatherTypes[weather]?.[moveType] ?? 1;
}

export function tickWeather(state) {
  if (!state.weather) return;
  state.weather.turnsLeft -= 1;
  if (state.weather.turnsLeft > 0) return;
  emit(state, { type: "weatherEnded", weather: state.weather.type });
  state.weather = null;
}

function weatherImmune(pokemon, weather) {
  if (weatherSafeTypes[weather]?.some((type) => pokemon.types.includes(type))) return true;
  const immune = abilityFlag(pokemon, "weatherImmune");
  return immune === true || (Array.isArray(immune) && immune.includes(weather)) || Boolean(abilityFlag(pokemon, "indirectImmune"));
}

// Tormenta de arena y granizo: 5% de los PS máximos al final de la ronda, ignora el escudo y nunca debilita del todo
// al último Pokémon por sí solo (mínimo 1 PS), para que el clima no decida combates solo.
export function applyWeatherDamage(state) {
  const weather = activeWeather(state);
  if (weather !== "sand" && weather !== "hail") return;
  for (const pokemon of [...getLiving(state, "player"), ...getLiving(state, "enemy")]) {
    if (weatherImmune(pokemon, weather)) continue;
    const lost = Math.min(pokemon.hp - 1, Math.max(1, Math.ceil(pokemon.maxHp * 0.05)));
    if (lost <= 0) continue;
    pokemon.hp -= lost;
    emit(state, { type: "weatherDamage", targetId: pokemon.uid, weather, amount: lost });
  }
}

// ---- Daño ----
// Estadística efectiva: base x modificadores de combate (Intimidación, Descarga...). Ignorante no ve los del rival.
export function effectiveStat(pokemon, stat, opponent = null) {
  const base = pokemon.stats[stat];
  if (opponent && abilityFlag(opponent, "unaware")) return base;
  return base * (pokemon.statMods?.[stat] ?? 1);
}

export function adjustTypeMultiplier(attacker, defender, move, typeMultiplier, typeChart) {
  if (abilityFlag(attacker, "normalize")) return 1;
  if (typeMultiplier === 0 && abilityFlag(attacker, "scrappy") && ["normal", "fighting"].includes(move.type) && defender.types.includes("ghost")) {
    const rest = defender.types.filter((type) => type !== "ghost");
    return rest.reduce((total, type) => total * (typeChart[move.type]?.[type] ?? 1), 1);
  }
  return typeMultiplier;
}

// Devuelve la entrada de inmunidad de la habilidad del defensor (Levitación, Absorbe Agua, Superguarda...) o null.
export function findImmunity(attacker, defender, move, typeMultiplier) {
  const ability = defensive(attacker, defender);
  if (!ability?.immune || move.power <= 0 || attacker === defender) return null;
  return ability.immune.find((entry) => (entry.moveType ? entry.moveType === move.type : true)
    && (!entry.notSuperEffective || typeMultiplier <= 1)) ?? null;
}

export function critBlocked(attacker, defender) {
  return Boolean(defensive(attacker, defender)?.flags?.critImmune);
}

function product(modifiers, kind, ctx) {
  return (modifiers ?? []).filter((modifier) => modifier.kind === kind && conditionHolds(modifier.when, ctx))
    .reduce((total, modifier) => total * modifier.mult, 1);
}

// ctx: { attacker, defender, move, typeMultiplier, stab, isCrit, weather, turn, spread }
export function abilityDamageMultiplier({ attacker, defender, ...rest }) {
  const dealt = product(getAbility(attacker)?.modifiers, "damageDealt", { ...rest, holder: attacker, other: defender });
  const taken = product(defensive(attacker, defender)?.modifiers, "damageTaken", { ...rest, holder: defender, other: attacker });
  return dealt * taken * (defender.combatTakenMult ?? 1);
}

export function abilityFlatReduction(attacker, defender) {
  return (defensive(attacker, defender)?.modifiers ?? []).filter((modifier) => modifier.kind === "flatReduction")
    .reduce((total, modifier) => total + modifier.amount, 0);
}

export function abilityCritDelta(attacker) {
  return (getAbility(attacker)?.modifiers ?? []).filter((modifier) => modifier.kind === "critCoins")
    .reduce((total, modifier) => total + modifier.amount, 0);
}

export function abilityGoldMultiplier(party) {
  return party.reduce((total, pokemon) => total * (getAbility(pokemon)?.modifiers ?? [])
    .filter((modifier) => modifier.kind === "goldMult").reduce((sub, modifier) => sub * modifier.mult, 1), 1);
}

export function dodgeChance(state, attacker, defender, move) {
  if (abilityFlag(attacker, "noGuard") || abilityFlag(defender, "noGuard")) return 0;
  const ability = defensive(attacker, defender);
  const ctx = { holder: defender, other: attacker, move, weather: activeWeather(state), turn: state.turn };
  const chance = (ability?.modifiers ?? []).filter((modifier) => modifier.kind === "dodge" && conditionHolds(modifier.when, ctx))
    .reduce((total, modifier) => total + modifier.chance, 0);
  return clamp(chance, 0, 0.5);
}

export function shieldPierce(attacker) {
  return clamp(abilityFlag(attacker, "shieldPierce") ?? 0, 0, 1);
}

// ---- Disparadores ----
// on: combatStart, turnStart, onHit, onDamaged, onKO, onFainted, onVictory.
// extra: { target, attacker, move, damage, isCrit }. El objetivo por defecto de los efectos es el rival de la interacción.
export function runAbilityTriggers(state, on, holder, extra = {}) {
  const ability = getAbility(holder);
  if (!ability?.triggers || (on !== "onFainted" && !isAlive(holder))) return false;
  const memory = abilityState(holder);
  const other = extra.attacker ?? extra.target ?? null;
  const ctx = { holder, other, move: extra.move, isCrit: extra.isCrit, weather: activeWeather(state), turn: state.turn };
  let fired = false;
  ability.triggers.forEach((trigger, index) => {
    if (trigger.on !== on || (trigger.once && memory.spent[index])) return;
    if (!conditionHolds(trigger.when, ctx)) return;
    if (trigger.chance !== undefined && state.rng.next() >= trigger.chance) return;
    const effects = holder.side === "enemy" && trigger.enemyEffects ? trigger.enemyEffects : trigger.effects;
    if (!effects?.length) return;
    emit(state, { type: "passiveTriggered", pokemonId: holder.uid, name: ability.name });
    applyEffects(state, effects, { side: holder.side, source: holder, target: other ?? holder, held: extra });
    if (trigger.once) memory.spent[index] = true;
    fired = true;
  });
  return fired;
}

export function runAbilitiesForSide(state, on, side) {
  for (const pokemon of getLiving(state, side)) runAbilityTriggers(state, on, pokemon);
}

// Estados: inmunidad o resistencia según la habilidad (Inmunidad, Defensa Hoja con sol, Piel Milagro...).
export function statusGuarded(state, target, status) {
  const guards = getAbility(target)?.statusGuard ?? [];
  const ctx = { holder: target, weather: activeWeather(state), turn: state.turn };
  for (const guard of guards) {
    if (guard.statuses !== "all" && !guard.statuses.includes(status)) continue;
    if (!conditionHolds(guard.when, ctx)) continue;
    if (guard.chance !== undefined && state.rng.next() >= guard.chance) continue;
    return true;
  }
  return false;
}

// Modificadores de estadística de combate, con Cuerpo Puro, Respondón, Simple y Competitivo.
export function applyStatMod(state, pokemon, stat, mult, source = null) {
  if (!isAlive(pokemon)) return;
  const hostile = mult < 1 && source && source.side !== pokemon.side;
  const immune = abilityFlag(pokemon, "statDropImmune");
  if (hostile && (immune === true || (Array.isArray(immune) && immune.includes(stat)))) {
    emit(state, { type: "statBlocked", targetId: pokemon.uid, name: getAbility(pokemon).name });
    return;
  }
  let applied = mult;
  if (abilityFlag(pokemon, "contrary")) applied = 1 / applied;
  if (abilityFlag(pokemon, "simple")) applied *= applied;
  pokemon.statMods ??= {};
  pokemon.statMods[stat] = clamp((pokemon.statMods[stat] ?? 1) * applied, 0.5, 2);
  emit(state, { type: "statChanged", targetId: pokemon.uid, stat, up: applied > 1 });
  if (hostile && abilityFlag(pokemon, "defiant")) applyStatMod(state, pokemon, "atk", 1.25, pokemon);
}

export function resolveAbility(data, abilityId) {
  const ability = abilityId ? data.abilities?.[abilityId] : null;
  return ability ? { id: abilityId, ...ability } : null;
}
