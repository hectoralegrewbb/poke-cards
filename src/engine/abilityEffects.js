// Efectos que solo usan las habilidades. Se registran en el mismo registro que movimientos, cartas y objetos.
import { abilityFlag, abilityState, applyStatMod, getAbility, resolveAbility, runAbilityTriggers } from "./abilities.js";
import { emit, getLiving, getOpponentSide } from "./combatState.js";
import { registerEffect } from "./effects.js";
import { isAlive } from "./pokemon.js";
import { inflictStatus } from "./status.js";

const uncopyable = new Set(["trace", "imposter", "multitype", "illusion", "wonderGuard", "zenMode"]);
const offensive = ["atk", "def", "spa", "spd"];

// stat puede ser un id o una lista ("atk" | ["atk", "spa"]).
registerEffect("statMod", (state, effect, { targets, source }) => {
  const stats = Array.isArray(effect.stat) ? effect.stat : [effect.stat];
  for (const pokemon of targets) for (const stat of stats) applyStatMod(state, pokemon, stat, effect.mult, source);
});

registerEffect("setWeather", (state, effect) => {
  state.weather = { type: effect.weather, turnsLeft: effect.turns ?? 5 };
  emit(state, { type: "weatherStarted", weather: effect.weather, turns: state.weather.turnsLeft });
});

registerEffect("flag", (state, effect, { targets }) => {
  for (const pokemon of targets) abilityState(pokemon).flags[effect.flag] = true;
});

// Más / Menos: se activa si otro aliado en pie tiene una de las habilidades indicadas.
registerEffect("flagIfAlly", (state, effect, { source, side }) => {
  if (!source) return;
  const partner = getLiving(state, side).some((pokemon) => pokemon !== source && effect.abilities.includes(getAbility(pokemon)?.id));
  if (partner) abilityState(source).flags[effect.flag] = true;
});

function protectedCooldowns(pokemon) {
  return Boolean(abilityFlag(pokemon, "cooldownLock"));
}

// Sombra Trampa / Trampa Arena: las técnicas con costo de los objetivos arrancan bloqueadas unos turnos.
registerEffect("lockMoves", (state, effect, { targets }) => {
  for (const pokemon of targets) {
    if (!isAlive(pokemon) || protectedCooldowns(pokemon)) continue;
    pokemon.cooldowns = pokemon.cooldowns.map((remaining, index) =>
      (state.data.moves[pokemon.moves[index]]?.cost ?? 0) >= (effect.minCost ?? 1) ? Math.max(remaining, effect.turns) : remaining);
    emit(state, { type: "movesLocked", targetId: pokemon.uid, turns: effect.turns });
  }
});

// Presión: alarga los cooldowns ya en curso de las técnicas con enfriamiento propio (nunca la técnica libre).
registerEffect("extendCooldown", (state, effect, { targets }) => {
  for (const pokemon of targets) {
    if (!isAlive(pokemon) || protectedCooldowns(pokemon)) continue;
    pokemon.cooldowns = pokemon.cooldowns.map((remaining, index) =>
      remaining > 0 && (state.data.moves[pokemon.moves[index]]?.cooldown ?? 0) > 0 ? remaining + effect.amount : remaining);
    emit(state, { type: "cooldownExtended", targetId: pokemon.uid, amount: effect.amount });
  }
});

// Cuerpo Maldito: bloquea la técnica con la que lo golpearon.
registerEffect("disableMove", (state, effect, { targets, held }) => {
  const moveId = held?.moveId;
  for (const pokemon of targets) {
    const index = pokemon.moves.indexOf(moveId);
    if (index === -1 || !isAlive(pokemon) || protectedCooldowns(pokemon)) continue;
    if ((state.data.moves[moveId]?.cooldown ?? 0) === 0) continue;
    pokemon.cooldowns[index] = Math.max(pokemon.cooldowns[index], effect.turns);
    emit(state, { type: "moveDisabled", targetId: pokemon.uid, moveId });
  }
});

registerEffect("randomStatus", (state, effect, { targets, source }) => {
  for (const pokemon of targets) inflictStatus(state, pokemon, state.rng.pick(effect.statuses), 1, source);
});

// Mal Sueño: los rivales con estado alterado pierden PS (ignora escudo; Muro Mágico es inmune).
registerEffect("damageStatused", (state, effect, { targets }) => {
  for (const pokemon of targets) {
    if (!isAlive(pokemon) || !pokemon.status || abilityFlag(pokemon, "indirectImmune")) continue;
    const lost = Math.min(pokemon.hp, Math.max(1, Math.round(pokemon.maxHp * effect.fraction)));
    pokemon.hp -= lost;
    emit(state, { type: "recoil", targetId: pokemon.uid, amount: lost });
    if (pokemon.hp === 0) {
      pokemon.fainted = true;
      pokemon.status = null;
      pokemon.staggered = false;
      emit(state, { type: "fainted", pokemonId: pokemon.uid });
    }
  }
});

function copyAbility(state, pokemon, ability, from) {
  if (!ability || uncopyable.has(ability.id)) return false;
  pokemon.passiveOverride = structuredClone(ability);
  emit(state, { type: "abilityCopied", targetId: pokemon.uid, fromId: from?.uid ?? null, name: ability.name });
  return true;
}

function randomOpponent(state, pokemon) {
  const options = getLiving(state, getOpponentSide(pokemon.side)).filter((other) => getAbility(other) && !uncopyable.has(getAbility(other).id));
  return options.length ? state.rng.pick(options) : null;
}

// Calco: copia la habilidad de un rival al azar para este combate y dispara su efecto de inicio.
registerEffect("traceAbility", (state, effect, { source }) => {
  const from = source && randomOpponent(state, source);
  if (from && copyAbility(state, source, getAbility(from), from)) runAbilityTriggers(state, "combatStart", source);
});

// Impostor: copia habilidad y se iguala a las estadísticas de un rival (vía modificadores de combate).
registerEffect("transform", (state, effect, { source }) => {
  const from = source && randomOpponent(state, source);
  if (!from) return;
  source.statMods ??= {};
  for (const stat of offensive) source.statMods[stat] = Math.min(2, Math.max(0.5, from.stats[stat] / source.stats[stat]));
  if (copyAbility(state, source, getAbility(from), from)) runAbilityTriggers(state, "combatStart", source);
});

// Momia: quien lo golpea físicamente pierde su habilidad y pasa a tener Momia este combate.
registerEffect("spreadAbility", (state, effect, { targets }) => {
  const ability = resolveAbility(state.data, effect.abilityId);
  for (const pokemon of targets) {
    if (!isAlive(pokemon) || getAbility(pokemon)?.id === effect.abilityId || getAbility(pokemon)?.id === "multitype") continue;
    copyAbility(state, pokemon, ability, null);
  }
});

// Descarga: sube el ataque que mejor entra contra la defensa media más baja de los rivales.
registerEffect("download", (state, effect, { source }) => {
  const foes = getLiving(state, getOpponentSide(source.side));
  if (!foes.length) return;
  const def = foes.reduce((sum, foe) => sum + foe.stats.def, 0);
  const spd = foes.reduce((sum, foe) => sum + foe.stats.spd, 0);
  applyStatMod(state, source, def < spd ? "atk" : "spa", effect.mult ?? 1.25, source);
});

// Veleta: una estadística sube mucho y otra distinta baja un poco.
registerEffect("moody", (state, effect, { source }) => {
  const up = state.rng.pick(offensive);
  const down = state.rng.pick(offensive.filter((stat) => stat !== up));
  applyStatMod(state, source, up, 1.3, source);
  applyStatMod(state, source, down, 0.9, source);
});

// Nerviosismo: los rivales pierden la Baya Zidra y la Banda Focus preparadas.
registerEffect("unnerve", (state, effect, { targets }) => {
  for (const pokemon of targets) {
    if (!pokemon.berryGuard && !pokemon.focusSash) continue;
    pokemon.berryGuard = false;
    pokemon.focusSash = false;
    emit(state, { type: "guardRemoved", targetId: pokemon.uid });
  }
});

// Compiescolta: el resto del equipo recibe menos daño mientras dure el combate.
registerEffect("teamDamageTaken", (state, effect, { source, side }) => {
  for (const pokemon of getLiving(state, side)) {
    if (pokemon === source) continue;
    pokemon.combatTakenMult = (pokemon.combatTakenMult ?? 1) * effect.mult;
  }
});

// Ausente: pierde la acción de este turno (al jugador se le quitan las acciones; el rival no ejecuta su intención).
registerEffect("loseAction", (state, effect, { source }) => {
  if (!source || !isAlive(source)) return;
  if (source.side === "player") source.actionsLeft = 0;
  else source.loafing = true;
  emit(state, { type: "loafing", targetId: source.uid });
});
