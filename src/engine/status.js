// Estados mayores y retroceso. Sin dependencia de UI: todos los cambios emiten eventos.
import { abilityFlag, getAbility, statusGuarded } from "./abilities.js";
import { emit, getLiving } from "./combatState.js";

export const statusNames = Object.freeze({ poison: "envenenado", burn: "quemado", paralysis: "paralizado", flinch: "retroceso" });

// source (opcional): quien provoca el estado. Lo usan Espejo Mágico (lo devuelve) y Sincronía (lo comparte).
export function inflictStatus(state, target, status, chance = 1, source = null) {
  if (!target || target.fainted || target.hp <= 0) return false;
  if (chance < 1 && state.rng.next() >= chance) return false;
  const hostile = source && source !== target && source.side !== target.side;
  if (hostile && abilityFlag(target, "magicBounce") && !abilityFlag(source, "magicBounce")) {
    emit(state, { type: "statusBlocked", targetId: target.uid, name: getAbility(target).name });
    return inflictStatus(state, source, status, 1, null);
  }
  if (statusGuarded(state, target, status)) {
    emit(state, { type: "statusBlocked", targetId: target.uid, name: getAbility(target).name });
    return false;
  }
  if (status === "flinch") {
    if (target.staggered) return false;
    target.staggered = true;
  } else {
    if (target.status) return false; // Solo un estado mayor a la vez.
    if (status === "burn" && target.types.includes("fire")) return false;
    if (status === "poison" && (target.types.includes("poison") || target.types.includes("steel"))) return false;
    if (!["burn", "poison", "paralysis"].includes(status)) throw new Error(`Estado inválido: ${status}`);
    target.status = status;
  }
  emit(state, { type: "statusApplied", targetId: target.uid, status });
  if (status !== "flinch" && hostile && abilityFlag(target, "synchronize")) inflictStatus(state, source, status, 1, null);
  return true;
}

export function tickStatusForSide(state, side) {
  for (const pokemon of getLiving(state, side)) {
    if (!pokemon.status || pokemon.status === "paralysis" || abilityFlag(pokemon, "indirectImmune")) continue;
    // Antídoto (Poison Heal): el veneno cura en vez de dañar.
    if (pokemon.status === "poison" && abilityFlag(pokemon, "poisonHeal")) {
      const healed = Math.min(pokemon.maxHp - pokemon.hp, Math.max(1, Math.round(pokemon.maxHp * 0.08)));
      pokemon.hp += healed;
      if (healed > 0) emit(state, { type: "healed", targetId: pokemon.uid, amount: healed });
      continue;
    }
    const amount = Math.max(1, Math.ceil(pokemon.maxHp * (pokemon.status === "poison" ? 0.06 : 0.04)));
    // El daño de estado ignora escudos y afecta PS directamente.
    let lost = Math.min(pokemon.hp, amount);
    if (lost >= pokemon.hp && pokemon.berryGuard) {
      lost = pokemon.hp - 1;
      pokemon.berryGuard = false;
      emit(state, { type: "berrySaved", targetId: pokemon.uid });
    }
    pokemon.hp -= lost;
    emit(state, { type: "statusDamage", targetId: pokemon.uid, status: pokemon.status, amount: lost });
    if (pokemon.hp === 0) {
      pokemon.fainted = true;
      pokemon.status = null;
      pokemon.staggered = false;
      emit(state, { type: "fainted", pokemonId: pokemon.uid });
    }
  }
}

export function consumeFlinch(state, pokemon) {
  if (!pokemon.staggered) return false;
  pokemon.staggered = false;
  emit(state, { type: "flinched", targetId: pokemon.uid });
  return true;
}

// Un Pokémon paralizado puede perder su acción; a diferencia de quemadura/veneno,
// no recibe daño automático. La tirada se hace una vez por turno y bando.
export function consumeParalysis(state, pokemon) {
  if (pokemon.status !== "paralysis" || state.rng.next() >= 0.25) return false;
  emit(state, { type: "paralyzed", targetId: pokemon.uid });
  return true;
}
