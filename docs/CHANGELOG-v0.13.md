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

## v0.13.1 — pasada móvil
- Nueva hoja `web/mobile.css` (se carga al final, todo con prefijo `html[data-theme]` para ganarle al bloque móvil del tema moderno).
- **Combate:** con 4+ Pokémon la página medía 545 px en un celular de 412 → el navegador achicaba todo y los rivales quedaban fuera de vista. Ahora la grilla usa `minmax(0, 1fr)` y las fichas se reparten el ancho de la fila.
- **Técnicas:** la grilla móvil tenía menos columnas que hijos y cortaba costo y CD; filas de 42 px táctiles, nombre legible y elipsis si no entra.
- **Textos:** chips de tipo, nivel, PS y cartas subidos de 6–8 px a 8–11 px (≈13–17 px reales). Texto de la habilidad en combate ya no queda blanco sobre blanco.
- **Mapa:** tarjetas de destino compactas (icono a la derecha, sin hueco vacío). El título del gimnasio mostraba el tipo en inglés (ROCK, FLYING): ahora se traduce.
- **Equipo:** filas más claras, nombre y nivel más grandes, botones FRENTE/FONDO y OBJETO de tamaño razonable.
- Campanita y opciones se desplazan con la página en móvil (fijas tapaban tarjetas y contadores).

## v0.13.2 — íconos y textos
- **Íconos de habilidad por categoría** (14): clima, inmunidad, cura de estados, curación, esquiva, suerte, ritmo/cooldown, cartas, stats, púas/contacto, estados, defensa, poder y trucos. La categoría se deduce de los datos (`src/engine/abilityCategory.js`), así que las 164 quedan cubiertas y una habilidad nueva recibe ícono sola. Se ven en el panel de equipo, la elección de inicial, la captura y la línea de habilidad del combate.
- **Técnicas:** glifo pixel de cada uno de los 17 tipos y de la categoría (físico / especial / apoyo). En móvil reemplazan al chip de texto (ocupan menos y se leen mejor); en escritorio van junto al chip. También en el tutor de técnicas.
- Set en `web/ui/iconSets.js`; helpers `abilityIcon`, `typeIcon`, `moveCategoryIcon` en `pixelIcons.js`. Test nuevo `abilityIcons.test.js`.
- **Voseo unificado:** la historia estaba en tuteo y la interfaz en voseo; ahora todo está en voseo (58 líneas de diálogo, un tip de carga). Las claves de `i18n/en.story.json` se renombraron en consecuencia; `story.test.js` ahora exige voseo.
- "EVO 1 MED." pasó a "evoluciona con 1 medalla".

# v0.13.3 — Animaciones de ataque

- Los ataques con daño ahora usan **sprites animados**: un proyectil que viaja del atacante al blanco y una animación de impacto sobre el blanco, según el tipo de la técnica (17 tipos mapeados en `web/ui/moveFxData.js`). Las técnicas de contacto (Lucha) van directo al impacto. Con poder ≥ 80 se suma un impacto grande extra y el proyectil crece 30 %.
- Con `prefers-reduced-motion` o si falta una tira, se usan los efectos CSS de antes.
- Módulos nuevos: `web/ui/moveFx.js` (DOM, tiras con `steps()`), `web/ui/moveFxData.js` (mapa puro, testeado), `web/ui/moveFxSheets.js` (medidas, generado).
- `tools/buildMoveFx.py` regenera `assets/fx/` desde los packs originales: recorta frames vacíos, toma 1 de cada 2 frames, reduce a 96–160 px y cuantiza a 128 colores. Los ~94 MB del pack quedaron en ~0,7 MB (`tests/moveFx.test.js` fija un tope de 1 MB).
- **Créditos / licencias (`assets/fx`):** proyectiles de *Pixelart Spells* (pack de OpenGameArt) y efectos de *vfx_free_pack*. Ninguno de los dos zips trae archivo de licencia, así que conviene confirmar los términos en la página de origen antes de publicar fuera del grupo de amigos. No se usaron los assets de Pokémon Showdown (derivados de Nintendo, cliente AGPLv3).

# v0.13.4 — Historia vuelve al tuteo

- Los diálogos de la historia (`data/story.json` + `i18n/en.story.json`) vuelven al tuteo neutro; el voseo quedaba antinatural en el relato. La interfaz y los consejos de carga siguen en voseo.
- `tests/story.test.js` vuelve a exigir tuteo en la historia.

# v0.13.5 — Fix: pantalla desplazada al atacar

- Con las animaciones nuevas, cada impacto agregaba un `<span>` vacío al `.field` (que es una grilla): durante ~0,5 s ocupaba una celda y desplazaba a los Pokémon. Ahora con sprites no se agrega ese elemento. Verificado en 412×915: las posiciones de las fichas no cambian durante el ataque.

# v0.13.6 — Ritmo de combate y saltos de ataque

- **Más lento:** cada técnica ocupa 1000 ms (antes 520). El proyectil vuela 650 ms, el impacto dura 700 ms y el daño/KO se muestra cuando llega el impacto. Ajustable en `fxTiming` (`web/ui/moveFxData.js`).
- **Salto de ataque dirigido:** el Pokémon que ataca se desplaza hacia su blanco real (máx. 40 px, `--lx/--ly`) en vez de un desplazamiento fijo; el fijo empujaba las fichas fuera de la pantalla en móvil, sobre todo a las de la derecha y a los rivales.
- **Impactos dentro del campo:** el sprite de impacto se acota a los bordes del campo; uno de 140 px junto al borde ensanchaba la página.

# v0.13.7 — Primero la animación, después la vida

- La barra de PS y el número (`8/16`) se mantienen en el valor anterior hasta que llega el impacto de cada golpe; recién ahí bajan. Aplica a daño de técnicas, veneno/quemadura, clima y curaciones. Cada Pokémon baja en el momento de su propio golpe (turno enemigo con varios ataques incluido). Los fx llevan `bar: true` (`combatView.js`) y `animateBars(root, effects)` los programa.

# v0.13.8 — El KO también espera al golpe

- Una ficha que queda debilitada seguía apareciendo gris (`.dead`) apenas se resolvía la acción, antes de que llegara el ataque. Ahora conserva su aspecto normal (`.dying`) hasta el impacto y recién entonces se hunde y se pone gris. Verificado en combate real: la ficha se ve viva durante el vuelo y el impacto, y la vida llega a 0 después.
- Nota: el panel de equipo del mapa no se muestra durante el combate, así que no necesita este retraso; la vida visible en combate está en las fichas.
