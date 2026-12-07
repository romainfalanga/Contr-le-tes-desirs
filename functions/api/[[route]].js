// API de la plateforme. Chaque réponse d'une personne connectée renvoie son état complet,
// recalculé par le moteur : désirs, champ des possibles, liens, chemins.

import { SCHEMAS, THEMES, ACTIVITIES, FAMILLES, DOMAINES } from '../_lib/catalog.js';
import { norm, matchActivity, keywordSchemas, fieldOf, insight, findRoutes, activityOf, intelligences, orientation, redirections } from '../_lib/engine.js';
import * as S from '../_lib/store.js';
import * as IA from '../_lib/ai.js';

const json = (body, status = 200, headers = {}) => new Response(JSON.stringify(body), {
  status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
});
const err = (status, message) => json({ erreur: message }, status);

const MAX_DESIRS = 60, MAX_CHEMINS = 15;
const IA_KO = "L'IA n'a pas pu terminer la rédaction. Réessayez dans un instant.";

function etat(data, env) {
  const desires = data.desires.map(d => {
    const a = activityOf(d, data.customs);
    return {
      id: d.id, label: d.label, activite: d.activite, nom: a ? a.nom : d.label, famille: a ? a.famille : 'perso',
      intensite: d.intensite, temps: d.temps || 2, schemas: d.schemas || [], pourquoi: d.pourquoi || '', estomper: !!d.estomper,
      sensible: !!(a && a.interdit),
      contenu: a ? Object.entries(a.w).sort((x, y) => y[1] - x[1]).map(([id, w]) => ({ id, w })) : [],
    };
  });
  return {
    desires, aversions: data.aversions,
    champ: fieldOf(data.desires, data.customs, data.aversions),
    lecture: insight(data.desires, data.customs, data.aversions),
    intelligences: intelligences(data.desires, data.customs, data.aversions, data.intelligences),
    orientation: orientation(data.desires, data.customs, data.aversions),
    redirections: redirections(data.desires, data.customs, data.aversions),
    chemins: data.paths, portrait: data.portrait,
    ia: IA.iaDisponible(env), quota: IA.quotaRestant(data),
  };
}

// Retrouve l'activité dont parle la personne : catalogue, puis ses ajouts, puis l'IA.
async function resoudre(env, data, label, pourquoi, idPropose) {
  if (idPropose && (ACTIVITIES[idPropose] || data.customs[idPropose])) return { id: idPropose };
  const id = matchActivity(label);
  if (id) return { id };
  const cle = norm(label);
  if (cle.length < 2) return { erreur: 'Écrivez le nom de ce que vous aimez.' };
  const perso = Object.values(data.customs).find(c => c.cle === cle);
  if (perso) return { id: perso.id };
  let c = await env.KV.get('custom:' + cle, 'json');
  let raisons = [];
  if (!c) {
    if (!IA.iaDisponible(env)) return { erreur: "Ce goût n'est pas encore dans le catalogue, et l'IA qui permet de l'y ajouter n'est pas disponible pour l'instant." };
    if (!IA.consommer(data, 'sonnet')) return { erreur: "Vous avez atteint la limite quotidienne d'ajouts hors catalogue. Réessayez demain." };
    let r;
    try { r = await IA.classer(env, label, pourquoi); } catch (e) { IA.rendre(data, 'sonnet'); return { erreur: "L'IA n'a pas pu analyser ce goût. Réessayez dans un instant." }; }
    if (r.statut === 'refus') return { erreur: "Je n'ai pas reconnu un goût ou une activité dans ce que vous avez écrit." };
    c = { cle, nom: r.nom, famille: 'perso', w: r.w, themes: r.themes, interdit: r.statut === 'sensible' };
    raisons = r.raisons;
    await env.KV.put('custom:' + cle, JSON.stringify(c));
  }
  const cid = 'c_' + (await S.sha256(cle)).slice(0, 10);
  data.customs[cid] = { ...c, id: cid, alias: [] };
  return { id: cid, raisons, iaFaite: true };
}

async function raisonsDe(env, data, nom, pourquoi, dejaFait) {
  const mots = keywordSchemas(pourquoi);
  if (dejaFait || !pourquoi || pourquoi.trim().length < 20 || !IA.iaDisponible(env)) return mots;
  if (!IA.consommer(data, 'sonnet')) return mots;
  // Quand l'IA répond, sa lecture remplace le repérage par mots-clés, moins fiable.
  try { return await IA.lireRaisons(env, nom, pourquoi); } catch (e) { IA.rendre(data, 'sonnet'); return mots; }
}

function ajouterDesir(data, activite, label, intensite, schemas, pourquoi) {
  const a = ACTIVITIES[activite] || data.customs[activite];
  const existant = data.desires.find(d => d.activite === activite);
  if (existant) return existant;
  const d = {
    id: S.randomHex(6), activite, label: a.nom, intensite: Math.max(1, Math.min(5, Number(intensite) || 3)),
    schemas: [...new Set(schemas)].filter(s => SCHEMAS[s]), pourquoi: String(pourquoi || '').slice(0, 600),
    estomper: !!a.interdit, cree: Date.now(),
  };
  data.desires.push(d);
  return d;
}

function calculer(data, cibleId) {
  return findRoutes(data.desires, cibleId, data.customs, data.aversions);
}

// Les chemins tracés avant l'arrivée des itinéraires multiples n'avaient qu'une suite d'étapes.
function migrer(data) {
  for (const p of data.paths) {
    if (!p.routes) {
      p.routes = [{ etiquette: 'Le plus naturel', etapes: p.etapes || [], partArrivee: p.partArrivee, recit: p.recit || null }];
      delete p.etapes; delete p.recit; delete p.partArrivee;
    }
    if (!(p.choisi >= 0 && p.choisi < p.routes.length)) p.choisi = 0;
  }
  if (!data.intelligences) data.intelligences = {};
  return data;
}

export async function onRequest({ request, env, params }) {
  const route = '/' + (params.route || []).join('/');
  const method = request.method;
  if (!env.KV) return err(500, 'Stockage non configuré.');

  if (method !== 'GET') {
    const origin = request.headers.get('Origin');
    if (origin && new URL(origin).host !== new URL(request.url).host) return err(403, 'Origine refusée.');
    if (!(request.headers.get('Content-Type') || '').includes('application/json')) return err(415, 'JSON attendu.');
  }
  let body = {};
  if (method !== 'GET') { try { body = await request.json(); } catch (e) { return err(400, 'JSON invalide.'); } }

  if (route === '/catalogue' && method === 'GET') {
    return json({
      schemas: Object.values(SCHEMAS).map(s => ({ id: s.id, nom: s.nom, desc: s.desc })),
      univers: THEMES, familles: FAMILLES,
      domaines: Object.values(DOMAINES).map(d => ({ id: d.id, nom: d.nom, desc: d.desc })),
      activites: Object.values(ACTIVITIES).map(a => ({ id: a.id, nom: a.nom, famille: a.famille })),
    }, 200, { 'Cache-Control': 'public, max-age=300' });
  }

  if (route === '/inscription' && method === 'POST') {
    const email = S.emailKey(body.email), mdp = String(body.motDePasse || '');
    if (!S.emailValide(email)) return err(400, 'Adresse e-mail invalide.');
    if (mdp.length < 8 || mdp.length > 200) return err(400, 'Le mot de passe doit faire au moins 8 caractères.');
    const ip = request.headers.get('CF-Connecting-IP') || 'x';
    if (!await S.limiter(env, 'ins:' + ip, 8, 3600)) return err(429, 'Trop de tentatives. Réessayez plus tard.');
    const user = await S.createUser(env, email, mdp);
    if (!user) return err(409, 'Un compte existe déjà avec cette adresse.');
    return json({ ok: true, email, etat: etat(migrer(S.vide()), env) }, 200, { 'Set-Cookie': await S.openSession(env, user) });
  }

  if (route === '/connexion' && method === 'POST') {
    const email = S.emailKey(body.email);
    if (!await S.limiter(env, 'con:' + email, 10, 900)) return err(429, 'Trop de tentatives. Réessayez dans quelques minutes.');
    const user = await S.checkUser(env, email, String(body.motDePasse || ''));
    if (!user) return err(401, 'Adresse ou mot de passe incorrect.');
    return json({ ok: true, email, etat: etat(migrer(await S.loadData(env, user.id)), env) }, 200, { 'Set-Cookie': await S.openSession(env, user) });
  }

  if (route === '/deconnexion' && method === 'POST') {
    return json({ ok: true }, 200, { 'Set-Cookie': await S.closeSession(env, request) });
  }

  const sess = await S.sessionOf(env, request);
  if (!sess) return err(401, 'Non connecté.');
  const data = migrer(await S.loadData(env, sess.uid));
  const fin = async (extra = {}) => { await S.saveData(env, sess.uid, data); return json({ ok: true, email: sess.email, etat: etat(data, env), ...extra }); };

  if (route === '/moi' && method === 'GET') return json({ ok: true, email: sess.email, etat: etat(data, env) });

  if (route === '/compte' && method === 'DELETE') {
    await S.deleteAccount(env, sess);
    return json({ ok: true }, 200, { 'Set-Cookie': await S.closeSession(env, request) });
  }

  if (route === '/desirs' && method === 'POST') {
    if (data.desires.length >= MAX_DESIRS) return err(400, 'Vous avez atteint le nombre maximal de désirs.');
    const r = await resoudre(env, data, String(body.label || ''), String(body.pourquoi || ''), body.activite);
    if (r.erreur) { await S.saveData(env, sess.uid, data); return err(422, r.erreur); }
    const a = ACTIVITIES[r.id] || data.customs[r.id];
    if (data.desires.some(d => d.activite === r.id)) return err(409, `« ${a.nom} » fait déjà partie de vos désirs.`);
    const raisons = [...new Set([...(r.raisons || []), ...await raisonsDe(env, data, a.nom, String(body.pourquoi || ''), r.iaFaite)])];
    const d = ajouterDesir(data, r.id, body.label, body.intensite, raisons, body.pourquoi);
    if (body.temps != null) d.temps = Math.max(1, Math.min(3, Number(body.temps) || 2));
    return fin({ ajoute: d.id });
  }

  let m = route.match(/^\/desirs\/([a-f0-9]+)$/);
  if (m) {
    const d = data.desires.find(x => x.id === m[1]);
    if (!d) return err(404, 'Désir introuvable.');
    if (method === 'DELETE') { data.desires = data.desires.filter(x => x !== d); return fin(); }
    if (method === 'PUT') {
      const a = activityOf(d, data.customs);
      if (body.temps != null) d.temps = Math.max(1, Math.min(3, Number(body.temps) || 2));
      if (body.intensite != null) d.intensite = Math.max(1, Math.min(5, Number(body.intensite) || 3));
      if (Array.isArray(body.schemas)) d.schemas = [...new Set(body.schemas)].filter(s => SCHEMAS[s]).slice(0, 20);
      if (body.estomper != null) d.estomper = (a && a.interdit) ? true : !!body.estomper;
      if (typeof body.pourquoi === 'string' && body.pourquoi !== d.pourquoi) {
        d.pourquoi = body.pourquoi.slice(0, 600);
        const lus = await raisonsDe(env, data, a ? a.nom : d.label, d.pourquoi, false);
        d.schemas = [...new Set([...d.schemas, ...lus])];
      }
      return fin();
    }
  }

  if (route === '/aversions' && method === 'PUT') {
    data.aversions = [...new Set(body.liste || [])].filter(s => SCHEMAS[s]).slice(0, 15);
    return fin();
  }

  if (route === '/intelligences' && method === 'PUT') {
    const n = Number(body.niveau);
    if (!DOMAINES[body.id]) return err(400, 'Intelligence inconnue.');
    if (n >= 1 && n <= 5) data.intelligences[body.id] = Math.round(n); else delete data.intelligences[body.id];
    return fin();
  }

  if (route === '/champ/aime' && method === 'POST') {
    const a = ACTIVITIES[body.id] || data.customs[body.id];
    if (!a || a.interdit) return err(404, 'Activité introuvable.');
    if (data.desires.length >= MAX_DESIRS) return err(400, 'Vous avez atteint le nombre maximal de désirs.');
    ajouterDesir(data, a.id, a.nom, body.intensite || 3, [], '');
    return fin();
  }

  if (route === '/chemins' && method === 'POST') {
    if (!data.desires.some(d => !d.estomper)) return err(400, "Ajoutez d'abord au moins une chose que vous aimez.");
    if (data.paths.length >= MAX_CHEMINS) return err(400, 'Supprimez un chemin avant d\'en tracer un nouveau.');
    const r = await resoudre(env, data, String(body.cible || ''), '', body.activite);
    if (r.erreur) { await S.saveData(env, sess.uid, data); return err(422, r.erreur); }
    const c = calculer(data, r.id);
    if (c.erreur === 'cible_refusee') { await S.saveData(env, sess.uid, data); return err(422, "Cette plateforme ne trace pas de chemin vers un désir qui fait du tort, à soi ou aux autres. Vous pouvez en revanche l'ajouter à vos désirs pour le laisser s'estomper."); }
    if (c.dejaAime) return err(409, `« ${c.cible.nom} » fait déjà partie de vos désirs.`);
    data.paths.unshift({ id: S.randomHex(6), cree: Date.now(), choisi: 0, ...c });
    return fin();
  }

  m = route.match(/^\/chemins\/([a-f0-9]+)(\/[a-z]+)?$/);
  if (m) {
    const p = data.paths.find(x => x.id === m[1]);
    if (!p) return err(404, 'Chemin introuvable.');
    if (!m[2] && method === 'DELETE') { data.paths = data.paths.filter(x => x !== p); return fin(); }
    const r = p.routes[p.choisi];
    if (m[2] === '/recalcul' && method === 'POST') {
      const c = calculer(data, p.cible.id);
      if (c.erreur) return err(422, 'Ce chemin ne peut plus être calculé.');
      Object.assign(p, c, { choisi: 0, dejaAime: !!c.dejaAime, direct: !!c.direct });
      return fin();
    }
    if (m[2] === '/choix' && method === 'POST') {
      const i = Number(body.index);
      if (!(i >= 0 && i < p.routes.length)) return err(400, 'Itinéraire invalide.');
      p.choisi = i;
      return fin();
    }
    if (m[2] === '/etape' && method === 'POST') {
      const e = r.etapes[Number(body.index)];
      if (!e || !['a_faire', 'en_cours', 'aime'].includes(body.statut)) return err(400, 'Étape invalide.');
      e.statut = body.statut;
      // Une chose devient un désir lorsque la personne en fait l'expérience et constate qu'elle l'aime.
      if (body.statut === 'aime' && data.desires.length < MAX_DESIRS) ajouterDesir(data, e.id, e.nom, 3, e.nouveaux || [], '');
      return fin();
    }
    if (m[2] === '/recit' && method === 'POST') {
      if (!IA.iaDisponible(env)) return err(503, "L'IA n'est pas disponible pour l'instant.");
      if (!r.etapes.length) return err(400, 'Cet itinéraire ne comporte aucune étape.');
      if (!IA.consommer(data, 'opus')) return err(429, 'Vous avez atteint la limite quotidienne de rédactions. Réessayez demain.');
      const nomS = id => SCHEMAS[id] ? SCHEMAS[id].nom : id;
      const contexte = {
        desirs_actuels: data.desires.filter(d => !d.estomper).map(d => ({ nom: d.label, intensite_sur_5: d.intensite, raisons_donnees: d.pourquoi, ce_qu_elle_y_aime: (d.schemas || []).map(nomS) })),
        desir_vise: p.cible.nom, chemin_complet: p.atteint,
        etapes: r.etapes.map(e => ({ id: e.id, nom: e.nom, est_le_desir_vise: e.cible, appuis: e.appuis.map(x => x.etape ? { schema: nomS(x.id), decouvert_a_l_etape: x.etape } : { schema: nomS(x.id), deja_aime_dans: x.via }), univers_commun: (e.univers || []).map(t => THEMES[t]), nouveaux: e.nouveaux.map(nomS) })),
        limites_de_temperament: (p.limites || []).map(nomS),
      };
      try {
        const x = await IA.redigerChemin(env, contexte);
        r.recit = {
          intro: String(x.intro || '').slice(0, 700), conclusion: String(x.conclusion || '').slice(0, 700),
          etapes: r.etapes.map(e => { const y = (x.etapes || []).find(z => z.id === e.id) || {}; return { id: e.id, pourquoi: String(y.pourquoi || '').slice(0, 800), action: String(y.action || '').slice(0, 400), signe: String(y.signe || '').slice(0, 400) }; }),
        };
      } catch (e) { console.log('IA', e.message); IA.rendre(data, 'opus'); await S.saveData(env, sess.uid, data); return json({ erreur: IA_KO, detail: String(e.message).slice(0, 400) }, 502); }
      return fin();
    }
  }

  if (route === '/portrait' && method === 'POST') {
    if (!IA.iaDisponible(env)) return err(503, "L'IA n'est pas disponible pour l'instant.");
    const actifs = data.desires.filter(d => !d.estomper);
    if (actifs.length < 3) return err(400, 'Ajoutez au moins trois désirs pour obtenir un portrait.');
    if (!IA.consommer(data, 'opus')) return err(429, 'Vous avez atteint la limite quotidienne de rédactions. Réessayez demain.');
    const nomS = id => SCHEMAS[id] ? SCHEMAS[id].nom : id;
    const L = insight(data.desires, data.customs, data.aversions);
    const nomD = id => (data.desires.find(d => d.id === id) || {}).label;
    const C = fieldOf(data.desires, data.customs, data.aversions);
    const I = intelligences(data.desires, data.customs, data.aversions, data.intelligences);
    const contexte = {
      desirs: actifs.map(d => ({ nom: d.label, intensite_sur_5: d.intensite, raisons_donnees: d.pourquoi, ce_qu_elle_y_aime: (d.schemas || []).map(nomS) })),
      schemas_dominants: L.dominants.map(x => ({ schema: nomS(x.id), force: x.force, present_dans: x.via })),
      liens: L.liens.slice(0, 12).map(l => ({ entre: [nomD(l.a), nomD(l.b)], schemas_communs: l.schemas.map(nomS) })),
      desirs_isoles: L.isoles.map(nomD),
      champ_des_possibles: C.champ.slice(0, 8).map(x => x.nom),
      intelligences_contextuelles: I.domaines.filter(x => x.niveau != null).map(x => ({ nom: x.nom, niveau_sur_1: x.niveau, declare_par_la_personne: x.declare != null })),
      intelligences_a_developper: I.gains.map(g => ({ nom: g.nom, nourrirait: g.nourrit.map(n => ({ intelligence_deja_forte: n.nom, raison: n.raison })), desirs_qui_y_menent: g.pistes.map(x => x.nom) })),
    };
    try {
      const r = await IA.redigerPortrait(env, contexte);
      data.portrait = { cree: Date.now(), paragraphes: (r.paragraphes || []).slice(0, 5).map(x => String(x).slice(0, 1200)) };
    } catch (e) { console.log('IA', e.message); IA.rendre(data, 'opus'); await S.saveData(env, sess.uid, data); return json({ erreur: IA_KO, detail: String(e.message).slice(0, 400) }, 502); }
    return fin();
  }

  return err(404, 'Route inconnue.');
}
