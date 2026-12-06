import { abilityCritDelta, abilityFlag, abilityState, dodgeChance, fieldOf, getAbility, runAbilityTriggers, shieldPierce } from "./abilities.js";
import { applyDamage, calculateMoveDamage, flipCritCoins } from "./damage.js";
import { emit } from "./combatState.js";
import { applyEffects } from "./effects.js";
import { critCoinDelta } from "./heldItems.js";
import { runHeldTriggers } from "./heldTriggers.js";
import { getPowerBonus } from "./modifiers.js";
import { isAlive } from "./pokemon.js";
import { getMoveTargets } from "./targeting.js";
import { getTypeMultiplier } from "./typeChart.js";

// Inmunidad por habilidad (Absorbe Agua, Absorbe Fuego...): el golpe no hace daño y quizá cura o potencia al defensor.
function absorbHit(state, actor, defender, moveId, immunity) {
  emit(state, { type: "abilityImmune", actorId: actor.uid, targetId: defender.uid, moveId, name: getAbility(defender).name });
  if (immunity.effects?.length) applyEffects(state, immunity.effects, { side: defender.side, source: defender, target: defender });
}

// Resuelve un movimiento ya validado: cooldown, daño (con monedas de crítico) y efectos secundarios.
// Lo usan tanto el jugador (actions.js) como los enemigos (enemyAi.js).
export function executeMove(state, actor, moveIndex, target, options = {}) {
  let boostPower = options.boostPower ?? 0;
  const { data, rng } = state;
  const moveId = actor.moves[moveIndex];
  const move = data.moves[moveId];

  // Un solo gasto de energía, una sola tirada de crítico y múltiples impactos si hay área.
  actor.cooldowns[moveIndex] = move.cooldown + 1;
  const targets = getMoveTargets(state, actor, move, target);
  emit(state, { type: "moveUsed", actorId: actor.uid, moveId, targetId: target.uid, targetIds: targets.map((pokemon) => pokemon.uid), boostPower });

  if (move.power > 0) {
    boostPower += getPowerBonus(state, actor, move);
    const isPlayer = actor.side === "player";
    const coins = Math.max(1, (move.critCoins ?? data.balance.combat.critCoins) + critCoinDelta(data.heldItems, actor) + abilityCritDelta(actor));
    const crit = flipCritCoins(rng, coins, isPlayer ? state.luckyCoins : 0);
    if (isPlayer) state.luckyCoins -= crit.luckyCoinsUsed;
    const field = fieldOf(state);
    // Potencia Bruta: más daño a cambio de perder los efectos secundarios.
    const secondary = abilityFlag(actor, "sheerForce") ? [] : move.effects;

    for (const defender of targets) {
      if (defender.hp <= 0) continue;
      if (!isAlive(actor)) break; // Piel Tosca / Casco Dentado pudieron debilitar al atacante a mitad de un ataque de área.
      const chance = dodgeChance(state, actor, defender, move);
      if (chance > 0 && rng.next() < chance) {
        emit(state, { type: "dodged", actorId: actor.uid, targetId: defender.uid, moveId, name: getAbility(defender)?.name ?? null });
        continue;
      }
      const result = calculateMoveDamage({ attacker: actor, defender, move, boostPower, isCrit: crit.isCrit, balance: data.balance, typeChart: data.typeChart, heldItems: data.heldItems, field, targetCount: targets.length });
      if (result.immunity) {
        absorbHit(state, actor, defender, moveId, result.immunity);
        continue;
      }
      const amount = result.damage;
      const applied = applyDamage(defender, amount, { pierce: shieldPierce(actor) });
      emit(state, {
        type: "damage", actorId: actor.uid, targetId: defender.uid, moveId, amount,
        absorbed: applied.absorbed, hpLost: applied.hpLost, typeMultiplier: result.typeMultiplier,
        stab: result.stab, boostPower, isCrit: result.isCrit, spread: targets.length > 1
      });
      if (applied.saved) emit(state, { type: "berrySaved", targetId: defender.uid, by: applied.savedBy });
      if (amount > 0) Object.assign(abilityState(defender), { wasHit: true, lastHitType: move.type });
      if (applied.fainted) emit(state, { type: "fainted", pokemonId: defender.uid });
      else if (result.typeMultiplier > 0) applyEffects(state, secondary, { side: actor.side, source: actor, target: defender });
      // Objetos equipables y habilidades: el atacante golpeó, el defensor recibió daño, y quizá hubo un KO.
      if (applied.hpLost > 0) {
        const hit = { target: defender, damage: applied.hpLost, move, moveId, isCrit: result.isCrit };
        const struck = { attacker: actor, damage: applied.hpLost, move, moveId, isCrit: result.isCrit };
        runHeldTriggers(state, "onHit", actor, hit);
        runAbilityTriggers(state, "onHit", actor, hit);
        if (isAlive(defender)) {
          runHeldTriggers(state, "onDamaged", defender, struck);
          runAbilityTriggers(state, "onDamaged", defender, struck);
        }
        if (applied.fainted) {
          runAbilityTriggers(state, "onFainted", defender, struck);
          runHeldTriggers(state, "onKO", actor, { target: defender, move });
          runAbilityTriggers(state, "onKO", actor, { target: defender, move, moveId });
        }
      }
    }
    (actor.heldState ??= { spent: false, struck: false }).struck = true;
  } else {
    for (const defender of targets) {
      // Los movimientos de estado ofensivos tampoco atraviesan inmunidades de tipo.
      if (move.targetSide !== "self" && getTypeMultiplier(data.typeChart, move.type, defender.types) === 0) {
        emit(state, { type: "moveImmune", actorId: actor.uid, targetId: defender.uid, moveId });
        continue;
      }
      applyEffects(state, move.effects, { side: actor.side, source: actor, target: defender });
    }
  }
}
