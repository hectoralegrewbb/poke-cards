// Clasifica una habilidad en una categoría de ícono según lo que hace en los datos.
// Es una función pura (sin DOM): la UI la usa para elegir el ícono y los tests para validar cobertura.
const weatherEffects = new Set(["setWeather"]);
const cureEffects = new Set(["cureStatus"]);
const healEffects = new Set(["heal"]);
const tempoEffects = new Set(["reduceCooldown", "extendCooldown", "lockMoves", "disableMove", "loseAction"]);
const cardEffects = new Set(["drawCards", "addCards"]);
const statEffects = new Set(["statMod", "download", "moody", "unnerve"]);
const thornEffects = new Set(["damageAttacker", "selfDamage"]);
const afflictEffects = new Set(["status", "randomStatus", "damageStatused"]);
const trickEffects = new Set(["traceAbility", "transform", "spreadAbility", "focusSash", "teamDamageTaken", "flagIfAlly"]);

export const abilityCategories = ["weather", "immune", "cure", "heal", "evade", "luck", "tempo", "cards", "stat", "thorns", "afflict", "guard", "power", "trick"];

const effectTypes = (ability) => (ability.triggers ?? []).flatMap((trigger) => (trigger.effects ?? []).map((effect) => effect.type));
const modifierKinds = (ability) => (ability.modifiers ?? []).map((modifier) => modifier.kind);
const flagNames = (ability) => Object.keys(ability.flags ?? {});
const hasAny = (list, set) => list.some((item) => set.has(item));

// Orden = prioridad: lo más distintivo de la habilidad gana.
export function abilityCategory(id, ability) {
  const effects = effectTypes(ability);
  const kinds = modifierKinds(ability);
  const flags = flagNames(ability);
  if (hasAny(effects, weatherEffects) || flags.includes("weatherImmune") || flags.includes("airLock")) return "weather";
  if ((ability.immune ?? []).length) return "immune";
  if ((ability.statusGuard ?? []).length || hasAny(effects, cureEffects)) return "cure";
  if (hasAny(effects, healEffects) || flags.includes("poisonHeal")) return "heal";
  if (kinds.includes("dodge") || flags.includes("noGuard")) return "evade";
  if (kinds.includes("critCoins") || kinds.includes("goldMult") || effects.includes("luckyCoin")) return "luck";
  if (hasAny(effects, tempoEffects)) return "tempo";
  if (hasAny(effects, cardEffects)) return "cards";
  if (hasAny(effects, statEffects) || flags.some((flag) => ["contrary", "simple", "defiant", "statDropImmune"].includes(flag))) return "stat";
  if (hasAny(effects, thornEffects)) return "thorns";
  if (hasAny(effects, afflictEffects)) return "afflict";
  if (hasAny(effects, trickEffects)) return "trick";
  if (kinds.includes("damageTaken") || kinds.includes("flatReduction")) return "guard";
  if (kinds.includes("damageDealt")) return "power";
  return "trick";
}

export function abilityCategoryOf(abilityId, abilities) {
  const ability = abilities?.[abilityId];
  return ability ? abilityCategory(abilityId, ability) : "trick";
}
