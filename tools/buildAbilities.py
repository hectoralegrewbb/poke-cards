# Genera data/abilities.json (164 habilidades de Gen I-V adaptadas al combate de cartas), i18n/en.abilities.json
# y asigna ability/altAbility a cada especie de data/species.json (quita las pasivas antiguas).
# Fuente de qué habilidad tiene cada especie: tools/abilities/speciesAbilities.json (PokeAPI, slot 1 y oculta).
# Uso, desde la raíz del juego: python3 tools/buildAbilities.py && bash tools/rebuildI18n.sh
import json, collections

names = json.load(open('tools/abilities/names.json', encoding='utf-8'))
# Nombres que chocan con otra clave de i18n ("Antídoto" ya es un objeto).
names['poisonHeal']['es'] = 'Antídoto natural'
speciesAbilities = json.load(open('tools/abilities/speciesAbilities.json', encoding='utf-8'))

# ---------- helpers de datos ----------
def heal(f, t='self'): return {'type': 'heal', 'fraction': f, 'target': t}
def shield(f, t='self'): return {'type': 'shield', 'fraction': f, 'target': t}
def status(s, t='target'): return {'type': 'status', 'status': s, 'target': t}
def cd(n=1, t='self'): return {'type': 'reduceCooldown', 'amount': n, 'target': t}
def draw(n=1): return {'type': 'drawCards', 'amount': n}
def coin(n=1): return {'type': 'luckyCoin', 'amount': n}
def energy(n=1): return {'type': 'addCards', 'cardId': 'energyBasic', 'amount': n}
def stat(s, m, t='self'): return {'type': 'statMod', 'stat': s, 'mult': m, 'target': t}
def weather(w): return {'type': 'setWeather', 'weather': w, 'turns': 5}
def flag(name): return {'type': 'flag', 'flag': name, 'target': 'self'}
def cure(t='self'): return {'type': 'cureStatus', 'target': t}
def hurt(f): return {'type': 'damageAttacker', 'fraction': f}
def lock(turns, minCost=1): return {'type': 'lockMoves', 'turns': turns, 'minCost': minCost, 'target': 'allEnemies'}
def selfHurt(f): return {'type': 'selfDamage', 'fraction': f, 'target': 'self'}

def T(on, effects, when=None, chance=None, once=False, enemy=None):
    t = {'on': on}
    if when: t['when'] = when
    if chance is not None: t['chance'] = chance
    if once: t['once'] = True
    t['effects'] = effects
    if enemy is not None: t['enemyEffects'] = enemy
    return t

def M(kind, mult=None, **when):
    m = {'kind': kind}
    if mult is not None: m['mult'] = mult
    if when: m['when'] = when
    return m
def dealt(mult, **when): return M('damageDealt', mult, **when)
def taken(mult, **when): return M('damageTaken', mult, **when)
def dodge(chance, **when): return {'kind': 'dodge', 'chance': chance, **({'when': when} if when else {})}
def flat(n): return {'kind': 'flatReduction', 'amount': n}
def crit(n): return {'kind': 'critCoins', 'amount': n}
def gold(m): return {'kind': 'goldMult', 'mult': m}
def guard(statuses, chance=None, **when):
    g = {'statuses': statuses}
    if chance is not None: g['chance'] = chance
    if when: g['when'] = when
    return g
def immune(moveType=None, effects=None, notSuperEffective=False):
    e = {}
    if moveType: e['moveType'] = moveType
    if notSuperEffective: e['notSuperEffective'] = True
    if effects: e['effects'] = effects
    return e

PHYS = {'category': 'physical'}
catalog = collections.OrderedDict()
en = {}

def A(id, es, en_desc, **parts):
    n = names[id]
    entry = {'name': n['es'], 'description': es}
    for key in ('triggers', 'modifiers', 'static', 'immune', 'statusGuard', 'flags'):
        if key in parts: entry[key] = parts[key]
    catalog[id] = entry
    en[n['es']] = n['en']
    en[es] = en_desc

ALL = 'all'

# ---------- Ofensivas por tipo (pinch) ----------
for id, tipo, es_t, en_t in [('overgrow', 'grass', 'Planta', 'Grass'), ('blaze', 'fire', 'Fuego', 'Fire'),
                             ('torrent', 'water', 'Agua', 'Water'), ('swarm', 'bug', 'Bicho', 'Bug')]:
    A(id, f'Con menos de la mitad de sus PS, sus técnicas de tipo {es_t} hacen +50% de daño.',
      f'Below half HP, its {en_t}-type moves deal 50% more damage.',
      modifiers=[dealt(1.5, moveType=tipo, hpBelow=0.5)])

# ---------- Clima ----------
A('drizzle', 'Al empezar el combate invoca lluvia durante 5 turnos (Agua +30%, Fuego −30%).',
  'Summons rain for 5 turns when battle starts (Water +30%, Fire −30%).', triggers=[T('combatStart', [weather('rain')])])
A('drought', 'Al empezar el combate invoca sol intenso durante 5 turnos (Fuego +30%, Agua −30%).',
  'Summons harsh sunlight for 5 turns when battle starts (Fire +30%, Water −30%).', triggers=[T('combatStart', [weather('sun')])])
A('sandStream', 'Al empezar el combate desata una tormenta de arena de 5 turnos: daña cada ronda a quien no sea Roca, Tierra o Acero.',
  'Whips up a 5-turn sandstorm when battle starts: it hurts every non-Rock/Ground/Steel Pokémon each round.',
  triggers=[T('combatStart', [weather('sand')])], flags={'weatherImmune': ['sand']})
A('snowWarning', 'Al empezar el combate desata granizo de 5 turnos: daña cada ronda a quien no sea de tipo Hielo.',
  'Summons a 5-turn hailstorm when battle starts: it hurts every non-Ice Pokémon each round.',
  triggers=[T('combatStart', [weather('hail')])], flags={'weatherImmune': ['hail']})
for id in ('cloudNine', 'airLock'):
    A(id, 'Anula los efectos del clima mientras esté en pie y recibe un 10% menos de daño especial.',
      'Cancels all weather effects while it stands and takes 10% less special damage.',
      modifiers=[taken(0.9, category='special')], flags={'airLock': True})
A('swiftSwim', 'Sus técnicas de Agua hacen +15%. Con lluvia, además reduce 1 sus cooldowns cada turno.',
  'Its Water moves deal 15% more. In rain it also lowers its cooldowns by 1 each turn.',
  modifiers=[dealt(1.15, moveType='water')], triggers=[T('turnStart', [cd(1)], when={'weather': 'rain'})])
A('chlorophyll', 'Sus técnicas de Planta hacen +15%. Con sol, además reduce 1 sus cooldowns cada turno.',
  'Its Grass moves deal 15% more. In sunlight it also lowers its cooldowns by 1 each turn.',
  modifiers=[dealt(1.15, moveType='grass')], triggers=[T('turnStart', [cd(1)], when={'weather': 'sun'})])
A('sandRush', 'Sus técnicas físicas hacen +10%. Con tormenta de arena reduce 1 sus cooldowns cada turno y no sufre su daño.',
  'Its physical moves deal 10% more. In a sandstorm it lowers its cooldowns by 1 each turn and takes no sand damage.',
  modifiers=[dealt(1.1, category='physical')], triggers=[T('turnStart', [cd(1)], when={'weather': 'sand'})], flags={'weatherImmune': ['sand']})
A('sandForce', 'Sus técnicas de Roca, Tierra y Acero hacen +15% (+35% con tormenta de arena). No sufre daño de arena.',
  'Its Rock, Ground and Steel moves deal 15% more (35% in a sandstorm). Immune to sand damage.',
  modifiers=[dealt(1.15, moveType=['rock', 'ground', 'steel']), dealt(1.17, moveType=['rock', 'ground', 'steel'], weather='sand')],
  flags={'weatherImmune': ['sand']})
A('sandVeil', 'Esquiva el 10% de los golpes (25% con tormenta de arena). No sufre daño de arena.',
  'Dodges 10% of attacks (25% in a sandstorm). Immune to sand damage.',
  modifiers=[dodge(0.1), dodge(0.15, weather='sand')], flags={'weatherImmune': ['sand']})
A('snowCloak', 'Esquiva el 10% de los golpes (25% con granizo). No sufre daño de granizo.',
  'Dodges 10% of attacks (25% in hail). Immune to hail damage.',
  modifiers=[dodge(0.1), dodge(0.15, weather='hail')], flags={'weatherImmune': ['hail']})
A('rainDish', 'Al inicio de cada turno recupera un 4% de sus PS (10% con lluvia).',
  'Restores 4% of its HP at the start of each turn (10% in rain).',
  triggers=[T('turnStart', [heal(0.04)]), T('turnStart', [heal(0.06)], when={'weather': 'rain'})])
A('iceBody', 'Al inicio de cada turno recupera un 4% de sus PS (10% con granizo). No sufre daño de granizo.',
  'Restores 4% of its HP at the start of each turn (10% in hail). Immune to hail damage.',
  triggers=[T('turnStart', [heal(0.04)]), T('turnStart', [heal(0.06)], when={'weather': 'hail'})], flags={'weatherImmune': ['hail']})
A('drySkin', 'Inmune al Agua: lo cura un 25%. Recibe +25% de daño de Fuego. Con lluvia se cura un 8% por turno; con sol pierde un 6%.',
  'Immune to Water: it heals 25% instead. Takes 25% more Fire damage. Heals 8% per turn in rain; loses 6% in sunlight.',
  immune=[immune('water', [heal(0.25)])], modifiers=[taken(1.25, moveType='fire')],
  triggers=[T('turnStart', [heal(0.08)], when={'weather': 'rain'}), T('turnStart', [selfHurt(0.06)], when={'weather': 'sun'})])
A('hydration', 'Al inicio de cada turno tiene un 30% de curarse su estado alterado (siempre con lluvia, y además recupera un 6%).',
  'At the start of each turn it has a 30% chance to cure its status (always in rain, plus 6% HP).',
  triggers=[T('turnStart', [cure()], when={'hasStatus': True, 'noWeather': True}, chance=0.3),
            T('turnStart', [cure(), heal(0.06)], when={'weather': 'rain'})])
A('solarPower', 'Sus técnicas especiales hacen +15%. Con sol hacen +40%, pero pierde un 6% de PS por turno.',
  'Its special moves deal 15% more. In sunlight they deal 40% more, but it loses 6% HP per turn.',
  modifiers=[dealt(1.15, category='special'), dealt(1.22, category='special', weather='sun')],
  triggers=[T('turnStart', [selfHurt(0.06)], when={'weather': 'sun'})])
A('leafGuard', 'Al inicio de cada turno tiene un 25% de curarse su estado. Con sol es inmune a los estados alterados.',
  'At the start of each turn it has a 25% chance to cure its status. In sunlight it is immune to status conditions.',
  triggers=[T('turnStart', [cure()], when={'hasStatus': True}, chance=0.25)], statusGuard=[guard(ALL, weather='sun')])
A('flowerGift', 'Al inicio de cada turno cura un 2% de PS a todo su equipo (5% con sol).',
  'At the start of each turn it heals its whole team by 2% (5% in sunlight).',
  triggers=[T('turnStart', [heal(0.02, 'allAllies')]), T('turnStart', [heal(0.03, 'allAllies')], when={'weather': 'sun'})])
A('forecast', 'Con cualquier clima activo sus técnicas hacen +30%; sin clima, sus técnicas especiales hacen +10%.',
  'With any weather active its moves deal 30% more; with no weather its special moves deal 10% more.',
  modifiers=[dealt(1.3, weather='any'), dealt(1.1, category='special', noWeather=True)])
A('harvest', 'Al inicio de cada turno tiene un 50% de recuperar un 6% de PS (siempre con sol).',
  'At the start of each turn it has a 50% chance to restore 6% HP (always in sunlight).',
  triggers=[T('turnStart', [heal(0.06)], when={'noWeather': True}, chance=0.5), T('turnStart', [heal(0.06)], when={'weather': 'sun'})])
A('overcoat', 'No sufre daño de arena ni granizo y recibe un 10% menos de daño especial.',
  'Takes no sand or hail damage and takes 10% less special damage.',
  modifiers=[taken(0.9, category='special')], flags={'weatherImmune': True})

# ---------- Absorción e inmunidades de tipo ----------
A('levitate', 'Flota: es inmune a las técnicas de tipo Tierra.', 'Floats: immune to Ground-type moves.', immune=[immune('ground')])
A('voltAbsorb', 'Inmune a las técnicas Eléctricas: en vez de dañarlo, lo curan un 25%.',
  'Immune to Electric moves: they heal it by 25% instead.', immune=[immune('electric', [heal(0.25)])])
A('waterAbsorb', 'Inmune a las técnicas de Agua: en vez de dañarlo, lo curan un 25%.',
  'Immune to Water moves: they heal it by 25% instead.', immune=[immune('water', [heal(0.25)])])
A('flashFire', 'Inmune al Fuego. Si lo alcanza una técnica de Fuego, sus propias técnicas de Fuego hacen +50% el resto del combate.',
  'Immune to Fire. When hit by a Fire move, its own Fire moves deal 50% more for the rest of the battle.',
  immune=[immune('fire', [flag('flashFire')])], modifiers=[dealt(1.5, moveType='fire', flag='flashFire')])
A('lightningRod', 'Inmune a lo Eléctrico. Si lo alcanza, sus técnicas especiales hacen +30% el resto del combate.',
  'Immune to Electric. When hit by one, its special moves deal 30% more for the rest of the battle.',
  immune=[immune('electric', [flag('charged')])], modifiers=[dealt(1.3, category='special', flag='charged')])
A('stormDrain', 'Inmune al Agua. Si lo alcanza, sus técnicas especiales hacen +30% el resto del combate.',
  'Immune to Water. When hit by it, its special moves deal 30% more for the rest of the battle.',
  immune=[immune('water', [flag('charged')])], modifiers=[dealt(1.3, category='special', flag='charged')])
A('motorDrive', 'Inmune a lo Eléctrico: si lo alcanza, reduce 2 sus cooldowns.',
  'Immune to Electric: when hit by it, its cooldowns drop by 2.', immune=[immune('electric', [cd(2)])])
A('sapSipper', 'Inmune a la Planta: si lo alcanza, su ataque sube un 25% el resto del combate.',
  'Immune to Grass: when hit by it, its Attack rises 25% for the rest of the battle.', immune=[immune('grass', [stat('atk', 1.25)])])
A('wonderGuard', 'Solo lo dañan los ataques súper eficaces. El daño de estados y clima sí lo afecta.',
  'Only super-effective attacks can damage it. Status and weather damage still do.', immune=[immune(notSuperEffective=True)])
A('thickFat', 'Recibe la mitad de daño de las técnicas de Fuego y de Hielo.', 'Takes half damage from Fire and Ice moves.',
  modifiers=[taken(0.5, moveType=['fire', 'ice'])])
A('heatproof', 'Recibe la mitad de daño de las técnicas de Fuego.', 'Takes half damage from Fire moves.', modifiers=[taken(0.5, moveType='fire')])
A('magmaArmor', 'Recibe un 40% menos de daño de Hielo y no sufre daño de granizo.', 'Takes 40% less Ice damage and no hail damage.',
  modifiers=[taken(0.6, moveType='ice')], flags={'weatherImmune': ['hail']})
A('damp', 'Recibe un 30% menos de daño de Fuego. Los rivales con Detonación no lo dañan al caer.',
  'Takes 30% less Fire damage. Foes with Aftermath cannot hurt it when they faint.', modifiers=[taken(0.7, moveType='fire')], flags={'recoilImmune': True})
A('waterVeil', 'Inmune a las quemaduras y recibe un 15% menos de daño de Fuego.', 'Immune to burns and takes 15% less Fire damage.',
  statusGuard=[guard(['burn'])], modifiers=[taken(0.85, moveType='fire')])

# ---------- Contacto (al recibir un golpe físico) ----------
A('static', 'Al recibir un golpe físico, 30% de paralizar al atacante.', 'When hit by a physical move, 30% chance to paralyze the attacker.',
  triggers=[T('onDamaged', [status('paralysis')], when=PHYS, chance=0.3)])
A('flameBody', 'Al recibir un golpe físico, 30% de quemar al atacante.', 'When hit by a physical move, 30% chance to burn the attacker.',
  triggers=[T('onDamaged', [status('burn')], when=PHYS, chance=0.3)])
A('poisonPoint', 'Al recibir un golpe físico, 30% de envenenar al atacante.', 'When hit by a physical move, 30% chance to poison the attacker.',
  triggers=[T('onDamaged', [status('poison')], when=PHYS, chance=0.3)])
A('effectSpore', 'Al recibir un golpe físico, 30% de envenenar o paralizar al atacante.',
  'When hit by a physical move, 30% chance to poison or paralyze the attacker.',
  triggers=[T('onDamaged', [{'type': 'randomStatus', 'statuses': ['poison', 'paralysis']}], when=PHYS, chance=0.3)])
A('cuteCharm', 'Al recibir un golpe físico, 30% de que el atacante quede embelesado y pierda su próxima acción.',
  'When hit by a physical move, 30% chance the attacker is infatuated and loses its next action.',
  triggers=[T('onDamaged', [status('flinch')], when=PHYS, chance=0.3)])
for id in ('roughSkin', 'ironBarbs'):
    A(id, 'Quien lo golpea con una técnica física pierde un 12% de sus PS máximos.',
      'Attackers that hit it with a physical move lose 12% of their max HP.', triggers=[T('onDamaged', [hurt(0.12)], when=PHYS)])
A('aftermath', 'Si lo debilitan, el atacante pierde un 25% de sus PS máximos.', 'If it is knocked out, the attacker loses 25% of its max HP.',
  triggers=[T('onFainted', [hurt(0.25)])])
A('liquidOoze', 'Si lo debilitan, el atacante queda envenenado.', 'If it is knocked out, the attacker is poisoned.',
  triggers=[T('onFainted', [status('poison', 'attacker')])])
A('mummy', 'Quien lo golpea con una técnica física pierde su habilidad y pasa a tener Momia este combate.',
  'Attackers that hit it with a physical move lose their ability and get Mummy for this battle.',
  triggers=[T('onDamaged', [{'type': 'spreadAbility', 'abilityId': 'mummy'}], when=PHYS)])
A('cursedBody', 'Al recibir daño, 30% de bloquear 2 turnos la técnica que usó el atacante.',
  'When damaged, 30% chance to disable the attacker\'s move for 2 turns.',
  triggers=[T('onDamaged', [{'type': 'disableMove', 'turns': 2}], chance=0.3)])
A('pressure', 'Intimida con su presencia: quien lo daña ve alargados 1 turno sus cooldowns en curso.',
  'Its presence weighs on foes: whoever damages it has its running cooldowns extended by 1 turn.',
  triggers=[T('onDamaged', [{'type': 'extendCooldown', 'amount': 1}])])
A('pickpocket', 'Al recibir un golpe físico roba una carta de energía (los rivales ganan un escudo del 8%).',
  'When hit by a physical move it steals an energy card (foes gain an 8% shield instead).',
  triggers=[T('onDamaged', [energy(1)], when=PHYS, enemy=[shield(0.08)])])
A('weakArmor', 'Al recibir un golpe físico baja un 10% su defensa, pero reduce 1 sus cooldowns.',
  'When hit by a physical move its Defense drops 10%, but its cooldowns drop by 1.',
  triggers=[T('onDamaged', [stat('def', 0.9), cd(1)], when=PHYS)])
A('justified', 'Si lo golpea una técnica Siniestra, su ataque sube un 25%. Hace +15% de daño a los tipo Siniestro.',
  'When hit by a Dark move, its Attack rises 25%. Deals 15% more damage to Dark types.',
  triggers=[T('onDamaged', [stat('atk', 1.25)], when={'moveType': 'dark'})], modifiers=[dealt(1.15, targetType='dark')])
A('rattled', 'Si lo golpea una técnica de Bicho, Fantasma o Siniestro, reduce 1 sus cooldowns.',
  'When hit by a Bug, Ghost or Dark move, its cooldowns drop by 1.', triggers=[T('onDamaged', [cd(1)], when={'moveType': ['bug', 'ghost', 'dark']})])
A('angerPoint', 'Si recibe un golpe crítico, sus ataques hacen +50% el resto del combate.',
  'When struck by a critical hit, its attacks deal 50% more for the rest of the battle.',
  triggers=[T('onDamaged', [flag('enraged')], when={'crit': True})], modifiers=[dealt(1.5, flag='enraged')])
A('steadfast', 'Inmune al retroceso. La primera vez que recibe daño en cada combate reduce 1 sus cooldowns.',
  'Cannot flinch. The first time it takes damage each battle, its cooldowns drop by 1.',
  statusGuard=[guard(['flinch'])], triggers=[T('onDamaged', [cd(1)], once=True)])
A('colorChange', 'Se adapta: recibe la mitad de daño del mismo tipo que lo golpeó la última vez.',
  'Adapts: takes half damage from the same type that hit it last.', modifiers=[taken(0.5, lastHitType=True)])

# ---------- Al atacar ----------
A('stench', 'Sus ataques tienen un 15% de provocar retroceso.', 'Its attacks have a 15% chance to make the target flinch.',
  triggers=[T('onHit', [status('flinch')], chance=0.15)])
A('poisonTouch', 'Sus golpes físicos tienen un 30% de envenenar.', 'Its physical hits have a 30% chance to poison.',
  triggers=[T('onHit', [status('poison')], when=PHYS, chance=0.3)])
A('moxie', 'Cada vez que debilita a un rival, su ataque sube un 20%.', 'Each time it knocks out a foe, its Attack rises 20%.',
  triggers=[T('onKO', [stat('atk', 1.2)])])
A('sereneGrace', 'Duplica la probabilidad de los efectos secundarios de sus técnicas.', 'Doubles the chance of its moves\' secondary effects.',
  flags={'effectChanceMult': 2})
A('sheerForce', 'Sus técnicas con efecto secundario hacen +30%, pero pierden ese efecto.',
  'Its moves with a secondary effect deal 30% more, but lose that effect.', modifiers=[dealt(1.3, hasEffects=True)], flags={'sheerForce': True})

# ---------- Potencia ofensiva ----------
for id in ('hugePower', 'purePower'):
    A(id, 'Sus técnicas físicas hacen +40% de daño.', 'Its physical moves deal 40% more damage.', modifiers=[dealt(1.4, category='physical')])
A('hustle', 'Sus técnicas físicas hacen +30%, pero sus críticos son más difíciles (una moneda más).',
  'Its physical moves deal 30% more, but crits are harder (one extra coin).', modifiers=[dealt(1.3, category='physical'), crit(1)])
A('guts', 'Con un estado alterado sus técnicas físicas hacen +50% y la quemadura no le baja el daño.',
  'With a status condition its physical moves deal 50% more, and burns do not weaken it.',
  modifiers=[dealt(1.5, category='physical', hasStatus=True)], flags={'ignoreBurn': True})
A('toxicBoost', 'Envenenado, sus técnicas físicas hacen +50%.', 'While poisoned, its physical moves deal 50% more.',
  modifiers=[dealt(1.5, category='physical', status='poison')])
A('flareBoost', 'Quemado, sus técnicas especiales hacen +50%.', 'While burned, its special moves deal 50% more.',
  modifiers=[dealt(1.5, category='special', status='burn')])
A('technician', 'Sus técnicas de poder 6 o menos hacen +50%.', 'Its moves with 6 power or less deal 50% more.', modifiers=[dealt(1.5, maxPower=6)])
A('skillLink', 'Sus técnicas sin costo ganan +3 de poder (golpea una y otra vez).', 'Its free moves gain +3 power (it strikes again and again).',
  static=[{'kind': 'power', 'amount': 3, 'maxCost': 0}])
A('ironFist', 'Sus técnicas de puño hacen +30% y las de Lucha +10%.', 'Its punching moves deal 30% more and its Fighting moves 10% more.',
  modifiers=[dealt(1.3, moveTag='punch'), dealt(1.1, moveType='fighting')])
A('reckless', 'Sus técnicas físicas de costo 2 o más hacen +25%.', 'Its physical moves costing 2 or more deal 25% more.',
  modifiers=[dealt(1.25, category='physical', minCost=2)])
A('rockHead', 'No sufre daño de retroceso (Vidasfera, Piel Tosca, Casco Dentado...) y sus técnicas físicas de costo 2+ hacen +10%.',
  'Takes no recoil damage (Life Orb, Rough Skin, Rocky Helmet…) and its physical moves costing 2+ deal 10% more.',
  modifiers=[dealt(1.1, category='physical', minCost=2)], flags={'recoilImmune': True})
A('adaptability', 'Sus técnicas de su propio tipo hacen +33% extra (bonificación de tipo ×2).',
  'Its same-type moves deal an extra 33% (×2 type bonus).', modifiers=[dealt(1.33, stab=True)])
A('multitype', 'Todas sus técnicas reciben la bonificación de tipo propio.', 'All of its moves get the same-type bonus.',
  modifiers=[dealt(1.5, stab=False)])
A('tintedLens', 'Sus técnicas poco eficaces hacen +60%.', 'Its not-very-effective moves deal 60% more.', modifiers=[dealt(1.6, notVeryEffective=True)])
A('sniper', 'Sus golpes críticos hacen +50% extra.', 'Its critical hits deal an extra 50%.', modifiers=[dealt(1.5, crit=True)])
A('superLuck', 'Sus críticos son más probables (una moneda menos).', 'Its critical hits are more likely (one fewer coin).', modifiers=[crit(-1)])
A('compoundEyes', 'Precisión afinada: críticos más probables (una moneda menos).', 'Sharp precision: critical hits are more likely (one fewer coin).',
  modifiers=[crit(-1)])
A('analytic', 'Hace +25% de daño a los rivales que ya están heridos.', 'Deals 25% more damage to foes that are already hurt.',
  modifiers=[dealt(1.25, targetDamaged=True)])
A('rivalry', 'Hace +25% de daño a rivales que comparten un tipo con él y −10% al resto.',
  'Deals 25% more to foes that share a type with it and 10% less to the rest.',
  modifiers=[dealt(1.25, targetSharesType=True), dealt(0.9, targetSharesType=False)])
A('magnetPull', 'Hace +50% de daño a los tipo Acero.', 'Deals 50% more damage to Steel types.', modifiers=[dealt(1.5, targetType='steel')])
A('scrappy', 'Sus técnicas Normales y de Lucha alcanzan a los Fantasma; las Normales hacen +10%.',
  'Its Normal and Fighting moves hit Ghost types; Normal moves deal 10% more.', modifiers=[dealt(1.1, moveType='normal')], flags={'scrappy': True})
A('normalize', 'Todas sus técnicas son neutras contra cualquier tipo (sin debilidades ni inmunidades) y hacen +15%.',
  'All its moves are neutral against every type (no weaknesses or immunities) and deal 15% more.',
  modifiers=[dealt(1.15)], flags={'normalize': True})
A('slowStart', 'Tarda en arrancar: sus ataques hacen la mitad de daño en los 2 primeros turnos.',
  'Slow to get going: its attacks deal half damage during the first 2 turns.', modifiers=[dealt(0.5, turnBelow=3)])
A('defeatist', 'Con menos de la mitad de PS, sus ataques hacen la mitad de daño.', 'Below half HP, its attacks deal half damage.',
  modifiers=[dealt(0.5, hpBelow=0.5)])
A('zenMode', 'Con menos de la mitad de PS entra en Modo Daruma: técnicas especiales +40% y recibe un 20% menos de daño.',
  'Below half HP it enters Zen Mode: special moves +40% and it takes 20% less damage.',
  modifiers=[dealt(1.4, category='special', hpBelow=0.5), taken(0.8, hpBelow=0.5)])
A('plus', 'Técnicas especiales +10% (+30% si un aliado tiene Más o Menos).', 'Special moves +10% (+30% if an ally has Plus or Minus).',
  modifiers=[dealt(1.1, category='special'), dealt(1.18, category='special', flag='partner')],
  triggers=[T('combatStart', [{'type': 'flagIfAlly', 'flag': 'partner', 'abilities': ['plus', 'minus']}])])
A('minus', 'Técnicas especiales +10% (+30% si un aliado tiene Más o Menos).', 'Special moves +10% (+30% if an ally has Plus or Minus).',
  modifiers=[dealt(1.1, category='special'), dealt(1.18, category='special', flag='partner')],
  triggers=[T('combatStart', [{'type': 'flagIfAlly', 'flag': 'partner', 'abilities': ['plus', 'minus']}])])
A('klutz', 'No puede usar objetos equipables, pero sus ataques hacen +20%.', 'It cannot use held items, but its attacks deal 20% more.',
  modifiers=[dealt(1.2)], flags={'klutz': True})
A('stall', 'Lento pero firme: recibe un 20% menos de daño y hace un 10% menos.', 'Slow but steady: takes 20% less damage and deals 10% less.',
  modifiers=[taken(0.8), dealt(0.9)])
A('unburden', 'Si no lleva objeto equipado, reduce 1 sus cooldowns al inicio de cada turno.',
  'If it holds no item, its cooldowns drop by 1 at the start of each turn.', triggers=[T('turnStart', [cd(1)], when={'noHeldItem': True})])
A('bigPecks', 'No le pueden bajar la defensa y sus técnicas Voladoras hacen +10%.', 'Its Defense cannot be lowered and its Flying moves deal 10% more.',
  modifiers=[dealt(1.1, moveType='flying')], flags={'statDropImmune': ['def']})
A('hyperCutter', 'No le pueden bajar el ataque y sus técnicas físicas ganan +1 de poder.', 'Its Attack cannot be lowered and its physical moves gain +1 power.',
  static=[{'kind': 'power', 'amount': 1, 'category': 'physical'}], flags={'statDropImmune': ['atk']})

# ---------- Defensivas ----------
for id in ('battleArmor', 'shellArmor'):
    A(id, 'No recibe golpes críticos y reduce 1 el daño de cada golpe.', 'Cannot be struck by critical hits and reduces each hit by 1.',
      modifiers=[flat(1)], flags={'critImmune': True})
A('sturdy', 'Si un golpe lo debilitaría con los PS al máximo, queda con 1 PS (una vez por combate).',
  'If a hit would knock it out from full HP, it survives with 1 HP (once per battle).', triggers=[T('combatStart', [{'type': 'focusSash', 'target': 'self', 'label': 'sturdy'}])])
for id in ('filter', 'solidRock'):
    A(id, 'Recibe un 25% menos de daño de los ataques súper eficaces.', 'Takes 25% less damage from super-effective attacks.',
      modifiers=[taken(0.75, superEffective=True)])
A('multiscale', 'Con los PS al máximo recibe la mitad de daño.', 'Takes half damage while at full HP.', modifiers=[taken(0.5, fullHp=True)])
A('marvelScale', 'Con un estado alterado recibe un 33% menos de daño físico.', 'With a status condition it takes 33% less physical damage.',
  modifiers=[taken(0.67, category='physical', hasStatus=True)])
A('heavyMetal', 'Recibe un 15% menos de daño físico.', 'Takes 15% less physical damage.', modifiers=[taken(0.85, category='physical')])
A('lightMetal', 'Ligero: en los turnos pares reduce 1 sus cooldowns.', 'Light: on even turns its cooldowns drop by 1.',
  triggers=[T('turnStart', [cd(1)], when={'evenTurn': True})])
A('stickyHold', 'Su cuerpo pegajoso amortigua: recibe un 15% menos de daño físico.', 'Its sticky body cushions blows: takes 15% less physical damage.',
  modifiers=[taken(0.85, category='physical')])
A('soundproof', 'Inmune al retroceso y recibe un 15% menos de daño especial.', 'Cannot flinch and takes 15% less special damage.',
  statusGuard=[guard(['flinch'])], modifiers=[taken(0.85, category='special')])
A('telepathy', 'Anticipa los ataques en grupo: recibe un 30% menos de daño de técnicas de área.',
  'Reads group attacks: takes 30% less damage from spread moves.', modifiers=[taken(0.7, spread=True)])
A('illusion', 'Engaña al rival: el primer golpe que recibe en cada combate hace la mitad de daño.',
  'Fools the foe: the first hit it takes each battle deals half damage.', modifiers=[taken(0.5, firstHitTaken=True)])
A('runAway', 'Escurridizo: con menos de la mitad de PS esquiva el 15% de los golpes.', 'Slippery: below half HP it dodges 15% of attacks.',
  modifiers=[dodge(0.15, hpBelow=0.5)])
A('tangledFeet', 'Con menos de la mitad de PS o con un estado alterado esquiva el 20% de los golpes.',
  'Below half HP or with a status condition, it dodges 20% of attacks.', modifiers=[dodge(0.2, hpBelow=0.5), dodge(0.2, hasStatus=True)])
A('quickFeet', 'Con un estado alterado reduce 1 sus cooldowns cada turno y recibe un 15% menos de daño.',
  'With a status condition its cooldowns drop by 1 each turn and it takes 15% less damage.',
  modifiers=[taken(0.85, hasStatus=True)], triggers=[T('turnStart', [cd(1)], when={'hasStatus': True})])
A('noGuard', 'Todo golpe entra: nadie esquiva sus ataques ni los que recibe, y sus críticos son más probables (una moneda menos).',
  'Every blow lands: no one dodges its attacks or the ones aimed at it, and its crits are more likely (one fewer coin).',
  modifiers=[crit(-1)], flags={'noGuard': True})
A('keenEye', 'Sus ataques ignoran la mitad del escudo del rival.', 'Its attacks ignore half of the target\'s shield.', flags={'shieldPierce': 0.5})
A('infiltrator', 'Sus ataques ignoran por completo el escudo del rival.', 'Its attacks completely ignore the target\'s shield.', flags={'shieldPierce': 1})
for id in ('moldBreaker', 'turboblaze', 'teravolt'):
    extra = {'turboblaze': dealt(1.1, moveType='fire'), 'teravolt': dealt(1.1, moveType='electric')}.get(id)
    es = 'Sus ataques ignoran las habilidades defensivas del rival (inmunidades, reducciones, esquivas).'
    en_d = 'Its attacks ignore the target\'s defensive abilities (immunities, reductions, dodges).'
    if id == 'turboblaze': es += ' Fuego +10%.'; en_d += ' Fire +10%.'
    if id == 'teravolt': es += ' Eléctrico +10%.'; en_d += ' Electric +10%.'
    A(id, es, en_d, flags={'moldBreaker': True}, **({'modifiers': [extra]} if extra else {}))
A('unaware', 'Ignora las subidas y bajadas de estadísticas de sus rivales.', 'Ignores its foes\' stat changes.', flags={'unaware': True})
A('magicGuard', 'Solo recibe daño de ataques directos: inmune a estados, clima y retroceso como fuente de daño.',
  'Only takes damage from direct attacks: status, weather and recoil cannot hurt it.', flags={'indirectImmune': True})
A('magicBounce', 'Devuelve al rival los estados alterados que intente provocarle.', 'Bounces status conditions back at the foe that tries to inflict them.',
  flags={'magicBounce': True})
A('friendGuard', 'Al empezar el combate, el resto de su equipo pasa a recibir un 15% menos de daño.',
  'When battle starts, the rest of its team takes 15% less damage.', triggers=[T('combatStart', [{'type': 'teamDamageTaken', 'mult': 0.85}])])

# ---------- Estados ----------
A('immunity', 'Inmune al veneno y recibe un 15% menos de daño de Veneno.', 'Immune to poison and takes 15% less Poison damage.',
  statusGuard=[guard(['poison'])], modifiers=[taken(0.85, moveType='poison')])
A('limber', 'Inmune a la parálisis y recibe un 10% menos de daño físico.', 'Immune to paralysis and takes 10% less physical damage.',
  statusGuard=[guard(['paralysis'])], modifiers=[taken(0.9, category='physical')])
for id in ('insomnia', 'vitalSpirit'):
    A(id, 'Nunca pierde su acción: inmune a la parálisis y al retroceso.', 'Never loses its action: immune to paralysis and flinching.',
      statusGuard=[guard(['paralysis', 'flinch'])])
A('innerFocus', 'Inmune al retroceso y no le pueden bajar el ataque.', 'Cannot flinch and its Attack cannot be lowered.',
  statusGuard=[guard(['flinch'])], flags={'statDropImmune': ['atk']})
A('oblivious', 'Despistado: no le afectan el retroceso ni las bajadas de ataque.', 'Oblivious: ignores flinching and Attack drops.',
  statusGuard=[guard(['flinch'])], flags={'statDropImmune': ['atk']})
A('ownTempo', 'Va a su ritmo: inmune al retroceso y nadie puede alargar ni bloquear sus cooldowns.',
  'Goes at its own pace: cannot flinch and no one can extend or lock its cooldowns.', statusGuard=[guard(['flinch'])], flags={'cooldownLock': True})
A('suctionCups', 'Bien agarrado: no le bajan las estadísticas ni le alargan o bloquean los cooldowns.',
  'Firmly anchored: its stats cannot be lowered and its cooldowns cannot be extended or locked.', flags={'statDropImmune': True, 'cooldownLock': True})
A('shieldDust', 'Inmune a los estados alterados y al retroceso.', 'Immune to status conditions and flinching.', statusGuard=[guard(ALL)])
A('wonderSkin', 'Tiene un 50% de resistir cualquier estado alterado.', 'Has a 50% chance to resist any status condition.', statusGuard=[guard(ALL, chance=0.5)])
for id in ('clearBody', 'whiteSmoke'):
    A(id, 'Los rivales no pueden bajarle las estadísticas.', 'Foes cannot lower its stats.', flags={'statDropImmune': True})
A('naturalCure', 'Al inicio de cada turno se cura su estado alterado.', 'Cures its status condition at the start of each turn.',
  triggers=[T('turnStart', [cure()], when={'hasStatus': True})])
A('shedSkin', 'Al inicio de cada turno tiene un 33% de curarse su estado alterado.', 'At the start of each turn it has a 33% chance to cure its status.',
  triggers=[T('turnStart', [cure()], when={'hasStatus': True}, chance=0.33)])
A('earlyBird', 'Al inicio de cada turno tiene un 50% de curarse su estado alterado.', 'At the start of each turn it has a 50% chance to cure its status.',
  triggers=[T('turnStart', [cure()], when={'hasStatus': True}, chance=0.5)])
A('healer', 'Al inicio de cada turno tiene un 30% de curar el estado de todo su equipo.',
  'At the start of each turn it has a 30% chance to cure its whole team\'s status.', triggers=[T('turnStart', [cure('allAllies')], chance=0.3)])
A('synchronize', 'Si un rival le provoca un estado, el rival lo sufre también. Al empezar el combate roba 1 carta (los rivales ganan escudo del 8%).',
  'If a foe inflicts a status on it, the foe gets it too. Draws 1 card when battle starts (foes gain an 8% shield).',
  flags={'synchronize': True}, triggers=[T('combatStart', [draw(1)], enemy=[shield(0.08)])])
A('poisonHeal', 'El veneno lo cura un 8% por turno en vez de dañarlo.', 'Poison heals it by 8% per turn instead of hurting it.', flags={'poisonHeal': True})
A('badDreams', 'Al inicio de cada turno, los rivales con estado alterado pierden un 8% de sus PS.',
  'At the start of each turn, foes with a status condition lose 8% of their HP.',
  triggers=[T('turnStart', [{'type': 'damageStatused', 'fraction': 0.08, 'target': 'allEnemies'}])])

# ---------- Estadísticas ----------
A('intimidate', 'Al empezar el combate baja un 15% el ataque de todos los rivales.', 'Lowers all foes\' Attack by 15% when battle starts.',
  triggers=[T('combatStart', [stat('atk', 0.85, 'allEnemies')])])
A('download', 'Al empezar el combate sube un 25% el ataque que mejor entra contra las defensas rivales.',
  'When battle starts it raises by 25% whichever attack works best against the foes\' defenses.', triggers=[T('combatStart', [{'type': 'download', 'mult': 1.25}])])
A('simple', 'Los cambios de estadísticas le afectan el doble (para bien y para mal). Al empezar el combate su ataque sube un 10%.',
  'Stat changes affect it twice as much (good and bad). Its Attack rises 10% when battle starts.', flags={'simple': True},
  triggers=[T('combatStart', [stat('atk', 1.1)])])
A('contrary', 'Los cambios de estadísticas le afectan al revés: lo que debería bajarlas, las sube.',
  'Stat changes affect it in reverse: what should lower them raises them instead.', flags={'contrary': True})
A('defiant', 'Cuando un rival le baja una estadística, su ataque sube un 25%.', 'When a foe lowers one of its stats, its Attack rises 25%.',
  flags={'defiant': True})
A('moody', 'Al inicio de cada turno una estadística sube un 30% y otra baja un 10%.', 'At the start of each turn one stat rises 30% and another drops 10%.',
  triggers=[T('turnStart', [{'type': 'moody'}])])
A('speedBoost', 'Al inicio de cada turno reduce 1 el cooldown de sus técnicas.', 'At the start of each turn its move cooldowns drop by 1.',
  triggers=[T('turnStart', [cd(1)])])
A('trace', 'Al empezar el combate copia la habilidad de un rival al azar.', 'When battle starts it copies a random foe\'s ability.',
  triggers=[T('combatStart', [{'type': 'traceAbility'}])])
A('imposter', 'Al empezar el combate se transforma: copia la habilidad y las estadísticas de un rival al azar.',
  'When battle starts it transforms: it copies a random foe\'s ability and stats.', triggers=[T('combatStart', [{'type': 'transform'}])])
A('truant', 'Holgazán: pierde su acción en los turnos pares.', 'Lazy: it loses its action on even turns.',
  triggers=[T('turnStart', [{'type': 'loseAction'}], when={'evenTurn': True})])

# ---------- Control del rival ----------
A('shadowTag', 'Al empezar el combate atrapa a los rivales: sus técnicas de costo 2 o más quedan bloqueadas 2 turnos.',
  'Traps foes when battle starts: their moves costing 2 or more are locked for 2 turns.', triggers=[T('combatStart', [lock(2, 2)])])
A('arenaTrap', 'Al empezar el combate atrapa a los rivales: sus técnicas de costo 2 o más quedan bloqueadas 1 turno.',
  'Traps foes when battle starts: their moves costing 2 or more are locked for 1 turn.', triggers=[T('combatStart', [lock(1, 2)])])
A('unnerve', 'Al empezar el combate pone nerviosos a los rivales: pierden su Baya Zidra y su Banda Focus preparadas.',
  'Unnerves foes when battle starts: they lose their readied Sitrus Berry and Focus Sash.', triggers=[T('combatStart', [{'type': 'unnerve', 'target': 'allEnemies'}])])
A('prankster', 'Sus técnicas de estado cuestan 1 menos. Los rivales con Bromista reducen 1 sus cooldowns en los turnos pares.',
  'Its status moves cost 1 less. Foes with Prankster lower their cooldowns by 1 on even turns.',
  static=[{'kind': 'cost', 'amount': -1, 'category': 'status', 'minCost': 1}], triggers=[T('turnStart', [cd(1)], when={'evenTurn': True, 'side': 'enemy'})])

# ---------- Cartas, suerte y recursos ----------
A('illuminate', 'Ilumina el campo: empieza el combate con una moneda de la suerte (los rivales, con escudo del 10%).',
  'Lights up the field: starts battle with a lucky coin (foes start with a 10% shield).', triggers=[T('combatStart', [coin(1)], enemy=[shield(0.1)])])
A('frisk', 'Cachea al rival: roba 1 carta al empezar el combate (los rivales ganan escudo del 8%).',
  'Frisks the foe: draws 1 card when battle starts (foes gain an 8% shield).', triggers=[T('combatStart', [draw(1)], enemy=[shield(0.08)])])
A('forewarn', 'Presiente la amenaza: al empezar el combate roba 1 carta y gana una moneda de la suerte (los rivales, escudo del 10%).',
  'Senses the threat: draws 1 card and gains a lucky coin when battle starts (foes gain a 10% shield).',
  triggers=[T('combatStart', [draw(1), coin(1)], enemy=[shield(0.1)])])
A('anticipation', 'Presiente el peligro: empieza cada combate con un escudo del 12% de sus PS.', 'Senses danger: starts every battle with a shield of 12% of its HP.',
  triggers=[T('combatStart', [shield(0.12)])])
A('pickup', 'Recoge cosas por el camino: el equipo gana un 10% más de oro.', 'Picks things up along the way: the team earns 10% more gold.', modifiers=[gold(1.1)])
A('honeyGather', 'Junta miel: el equipo gana un 10% más de oro y cura un 3% de PS al empezar cada combate.',
  'Gathers honey: the team earns 10% more gold, and it heals 3% HP when each battle starts.', modifiers=[gold(1.1)], triggers=[T('combatStart', [heal(0.03)])])
A('gluttony', 'Si empieza un turno con menos de la mitad de PS, se cura un 15% (una vez por combate).',
  'If it starts a turn below half HP, it heals 15% (once per battle).', triggers=[T('turnStart', [heal(0.15)], when={'hpBelow': 0.5}, once=True)])
A('regenerator', 'Al inicio de cada turno recupera un 4% de PS y, al ganar un combate, un 15% más.',
  'Restores 4% HP at the start of each turn, and 15% more after winning a battle.',
  triggers=[T('turnStart', [heal(0.04)]), T('onVictory', [heal(0.15)])])
A('victoryStar', 'Estrella de la victoria: críticos más probables (una moneda menos) y el equipo empieza con una moneda de la suerte.',
  'Victory star: crits are more likely (one fewer coin) and the team starts with a lucky coin.', modifiers=[crit(-1)], triggers=[T('combatStart', [coin(1)])])

assert set(catalog) == set(names), sorted(set(names) - set(catalog))

# ---------- salida ----------
json.dump(catalog, open('data/abilities.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
open('data/abilities.json', 'a').write('\n')
json.dump(dict(sorted(en.items())), open('i18n/en.abilities.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
open('i18n/en.abilities.json', 'a').write('\n')

species = json.load(open('data/species.json', encoding='utf-8'), object_pairs_hook=collections.OrderedDict)
for sid, entry in species.items():
    entry.pop('passive', None)
    entry.pop('ability', None)
    entry.pop('altAbility', None)
    pair = speciesAbilities[sid]
    entry['ability'] = pair[0]
    if len(pair) > 1: entry['altAbility'] = pair[1]
json.dump(species, open('data/species.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
open('data/species.json', 'a').write('\n')
print(len(catalog), 'habilidades;', len(species), 'especies')
