// Instancia de un Pokémon (de la party o enemigo). Los datos de especie se copian al crear/evolucionar.
import { resolveAbility } from "./abilities.js";

export function isAlive(pokemon) {
  return !pokemon.fainted && pokemon.hp > 0;
}

export function applySpecies(pokemon, speciesId, data) {
  const species = data.species[speciesId];
  if (!species) throw new Error(`Especie desconocida: ${speciesId}`);
  const { hp: maxHp, ...stats } = species.stats;
  pokemon.speciesId = speciesId;
  pokemon.name = species.name;
  pokemon.types = [...species.types];
  pokemon.maxHp = maxHp;
  pokemon.stats = stats;
  pokemon.moves = [...species.moves];
  pokemon.cooldowns = species.moves.map(() => 0);
  pokemon.passive = speciesAbility(species, data, pokemon.shiny);
  return pokemon;
}

// Habilidad de la instancia: la principal de la especie; los variocolores traen la oculta/secundaria si existe.
export function speciesAbility(species, data, shiny = false) {
  return resolveAbility(data, (shiny && species.altAbility) || species.ability);
}

export function createPokemon({ uid, speciesId, side, row = "front", profileId = "default", shiny = false }, data) {
  const pokemon = {
    uid,
    side,
    row,
    profileId,
    hp: 0,
    shield: 0,
    actionsLeft: 0,
    exp: 0,
    fainted: false,
    status: null,
    staggered: false,
    intent: null,
    heldItem: null
  };
  if (shiny) pokemon.shiny = true; // No altera estadísticas: solo el aspecto y la habilidad (trae la oculta).
  applySpecies(pokemon, speciesId, data);
  pokemon.hp = pokemon.maxHp;
  return pokemon;
}

// Estado transitorio de combate. hp, exp y fainted persisten entre combates de la corrida.
export function resetForCombat(pokemon) {
  pokemon.shield = 0;
  pokemon.actionsLeft = 0;
  pokemon.intent = null;
  pokemon.staggered = false; // El retroceso no queda pendiente entre combates.
  pokemon.berryGuard = false; // La Baya Zidra solo dura un combate.
  pokemon.focusSash = false; // La Banda Focus se rearma al empezar cada combate (heldTriggers).
  pokemon.heldState = { spent: false, struck: false }; // objetos de un solo uso / primer ataque
  pokemon.cooldowns = pokemon.moves.map(() => 0);
  // Estado de habilidades: todo dura un combate (copias de Calco/Momia, Intimidación, Compiescolta...).
  pokemon.passiveOverride = null;
  pokemon.abilityState = null;
  pokemon.statMods = null;
  pokemon.combatTakenMult = 1;
  pokemon.loafing = false;
}

export function tickCooldowns(pokemon) {
  pokemon.cooldowns = pokemon.cooldowns.map((remaining) => Math.max(0, remaining - 1));
}
