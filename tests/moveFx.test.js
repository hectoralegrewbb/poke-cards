import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync, statSync } from "node:fs";
import { moveFxFor, moveFxTypes } from "../web/ui/moveFxData.js";
import { fxSheets } from "../web/ui/moveFxSheets.js";
import { typeNames } from "../web/ui/labels.js";

const assetUrl = (name) => new URL(`../assets/fx/${name}.png`, import.meta.url);

test("los 17 tipos tienen animación de ataque y no sobra ninguno", () => {
  assert.deepEqual([...moveFxTypes].sort(), Object.keys(typeNames).sort());
});

test("cada tira referenciada existe, tiene frames y medidas válidas", () => {
  for (const type of moveFxTypes) {
    for (const power of [0, 40, 90]) {
      const plan = moveFxFor(type, power);
      assert.ok(plan.hit, `${type} sin impacto`);
      for (const info of [plan.shot, plan.hit, plan.hitExtra].filter(Boolean)) {
        assert.ok(existsSync(assetUrl(info.sheet)), `falta assets/fx/${info.sheet}.png`);
        assert.ok(info.frames >= 1 && info.size > 8, `${info.sheet}: medidas`);
      }
    }
  }
});

test("las tiras de assets/fx pesan poco (presupuesto para móvil)", () => {
  let total = 0;
  for (const name of Object.keys(fxSheets)) total += statSync(assetUrl(name)).size;
  assert.ok(total < 1_000_000, `assets/fx pesa ${Math.round(total / 1024)} KB`);
});

test("los ataques potentes suman un impacto grande y tipo desconocido cae a normal", () => {
  assert.equal(moveFxFor("fire", 100).hit.sheet, "bigHit");
  assert.ok(moveFxFor("fire", 100).hitExtra);
  assert.equal(moveFxFor("fire", 40).hit.sheet, "explosion2");
  assert.equal(moveFxFor("???", 40).shot.sheet, "orbWhite");
  assert.equal(moveFxFor("fighting", 40).shot, null);
});

test("los créditos de los packs están documentados", () => {
  const changelog = readFileSync(new URL("../docs/CHANGELOG-v0.13.md", import.meta.url), "utf8");
  assert.match(changelog, /assets\/fx/);
});
