import assert from 'node:assert/strict';
import { ACTIVITIES, SCHEMAS } from '../functions/_lib/catalog.js';
import { findRoutes, intelligences, redirections, findPath, fieldOf, insight, matchActivity, keywordSchemas } from '../functions/_lib/engine.js';

const d = (activite, intensite = 5, schemas = []) => ({ id: activite, activite, label: ACTIVITIES[activite].nom, intensite, schemas });
console.log(Object.keys(ACTIVITIES).length, 'activités,', Object.keys(SCHEMAS).length, 'schémas');

// L'exemple du texte : une personne passionnée de football, que les échecs ennuient.
const foot = [d('football')];
const p = findPath(foot, 'echecs');
console.log('football -> échecs :', p.etapes.map(e => e.nom).join(' -> '), '| atteint', p.atteint, p.partDepart, '->', p.partArrivee);
assert.equal(p.atteint, true);
assert.ok(p.etapes.length >= 3, 'le chemin doit passer par plusieurs étapes');
assert.equal(p.etapes.at(-1).id, 'echecs');

for (const [from, to] of [['romans', 'programmation'], ['jv_competitif', 'course'], ['cuisine', 'maths'], ['musculation', 'meditation'], ['series', 'escalade'], ['ecouter_musique', 'benevolat']]) {
  const r = findPath([d(from)], to);
  console.log(from, '->', to, ':', r.etapes.map(e => e.nom).join(' -> '), '| atteint', r.atteint, r.partDepart, '->', r.partArrivee);
}
const f = fieldOf(foot);
console.log('champ (football) :', f.champ.slice(0, 8).map(x => x.nom + ' ' + x.part).join(', '));
console.log('à un pas :', f.unPas.slice(0, 8).map(x => x.nom).join(', '));
const multi = [d('football'), d('jv_strategie', 4), d('cuisine', 3), d('romans', 4)];
const ins = insight(multi);
console.log('dominants :', ins.dominants.map(x => x.id + ' ' + x.force).join(', '), '| isolés', ins.isoles);
assert.equal(matchActivity('le foot'), 'football');
assert.equal(matchActivity('Échecs'), 'echecs');
assert.equal(matchActivity('guitare'), 'instrument');
assert.equal(matchActivity('zzzz'), null);
console.log(keywordSchemas("j'aime gagner et progresser avec mes amis"));
// Aversion : un chemin n'impose jamais une étape dominée par un schéma rejeté.
const av = findPath(foot, 'echecs', {}, ['tactique']);
assert.ok(av.limites.includes('tactique'));
// Plusieurs itinéraires nettement différents mènent au même désir.
const gps = findRoutes(foot, 'echecs');
assert.ok(gps.routes.length >= 2);
assert.ok(gps.routes.every(r => r.etapes.at(-1).id === 'echecs'));
assert.ok(gps.routes[0].etapes.some(e => e.appuis.some(a => a.etape)), 'une étape doit s\'appuyer sur un schéma découvert à une étape précédente');
// L'exemple donné : forte en philosophie, faible en émotionnel et en psychologique.
const I = intelligences([d('philosophie')], {}, [], { philosophique: 5, emotionnelle: 1, psychologique: 1 });
assert.deepEqual(I.gains.slice(0, 2).map(g => g.id).sort(), ['emotionnelle', 'psychologique']);
assert.ok(I.gains[0].nourrit.some(n => n.id === 'philosophique') && I.gains[0].pistes.length);
assert.ok(redirections([d('football'), { ...d('jv_competitif'), estomper: true }]).jv_competitif.length);
console.log('OK');
