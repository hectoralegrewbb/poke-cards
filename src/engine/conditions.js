// Condiciones compartidas por objetos equipables y habilidades ("when" en los datos).
// ctx: { holder, other, move, typeMultiplier, stab, isCrit, weather, turn, spread }
// holder = dueño del objeto/habilidad; other = el rival de esa interacción (objetivo o atacante).

const asList = (value) => (Array.isArray(value) ? value : [value]);

const checks = {
  category: (value, { move }) => move?.category === value,
  moveType: (value, { move }) => asList(value).includes(move?.type),
  moveTag: (value, { move }) => Boolean(move?.tags?.includes(value)),
  superEffective: (value, { typeMultiplier }) => (typeMultiplier > 1) === value,
  notVeryEffective: (value, { typeMultiplier }) => (typeMultiplier > 0 && typeMultiplier < 1) === value,
  stab: (value, { stab }) => Boolean(stab) === value,
  crit: (value, { isCrit }) => Boolean(isCrit) === value,
  hpBelow: (value, { holder }) => holder.hp / holder.maxHp < value,
  fullHp: (value, { holder }) => (holder.hp === holder.maxHp) === value,
  hasStatus: (value, { holder }) => Boolean(holder.status) === value,
  status: (value, { holder }) => holder.status === value,
  minCost: (value, { move }) => move?.cost >= value,
  maxCost: (value, { move }) => move?.cost <= value,
  maxPower: (value, { move }) => move?.power > 0 && move.power <= value,
  hasEffects: (value, { move }) => (move?.effects?.length > 0) === value,
  firstAttack: (value, { holder }) => !holder.heldState?.struck === value,
  firstHitTaken: (value, { holder }) => !holder.abilityState?.wasHit === value,
  lastHitType: (value, { holder, move }) => (Boolean(move) && holder.abilityState?.lastHitType === move.type) === value,
  weather: (value, { weather }) => (value === "any" ? Boolean(weather) : asList(value).includes(weather)),
  noWeather: (value, { weather }) => !weather === value,
  turnBelow: (value, { turn }) => (turn ?? 1) < value,
  evenTurn: (value, { turn }) => ((turn ?? 1) % 2 === 0) === value,
  targetType: (value, { other }) => Boolean(other) && asList(value).some((type) => other.types.includes(type)),
  targetSharesType: (value, { holder, other }) => (Boolean(other) && other.types.some((type) => holder.types.includes(type))) === value,
  targetDamaged: (value, { other }) => (Boolean(other) && other.hp < other.maxHp) === value,
  flag: (value, { holder }) => Boolean(holder.abilityState?.flags?.[value]),
  noHeldItem: (value, { holder }) => !holder.heldItem === value,
  spread: (value, { spread }) => Boolean(spread) === value,
  side: (value, { holder }) => holder.side === value
};

export function conditionHolds(when = {}, ctx) {
  for (const [key, value] of Object.entries(when)) {
    const check = checks[key];
    if (!check) throw new Error(`Condición desconocida: ${key}`);
    if (!check(value, ctx)) return false;
  }
  return true;
}

export function hasCondition(key) {
  return Object.hasOwn(checks, key);
}
