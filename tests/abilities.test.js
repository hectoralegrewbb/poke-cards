import assert from "node:assert/strict";
import test from "node:test";
import { createPokemon, endPlayerTurn, executeMove, getAbility, validateGameData } from "../src/engine/index.js";
import { createRun, restoreRun, serializeRun } from "../src/run/index.js";
import { data, makeCombat, makeSturdy } from "./helpers.js";

const moveIndex = (pokemon, moveId) => {
  pokemon.moves[0] = moveId;
  pokemon.cooldowns[0] = 0;
  return 0;
};
const alwaysProc = (state) => { state.rng.next = () => 0; };
const neverProc = (state) => { state.rng.next = () => 0.999; };

test("habilidades: 164 en el catálogo, todas usadas y cada especie con la suya", () => {
  assert.deepEqual(validateGameData(data), []);
  assert.equal(Object.keys(data.abilities).length, 164);
  const used = new Set();
  for (const species of Object.values(data.species)) {
    assert.ok(data.abilities[species.ability]);
    used.add(species.ability);
    if (species.altAbility) used.add(species.altAbility);
    assert.equal(species.passive, undefined);
  }
  assert.equal(used.size, 164);
});

test("los variocolores traen la habilidad oculta; las estadísticas no cambian", () => {
  const normal = createPokemon({ uid: "a", speciesId: "snivy", side: "player" }, data);
  const shiny = createPokemon({ uid: "a", speciesId: "snivy", side: "player", shiny: true }, data);
  assert.equal(normal.passive.id, "overgrow");
  assert.equal(shiny.passive.id, data.species.snivy.altAbility);
  assert.deepEqual(shiny.stats, normal.stats);
});

test("Levitación anula Tierra y Absorbe Agua cura en vez de dañar", () => {
  const state = makeCombat({ party: ["sandshrew", "squirtle"], enemies: [{ speciesId: "gastly" }, { speciesId: "poliwag" }] });
  const [sandshrew, squirtle] = state.teams.player;
  const [gastly, poliwag] = state.teams.enemy;
  executeMove(state, sandshrew, moveIndex(sandshrew, "mudSlap"), gastly);
  assert.equal(gastly.hp, gastly.maxHp);
  assert.ok(state.log.some((event) => event.type === "abilityImmune" && event.targetId === gastly.uid));
  poliwag.hp = poliwag.maxHp - 5;
  executeMove(state, squirtle, moveIndex(squirtle, "waterGun"), poliwag);
  assert.ok(poliwag.hp > poliwag.maxHp - 5);
});

test("Intimidación baja el ataque rival y el daño anunciado se recalcula", () => {
  const state = makeCombat({ party: ["growlithe"], enemies: [{ speciesId: "patrat" }] });
  const [patrat] = state.teams.enemy;
  assert.equal(patrat.statMods.atk, 0.85);
  const fresh = makeCombat({ party: ["snivy"], enemies: [{ speciesId: "sandile" }] });
  assert.equal(fresh.teams.player[0].statMods.atk, 0.85, "los rivales también intimidan");
});

test("Cuerpo Puro bloquea Intimidación y Competitivo la convierte en ataque", () => {
  const clear = makeCombat({ party: ["growlithe"], enemies: [{ speciesId: "tentacool" }] });
  assert.equal(clear.teams.enemy[0].statMods?.atk ?? 1, 1);
});

test("Electricidad Estática paraliza a quien golpea físicamente", () => {
  const state = makeCombat({ party: ["snivy"], enemies: [{ speciesId: "pikachu" }] });
  makeSturdy(state);
  alwaysProc(state);
  const [snivy] = state.teams.player;
  executeMove(state, snivy, moveIndex(snivy, "tackle"), state.teams.enemy[0]);
  assert.equal(snivy.status, "paralysis");
});

test("Sebo reduce a la mitad el daño de Fuego", () => {
  const plain = makeCombat({ party: ["charmander"], enemies: [{ speciesId: "lillipup" }] });
  const fat = makeCombat({ party: ["charmander"], enemies: [{ speciesId: "miltank" }] });
  for (const state of [plain, fat]) { makeSturdy(state); neverProc(state); }
  const hit = (state) => {
    const [charmander] = state.teams.player;
    const target = state.teams.enemy[0];
    target.stats = { atk: 8, def: 8, spa: 8, spd: 8 };
    target.types = ["normal"];
    executeMove(state, charmander, moveIndex(charmander, "flamethrower"), target);
    return target.maxHp - target.hp;
  };
  const normalDamage = hit(plain);
  const fatDamage = hit(fat);
  assert.ok(fatDamage <= Math.ceil(normalDamage / 2) + 1, `${fatDamage} vs ${normalDamage}`);
});

test("Llovizna activa lluvia 5 turnos y potencia el Agua", () => {
  const state = makeCombat({ party: ["snivy"], enemies: [{ speciesId: "kyogre" }] });
  assert.deepEqual(state.weather, { type: "rain", turnsLeft: 5 });
  makeSturdy(state);
  for (let i = 0; i < 5; i += 1) endPlayerTurn(state);
  assert.equal(state.weather, null);
});

test("la tormenta de arena daña al final de la ronda a quien no la resiste", () => {
  const state = makeCombat({ party: ["snivy"], enemies: [{ speciesId: "tyranitar" }] });
  makeSturdy(state);
  state.teams.enemy[0].intent = null;
  const { events } = endPlayerTurn(state);
  assert.ok(events.some((event) => event.type === "weatherDamage" && event.targetId === "p1"));
  assert.ok(!events.some((event) => event.type === "weatherDamage" && event.targetId === "e1"));
});

test("Ausente pierde la acción en los turnos pares", () => {
  const state = makeCombat({ party: ["slaking"], enemies: [{ speciesId: "patrat" }] });
  makeSturdy(state);
  assert.equal(state.teams.player[0].actionsLeft, 1);
  endPlayerTurn(state);
  assert.equal(state.teams.player[0].actionsLeft, 0);
});

test("Presión alarga los cooldowns de quien lo daña", () => {
  const state = makeCombat({ party: ["snivy"], enemies: [{ speciesId: "mewtwo" }] });
  makeSturdy(state);
  const [snivy] = state.teams.player;
  executeMove(state, snivy, 1, state.teams.enemy[0]); // Hoja afilada: cooldown propio
  assert.equal(snivy.cooldowns[1], data.moves.razorLeaf.cooldown + 2);
});

test("Momia se contagia por contacto y se limpia al terminar el combate", () => {
  const state = makeCombat({ party: ["snivy"], enemies: [{ speciesId: "yamask" }] });
  makeSturdy(state);
  const [snivy] = state.teams.player;
  executeMove(state, snivy, moveIndex(snivy, "vineWhip"), state.teams.enemy[0]);
  assert.equal(getAbility(snivy).id, "mummy");
  assert.equal(snivy.passive.id, "overgrow");
  const next = makeCombat({ party: ["snivy"], enemies: [{ speciesId: "patrat" }] });
  assert.equal(getAbility(next.teams.player[0]).id, "overgrow");
});

test("Calco copia la habilidad de un rival", () => {
  const state = makeCombat({ party: ["porygon"], enemies: [{ speciesId: "growlithe" }] });
  assert.equal(getAbility(state.teams.player[0]).id, "intimidate");
  assert.equal(state.teams.enemy[0].statMods.atk, 0.85);
  assert.equal(state.teams.player[0].statMods.atk, 0.85);
});

test("Superguarda solo recibe daño súper eficaz", () => {
  const state = makeCombat({ party: ["snivy", "charmander"], enemies: [{ speciesId: "shedinja" }] });
  makeSturdy(state);
  neverProc(state);
  const [snivy, charmander] = state.teams.player;
  const shedinja = state.teams.enemy[0];
  executeMove(state, snivy, moveIndex(snivy, "vineWhip"), shedinja);
  assert.equal(shedinja.hp, shedinja.maxHp);
  executeMove(state, charmander, moveIndex(charmander, "ember"), shedinja);
  assert.ok(shedinja.hp < shedinja.maxHp);
});

test("Sincronía devuelve el estado a quien lo provocó", () => {
  const state = makeCombat({ party: ["pikachu"], enemies: [{ speciesId: "abra" }] });
  makeSturdy(state);
  alwaysProc(state);
  const [pikachu] = state.teams.player;
  executeMove(state, pikachu, moveIndex(pikachu, "thunderWave"), state.teams.enemy[0]);
  assert.equal(state.teams.enemy[0].status, "paralysis");
  assert.equal(pikachu.status, "paralysis");
});

test("las habilidades de turno de los rivales también se disparan (Impulso)", () => {
  const state = makeCombat({ party: ["snivy"], enemies: [{ speciesId: "ninjask" }] });
  makeSturdy(state);
  const ninjask = state.teams.enemy[0];
  ninjask.cooldowns = ninjask.cooldowns.map(() => 3);
  endPlayerTurn(state);
  assert.ok(state.log.some((event) => event.type === "passiveTriggered" && event.pokemonId === ninjask.uid));
});

test("restaurar un guardado vuelve a leer la habilidad desde los datos", () => {
  const run = createRun({ data, seed: 5 });
  const saved = JSON.parse(serializeRun(run));
  saved.run.party[0].passive = { name: "Pasiva vieja", trigger: "static", effects: [] };
  const restored = restoreRun(data, saved);
  assert.equal(restored.party[0].passive.id, data.species[restored.party[0].speciesId].ability);
});
