import assert from 'node:assert/strict';
import { ACTIVITIES, SCHEMAS } from '../functions/_lib/catalog.js';
import { findPath, fieldOf, insight, matchActivity, keywordSchemas } from '../functions/_lib/engine.js';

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
console.log('OK');
