# v0.13.0 — Habilidades

## Habilidades oficiales (Gen I–V)
- Las 164 habilidades de Gen I–V adaptadas al sistema de cartas (`data/abilities.json`), una por especie según su habilidad oficial. Reemplazan a las pasivas genéricas por tipo (`scripts/typePassives.js` eliminado).
- **Variocolores:** traen la habilidad oculta (o la secundaria cuando hace falta para cubrir el catálogo).
- **Rivales:** salvajes, líderes, Alto Mando y campeón usan sus habilidades (Intimidación, Presión, Ausente, Rastro, Superguarda…).
- Disparadores nuevos: `onHit`, `onDamaged`, `onKO`, `onFainted`, `onVictory`, además de `combatStart`/`turnStart`/`static`. Condiciones compartidas con los objetos equipables.
- Inmunidades y absorciones (Levitación, Absorbe agua, Pararrayos…), esquivas (Velo arena, Tumbos), cambios de stats con tope 0,5–2 (Competitivo, Respondón, Simple, Rivalidad), estados reflejados (Sincronía, Espejo mágico) y bloqueos (Inmunidad, Insomnio…).
- **Clima:** lluvia, sol, tormenta de arena y granizo (5 turnos). Chip en la barra de combate, daño de clima en el registro.
- UI: habilidad visible al elegir inicial, al capturar, en el panel de equipo (tocá para ver la descripción) y la del rival apuntado debajo de las técnicas (útil en móvil). Textos flotantes de esquiva, inmunidad y stats. Todo traducido ES/EN.

## Dificultad
- Medido con el bot de referencia: las habilidades enemigas endurecían el juego (campeón 17% → 9% regional). Presets recalibrados para que quede ~10% más fácil que v0.12:

| Modalidad | PS | Stats | Campeón (bot) |
| --- | --- | --- | --- |
| Explorador | ×0,75 | ×0,86 | — |
| Entrenador | ×0,92 | ×0,95 | 27% regional · 36% global (antes 17% / 30%) |
| Veterano | ×1,08 | ×1,05 | — |

## Correcciones
- El texto de las pasivas quedaba en el idioma anterior tras cambiar de idioma (ahora se relee al restaurar).
- La previsualización de daño de las intenciones enemigas quedaba vieja tras los efectos de inicio de combate.
- Un ataque en área seguía golpeando aunque el atacante se debilitara por retroceso.
- Los variocolores capturados recibían datos de instancia incorrectos (el fuzz de guardado divergía).
- 2 tests de i18n que fallaban: 42 traducciones de historia faltantes y claves duplicadas en `en.data.json`.
- `tools/rebuildI18n.sh` ya no ejecuta `buildStory.py` (roto desde v0.12.3); la historia se edita a mano.

## Técnico
- Nuevos: `src/engine/abilities.js`, `abilityEffects.js`, `conditions.js`, `tools/buildAbilities.py`, `tests/abilities.test.js` (17 tests). Total 216 tests.
