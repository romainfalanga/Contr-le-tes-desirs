// Moteur algorithmique. Il traduit la théorie en calculs :
//  - on aime une activité pour les schémas qu'on y trouve ;
//  - deux désirs sont reliés lorsqu'ils partagent des schémas ou un univers ;
//  - le champ des possibles contient ce à quoi les désirs actuels relient déjà la personne ;
//  - un chemin de désir est une suite d'étapes dont chacune a des schémas en commun avec ce que
//    la personne aime déjà, et lui en fait découvrir de nouveaux, jusqu'au désir visé.
// Aucune IA n'intervient ici.

import { SCHEMAS, THEMES, ACTIVITIES } from './catalog.js';

export const P = {
  THEME_W: 2.5,      // poids d'un univers partagé
  ACCROCHE: 3,       // somme minimale de schémas déjà aimés pour qu'une étape soit abordable
  CHAMP: 0.45,       // part de l'activité déjà aimée pour qu'elle soit dans le champ des possibles
  PROCHE: 0.6,       // au-delà, l'activité est toute proche
  ETAPE: 0.2,        // part minimale déjà aimée pour qu'une étape soit crédible
  ACQUIS: 0.75,      // force avec laquelle une étape fait aimer ses nouveaux schémas
  NON_CONFIRME: 0.3, // schéma de l'activité que la personne n'a pas retenu dans ses raisons
  SANS_RAISON: 0.6,  // schéma de l'activité quand la personne n'a donné aucune raison
  PROGRES: 0.05,     // une étape doit rapprocher nettement du désir visé
  PROGRES_MIN: 0.03, // à défaut, on accepte des étapes qui en rapprochent moins
  MAX_ETAPES: 6,
  FAISCEAU: 60,
};

export function norm(s) {
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/œ/g, 'oe').replace(/[^a-z0-9]+/g, ' ').trim();
}

function lev(a, b) {
  if (Math.abs(a.length - b.length) > 2) return 3;
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  }
  return d[a.length][b.length];
}

let INDEX = null;
function index() {
  if (INDEX) return INDEX;
  INDEX = [];
  for (const a of Object.values(ACTIVITIES)) {
    for (const n of [a.nom, ...a.alias]) INDEX.push({ key: norm(n), id: a.id });
  }
  return INDEX;
}

// Retrouve une activité du catalogue à partir de ce que la personne a écrit.
export function matchActivity(label) {
  const q = norm(label);
  if (!q) return null;
  const idx = index();
  let hit = idx.find(e => e.key === q);
  if (hit) return hit.id;
  const sansArticle = q.replace(/^(le|la|les|l|du|de la|des|un|une|faire du|faire de la|jouer au|jouer a la|jouer aux|jouer du|jouer de la) /, '');
  hit = idx.find(e => e.key === sansArticle);
  if (hit) return hit.id;
  if (q.length >= 5) {
    hit = idx.find(e => e.key.length >= 5 && lev(e.key, sansArticle) <= 1);
    if (hit) return hit.id;
  }
  return null;
}

// Repère, dans un texte libre, les schémas dont la personne parle (sans IA).
export function keywordSchemas(text) {
  const t = ' ' + norm(text) + ' ';
  const found = [];
  for (const s of Object.values(SCHEMAS)) {
    if (s.mots.some(m => { const k = norm(m); return k && t.includes(' ' + k); })) found.push(s.id);
  }
  return found;
}

export function activityOf(desire, customs = {}) {
  return ACTIVITIES[desire.activite] || customs[desire.activite] || null;
}

// Profil : la force avec laquelle la personne aime chaque schéma et chaque univers (0 à 1).
export function buildProfile(desires, customs = {}, aversions = []) {
  const L = {}, T = {}, src = {};
  const add = (map, key, c, label) => {
    if (c <= 0) return;
    map[key] = 1 - (1 - (map[key] || 0)) * (1 - Math.min(1, c));
    if (map === L) (src[key] = src[key] || []).push({ label, c });
  };
  for (const d of desires) {
    if (d.estomper) continue;
    const a = activityOf(d, customs);
    if (!a) continue;
    const i = Math.max(1, Math.min(5, d.intensite || 3)) / 5;
    const conf = new Set(d.schemas || []);
    for (const [s, w] of Object.entries(a.w)) {
      const f = conf.size === 0 ? P.SANS_RAISON : (conf.has(s) ? 1 : P.NON_CONFIRME);
      add(L, s, i * (w / 3) * f, d.label);
    }
    for (const s of conf) if (!a.w[s] && SCHEMAS[s]) add(L, s, i * (2 / 3), d.label);
    for (const t of a.themes || []) add(T, t, i, d.label);
  }
  for (const s of aversions) delete L[s];
  return { L, T, src };
}

// Accroche : somme de ce que la personne aime déjà dans l'activité. Part : proportion de l'activité.
export function mesure(a, prof) {
  let S = 0, W = 0;
  const par = [];
  for (const [s, w] of Object.entries(a.w)) {
    W += w;
    const v = w * (prof.L[s] || 0);
    if (v > 0) { S += v; par.push({ s, v }); }
  }
  let St = 0;
  const themes = [];
  for (const t of a.themes || []) if (prof.T[t]) { St += P.THEME_W * prof.T[t]; themes.push(t); }
  par.sort((x, y) => y.v - x.v);
  return { accroche: S + St, part: W ? Math.min(1, (S + St * 0.6) / W) : 0, par, themes };
}

function adopt(prof, a) {
  const L = { ...prof.L }, T = { ...prof.T };
  for (const [s, w] of Object.entries(a.w)) L[s] = Math.max(L[s] || 0, P.ACQUIS * w / 3);
  for (const t of a.themes || []) T[t] = Math.max(T[t] || 0, P.ACQUIS);
  return { L, T };
}

function bloque(a, aversions) {
  return aversions.filter(s => (a.w[s] || 0) >= 2);
}

// Désirs actuels qui portent le mieux un schéma donné.
function porteurs(prof, s, n = 2) {
  return (prof.src[s] || []).slice().sort((x, y) => y.c - x.c).slice(0, n).map(x => x.label);
}

// Champ des possibles : ce à quoi les désirs actuels relient déjà la personne.
export function fieldOf(desires, customs = {}, aversions = []) {
  const prof = buildProfile(desires, customs, aversions);
  const deja = new Set(desires.map(d => d.activite));
  const champ = [], unPas = [];
  for (const a of [...Object.values(ACTIVITIES), ...Object.values(customs)]) {
    if (deja.has(a.id) || a.interdit) continue;
    if (bloque(a, aversions).length) continue;
    const m = mesure(a, prof);
    if (m.accroche <= 0) continue;
    const item = {
      id: a.id, nom: a.nom, famille: a.famille, part: Math.round(m.part * 100) / 100,
      schemas: m.par.slice(0, 4).map(x => ({ id: x.s, via: porteurs(prof, x.s) })),
      nouveaux: Object.keys(a.w).filter(s => !(prof.L[s] > 0.15)).slice(0, 3),
      univers: m.themes,
    };
    if (m.part >= P.CHAMP) { item.zone = m.part >= P.PROCHE ? 'proche' : 'champ'; champ.push(item); }
    else if (m.accroche >= P.ACCROCHE) { item.zone = 'un_pas'; unPas.push(item); }
  }
  champ.sort((x, y) => y.part - x.part);
  unPas.sort((x, y) => y.part - x.part);
  return { champ: champ.slice(0, 40), unPas: unPas.slice(0, 20) };
}

// Ce que la personne aime vraiment : schémas dominants, liens entre désirs, désirs isolés.
export function insight(desires, customs = {}, aversions = []) {
  const prof = buildProfile(desires, customs, aversions);
  const dominants = Object.entries(prof.L).sort((a, b) => b[1] - a[1]).slice(0, 8)
    .map(([s, v]) => ({ id: s, force: Math.round(v * 100) / 100, via: porteurs(prof, s, 4) }));
  const liens = [];
  const act = desires.map(d => ({ d, a: activityOf(d, customs) })).filter(x => x.a);
  const degre = {};
  for (let i = 0; i < act.length; i++) for (let j = i + 1; j < act.length; j++) {
    const A = act[i], B = act[j];
    const communs = Object.keys(A.a.w).filter(s => B.a.w[s] && (A.a.w[s] + B.a.w[s]) >= 4);
    const univers = (A.a.themes || []).filter(t => (B.a.themes || []).includes(t));
    const force = communs.reduce((n, s) => n + Math.min(A.a.w[s], B.a.w[s]), 0) + univers.length * P.THEME_W;
    if (force >= 3) {
      liens.push({ a: A.d.id, b: B.d.id, force: Math.round(force * 10) / 10, schemas: communs.slice(0, 4), univers });
      degre[A.d.id] = (degre[A.d.id] || 0) + 1; degre[B.d.id] = (degre[B.d.id] || 0) + 1;
    }
  }
  liens.sort((x, y) => y.force - x.force);
  // Un désir que plus rien ne relie aux autres est celui qui risque le plus de s'estomper.
  const isoles = act.filter(x => !degre[x.d.id] && act.length > 1).map(x => x.d.id);
  return { dominants, liens: liens.slice(0, 30), degre, isoles };
}

// Chemin de désir : recherche en faisceau d'une suite d'étapes menant au désir visé.
// On cherche d'abord un chemin dont chaque étape rapproche nettement du désir visé. S'il n'en
// existe pas, on accepte des étapes qui en rapprochent moins.
export function findPath(desires, targetId, customs = {}, aversions = []) {
  const net = chercher(desires, targetId, customs, aversions, P.PROGRES);
  if (net.erreur || net.atteint) return net;
  const large = chercher(desires, targetId, customs, aversions, P.PROGRES_MIN);
  return large.atteint || large.partArrivee > net.partArrivee ? large : net;
}

function chercher(desires, targetId, customs, aversions, progres) {
  const target = ACTIVITIES[targetId] || customs[targetId];
  if (!target) return { erreur: 'cible_inconnue' };
  if (target.interdit) return { erreur: 'cible_refusee' };
  const base = buildProfile(desires, customs, aversions);
  const deja = new Set(desires.filter(d => !d.estomper).map(d => d.activite));
  const limites = bloque(target, aversions);
  const depart = mesure(target, base);
  const out = (etapes, prof, atteint) => ({
    cible: { id: target.id, nom: target.nom },
    atteint, limites, partDepart: Math.round(depart.part * 100) / 100,
    partArrivee: Math.round(mesure(target, prof).part * 100) / 100,
    etapes,
  });

  if (deja.has(target.id)) return { ...out([], base, true), dejaAime: true };

  const decrire = (a, prof, estCible) => {
    const m = mesure(a, prof);
    const appuis = m.par.slice(0, 4).map(x => ({ id: x.s, via: porteurs(base, x.s) }));
    const vus = new Set(appuis.map(x => x.id));
    return {
      id: a.id, nom: a.nom, cible: !!estCible, appuis,
      univers: m.themes,
      nouveaux: Object.entries(a.w).filter(([s, w]) => w >= 2 && !vus.has(s) && (prof.L[s] || 0) < 0.25)
        .sort((x, y) => y[1] - x[1]).map(([s]) => s).slice(0, 4),
      statut: 'a_faire',
    };
  };

  if (depart.part >= P.CHAMP) return { ...out([decrire(target, base, true)], base, true), direct: true };

  const candidats = [...Object.values(ACTIVITIES), ...Object.values(customs)]
    .filter(a => a.id !== target.id && !deja.has(a.id) && !a.interdit && !bloque(a, aversions).length);

  // Chaque étape coûte d'autant moins que la personne y retrouve déjà beaucoup de ce qu'elle aime.
  // On explore toutes les longueurs permises et on garde le chemin le moins coûteux.
  const reste = part => Math.max(0, P.CHAMP - part) / 0.15 * 1.3;
  let faisceau = [{ prof: { L: base.L, T: base.T }, ids: [], etapes: [], part: depart.part, cout: 0 }];
  let meilleur = faisceau[0], gagnant = null;
  for (let n = 0; n < P.MAX_ETAPES; n++) {
    const suivants = [];
    for (const st of faisceau) {
      for (const a of candidats) {
        if (st.ids.includes(a.id)) continue;
        const m = mesure(a, st.prof);
        if (m.accroche < P.ACCROCHE || m.part < P.ETAPE) continue;
        const prof = adopt(st.prof, a);
        const part = mesure(target, prof).part;
        if (part < st.part + progres) continue;
        const cout = st.cout + 0.6 + 1.4 * (1 - m.part);
        if (gagnant && cout >= gagnant.cout) continue;
        suivants.push({
          prof, ids: [...st.ids, a.id], part, cout,
          etapes: [...st.etapes, decrire(a, { ...st.prof, src: base.src }, false)],
        });
      }
    }
    if (!suivants.length) break;
    for (const s of suivants) if (s.part >= P.CHAMP && (!gagnant || s.cout < gagnant.cout)) gagnant = s;
    suivants.sort((x, y) => (x.cout + reste(x.part)) - (y.cout + reste(y.part)));
    const vus = new Set();
    faisceau = suivants.filter(s => {
      if (s.part >= P.CHAMP) return false;
      const k = s.ids.slice().sort().join(','); if (vus.has(k)) return false; vus.add(k); return true;
    }).slice(0, P.FAISCEAU);
    if (!faisceau.length) break;
    const top = faisceau.slice().sort((x, y) => y.part - x.part)[0];
    if (top.part > meilleur.part) meilleur = top;
  }
  if (gagnant) {
    gagnant.etapes.push(decrire(target, { ...gagnant.prof, src: base.src }, true));
    return out(gagnant.etapes, gagnant.prof, true);
  }
  return out(meilleur.etapes, meilleur.prof, false);
}

export function schemaNom(id) { return SCHEMAS[id] ? SCHEMAS[id].nom : id; }
export function themeNom(id) { return THEMES[id] || id; }
