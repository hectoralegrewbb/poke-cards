import {
  abilityDamageMultiplier, abilityFlag, abilityFlatReduction, adjustTypeMultiplier, critBlocked, effectiveStat, findImmunity, weatherMultiplier
} from "./abilities.js";
import { damageItemMultiplier, flatDamageReduction } from "./heldItems.js";
import { getTypeMultiplier } from "./typeChart.js";

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

// Crítico = todas las monedas salen cara. Cada moneda de la suerte quita una moneda (mínimo 1).
export function flipCritCoins(rng, coins, luckyCoins = 0) {
  const effectiveCoins = Math.max(1, coins - luckyCoins);
  let heads = 0;
  for (let i = 0; i < effectiveCoins; i += 1) {
    if (rng.flip()) heads += 1;
  }
  return { isCrit: heads === effectiveCoins, luckyCoinsUsed: coins - effectiveCoins };
}

// field: { weather, turn } del combate (abilities.fieldOf). spread: el golpe alcanza a varios objetivos.
export function calculateDamage({ attacker, defender, move, boostPower = 0, isCrit, balance, typeChart, heldItems = null, field = {}, spread = false }) {
  const combat = balance.combat;
  const isPhysical = move.category === "physical";
  const burned = isPhysical && attacker.status === "burn" && !abilityFlag(attacker, "ignoreBurn");
  const attackStat = effectiveStat(attacker, isPhysical ? "atk" : "spa", defender) * (burned ? 0.75 : 1);
  const defenseStat = effectiveStat(defender, isPhysical ? "def" : "spd", attacker);
  const statRatio = clamp(attackStat / defenseStat, combat.statRatioMin, combat.statRatioMax);
  const typeMultiplier = adjustTypeMultiplier(attacker, defender, move, getTypeMultiplier(typeChart, move.type, defender.types), typeChart);
  const immunity = findImmunity(attacker, defender, move, typeMultiplier);
  if (immunity) return { damage: 0, typeMultiplier: 0, isCrit: false, stab: false, immunity };
  const stab = attacker.types.includes(move.type) ? combat.stabMultiplier : 1;
  const crit = Boolean(isCrit) && !critBlocked(attacker, defender);
  const critMultiplier = crit ? combat.critMultiplier : 1;

  const context = { attacker, defender, move, typeMultiplier, stab: stab > 1, isCrit: crit };
  const itemMultiplier = damageItemMultiplier(heldItems, context);
  const abilityMultiplier = abilityDamageMultiplier({ ...context, weather: field.weather, turn: field.turn, spread });
  const raw = (move.power + boostPower) * statRatio * stab * typeMultiplier * critMultiplier * itemMultiplier * abilityMultiplier
    * weatherMultiplier(field.weather, move.type);
  const reduction = flatDamageReduction(heldItems, defender) + abilityFlatReduction(attacker, defender);
  const damage = typeMultiplier === 0 ? 0 : Math.max(1, Math.round(raw) - reduction);
  return { damage, typeMultiplier, isCrit: crit, stab: stab > 1 };
}

// Fuente única de daño real y previsualización: incluye la reducción por área.
export function calculateMoveDamage({ targetCount = 1, ...options }) {
  const base = calculateDamage({ ...options, spread: targetCount > 1 });
  const factor = targetCount > 1 ? (options.move.spreadMultiplier ?? 0.72) : 1;
  const damage = base.damage === 0 ? 0 : Math.max(1, Math.round(base.damage * factor));
  return { ...base, damage, spreadMultiplier: factor, isSpread: targetCount > 1 };
}

// El escudo absorbe primero. Muta al objetivo y marca fainted si llega a 0.
// pierce: fracción del escudo que el golpe ignora (Vista Lince, Allanamiento).
export function applyDamage(target, amount, { pierce = 0 } = {}) {
  const absorbed = Math.min(Math.floor(target.shield * (1 - pierce)), amount);
  target.shield -= absorbed;
  let hpLost = Math.min(target.hp, amount - absorbed);
  // Baya Zidra: un golpe letal deja al Pokémon con 1 PS y consume la baya.
  // Banda Focus: lo mismo, pero solo si estaba con los PS al máximo.
  const lethal = hpLost > 0 && hpLost >= target.hp;
  const byBerry = lethal && Boolean(target.berryGuard);
  const bySash = lethal && !byBerry && Boolean(target.focusSash) && target.hp === target.maxHp;
  const saved = byBerry || bySash;
  const sashLabel = bySash && typeof target.focusSash === "string" ? target.focusSash : "sash";
  if (saved) {
    hpLost = target.hp - 1;
    if (byBerry) target.berryGuard = false;
    else target.focusSash = false;
  }
  target.hp -= hpLost;
  if (target.hp <= 0) {
    target.hp = 0;
    target.fainted = true;
    target.status = null;
    target.staggered = false;
  }
  return { absorbed, hpLost, fainted: target.fainted, saved, savedBy: bySash ? sashLabel : byBerry ? "berry" : null };
}
