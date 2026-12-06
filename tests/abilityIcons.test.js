import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { abilityCategory, abilityCategories } from "../src/engine/abilityCategory.js";

const abilities = JSON.parse(readFileSync(new URL("../data/abilities.json", import.meta.url), "utf8"));
const iconSource = readFileSync(new URL("../web/ui/iconSets.js", import.meta.url), "utf8");
const capitalize = (text) => text[0].toUpperCase() + text.slice(1);

test("las 164 habilidades caen en una categoría con ícono dibujado", () => {
  for (const [id, ability] of Object.entries(abilities)) {
    const category = abilityCategory(id, ability);
    assert.ok(abilityCategories.includes(category), `${id} → ${category}`);
    assert.ok(iconSource.includes(`ability${capitalize(category)}:`), `falta ícono para ${category}`);
  }
});

test("todas las categorías se usan al menos una vez", () => {
  const used = new Set(Object.entries(abilities).map(([id, ability]) => abilityCategory(id, ability)));
  for (const category of abilityCategories) assert.ok(used.has(category), `categoría sin habilidades: ${category}`);
});

test("hay glifo para cada tipo y categoría de técnica", () => {
  for (const type of ["normal", "fire", "water", "electric", "grass", "ice", "fighting", "poison", "ground", "flying", "psychic", "bug", "rock", "ghost", "dragon", "dark", "steel"])
    assert.ok(new RegExp(`\\b${type}: \\[`).test(iconSource), `falta glifo ${type}`);
  for (const category of ["Physical", "Special", "Status"]) assert.ok(iconSource.includes(`category${category}:`));
});
