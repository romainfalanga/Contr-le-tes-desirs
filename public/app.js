// Interface. Elle n'effectue aucun calcul : elle affiche l'état renvoyé par le serveur.
(function () {
  'use strict';
  var app = document.getElementById('app');
  var E = { email: null, etat: null, cat: null, onglet: 'desirs', message: null, occupe: false, mode: 'connexion' };
  var S = {}, A = {}, U = {};

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function sNom(id) { return S[id] ? S[id].nom : id; }
  function minus(s) { return s.charAt(0).toLowerCase() + s.slice(1); }
  function liste(arr) { return arr.length < 2 ? arr.join('') : arr.slice(0, -1).join(', ') + ' et ' + arr[arr.length - 1]; }

  function api(method, url, body) {
    return fetch('/api' + url, {
      method: method, credentials: 'same-origin',
      headers: body !== undefined || method !== 'GET' ? { 'Content-Type': 'application/json' } : {},
      body: method === 'GET' ? undefined : JSON.stringify(body || {}),
    }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { j.status = r.status; return j; }); });
  }

  function agir(method, url, body, apres) {
    if (E.occupe) return;
    E.occupe = true; E.message = null; document.body.style.cursor = 'progress';
    api(method, url, body).then(function (j) {
      E.occupe = false; document.body.style.cursor = '';
      if (j.erreur) { E.message = { texte: j.erreur }; if (j.status === 401 && E.email) { E.email = null; E.etat = null; } }
      else { if (j.etat) E.etat = j.etat; if (j.email) E.email = j.email; if (apres) apres(j); }
      rendre();
    }).catch(function () { E.occupe = false; document.body.style.cursor = ''; E.message = { texte: 'Connexion impossible. Vérifiez votre réseau et réessayez.' }; rendre(); });
  }

  // ── Rendu ──

  function msg() { return E.message ? '<p class="message' + (E.message.ok ? ' ok' : '') + '" role="status">' + esc(E.message.texte) + '</p>' : ''; }

  function vueAccueil() {
    var ins = E.mode === 'inscription';
    return '<div class="accueil">' +
      '<h1>Contrôle <em>tes désirs</em></h1>' +
      '<p class="lede">On ne choisit pas les désirs que l\'on a aujourd\'hui. En revanche, on peut choisir ceux que l\'on aura demain, à condition de comprendre comment ils apparaissent.</p>' +
      '<ol><li>Vous indiquez ce que vous aimez, et pourquoi vous pensez l\'aimer.</li>' +
      '<li>La plateforme vous montre votre champ des possibles, c\'est-à-dire ce à quoi vos désirs actuels vous relient déjà.</li>' +
      '<li>Vous choisissez un désir que vous aimeriez avoir, et elle trace un chemin, étape par étape, pour y arriver.</li></ol>' +
      '<div class="panneau"><h2 style="margin-top:0">' + (ins ? 'Créer un compte' : 'Se connecter') + '</h2>' + msg() +
      '<form id="f-auth" class="champs">' +
      '<div><label for="email">Adresse e-mail</label><input id="email" type="email" autocomplete="email" required></div>' +
      '<div><label for="mdp">Mot de passe' + (ins ? ' (8 caractères au minimum)' : '') + '</label><input id="mdp" type="password" autocomplete="' + (ins ? 'new-password' : 'current-password') + '" minlength="8" required></div>' +
      '<div class="actions"><button class="btn">' + (ins ? 'Créer mon compte' : 'Me connecter') + '</button>' +
      '<button type="button" class="lien" data-a="mode">' + (ins ? 'J\'ai déjà un compte' : 'Créer un compte') + '</button></div>' +
      '</form></div>' +
      '<p class="aide">Cette plateforme met en pratique une idée développée dans le texte <a href="https://lintelligenceetlemal.netlify.app/#emotions-et-desirs">L\'intelligence et le mal</a>. Ce que vous y écrivez n\'est visible que par vous, et vous pouvez supprimer votre compte à tout moment.</p>' +
      '</div>';
  }

  function options(max, val, noms) {
    var h = ''; for (var i = 1; i <= max; i++) h += '<option value="' + i + '"' + (i === val ? ' selected' : '') + '>' + noms[i - 1] + '</option>';
    return h;
  }
  var INTENSITES = ['1 · un peu', '2 · assez', '3 · beaucoup', '4 · énormément', '5 · une passion'];

  function vueDesirs() {
    var e = E.etat, h = '<h1>Mes désirs</h1><p class="intro">Indiquez ce que vous aimez, puis dites pourquoi vous pensez l\'aimer. Plus vos raisons sont précises, plus votre champ des possibles sera juste.</p>' + msg();
    h += '<form id="f-desir" class="panneau"><div class="champs deux">' +
      '<div><label for="d-label">Une chose que vous aimez</label><input id="d-label" type="text" list="activites" maxlength="80" placeholder="Par exemple : le football" required></div>' +
      '<div><label for="d-int">À quel point</label><select id="d-int">' + options(5, 3, INTENSITES) + '</select></div></div>' +
      '<div style="margin-top:.8rem"><label for="d-pq">Pourquoi pensez-vous l\'aimer ? (facultatif)</label><textarea id="d-pq" maxlength="600" placeholder="Par exemple : j\'aime progresser, et retrouver mon équipe chaque semaine."></textarea></div>' +
      '<div class="actions"><button class="btn">Ajouter</button></div>' +
      (e.ia ? '' : '<p class="aide" style="margin:.6rem 0 0">L\'IA n\'est pas encore activée : seuls les goûts du catalogue peuvent être ajoutés pour l\'instant.</p>') +
      '</form>';
    if (!e.desires.length) return h + '<p class="vide">Vous n\'avez encore rien ajouté.</p>';
    h += '<h2>Ce que vous aimez <small>(' + e.desires.length + ')</small></h2>';
    e.desires.forEach(function (d) {
      var conf = d.schemas, dansContenu = {};
      var puces = d.contenu.map(function (c) { dansContenu[c.id] = 1; return '<li><button class="puce" data-a="schema" data-d="' + d.id + '" data-s="' + c.id + '" aria-pressed="' + (conf.indexOf(c.id) >= 0) + '" title="' + esc(S[c.id] ? S[c.id].desc : '') + '">' + esc(sNom(c.id)) + '</button></li>'; }).join('');
      conf.forEach(function (s) { if (!dansContenu[s]) puces += '<li><button class="puce" data-a="schema" data-d="' + d.id + '" data-s="' + s + '" aria-pressed="true">' + esc(sNom(s)) + '</button></li>'; });
      var deg = e.lecture.degre[d.id] || 0;
      h += '<div class="carte"><div class="ligne"><h3>' + esc(d.nom) + '</h3>' +
        '<select data-a="intensite" data-d="' + d.id + '" aria-label="Intensité" style="width:auto">' + options(5, d.intensite, INTENSITES) + '</select></div>' +
        (d.estomper ? '<p class="meta">Vous souhaitez que ce désir s\'estompe. Il ne compte plus dans votre champ des possibles.</p>' : '<p class="meta">' + (e.desires.length < 2 ? '' : deg ? 'Relié à ' + deg + ' autre' + (deg > 1 ? 's' : '') + ' de vos désirs.' : 'Aucun de vos autres désirs n\'y est relié pour l\'instant.') + '</p>') +
        '<p class="aide" style="margin:.6rem 0 0">Ce que vous y aimez. Cochez ce qui vous correspond :</p><ul class="puces">' + puces + '</ul>' +
        '<label for="pq-' + d.id + '">Pourquoi pensez-vous l\'aimer ?</label><textarea id="pq-' + d.id + '" maxlength="600">' + esc(d.pourquoi) + '</textarea>' +
        '<div class="actions"><button class="btn clair petit" data-a="pourquoi" data-d="' + d.id + '">Enregistrer mes raisons</button>' +
        (d.sensible ? '' : '<button class="btn clair petit" data-a="estomper" data-d="' + d.id + '" data-v="' + (d.estomper ? 0 : 1) + '">' + (d.estomper ? 'Je veux garder ce désir' : 'Je voudrais que ce désir s\'estompe') + '</button>') +
        '<button class="btn clair petit" data-a="suppr-desir" data-d="' + d.id + '">Retirer</button></div></div>';
    });
    h += '<h2>Ce qui ne vous correspond vraiment pas</h2><p class="aide">Le tempérament de chacun pose des limites. Cochez ce que vous ne voulez pas retrouver dans vos chemins.</p><ul class="puces">' +
      E.cat.schemas.map(function (s) { return '<li><button class="puce rejet" data-a="aversion" data-s="' + s.id + '" aria-pressed="' + (e.aversions.indexOf(s.id) >= 0) + '" title="' + esc(s.desc) + '">' + esc(s.nom) + '</button></li>'; }).join('') + '</ul>';
    return h;
  }

  function raisonsChamp(x) {
    var p = [];
    if (x.schemas.length) p.push('Vous y retrouveriez ' + liste(x.schemas.slice(0, 3).map(function (s) { return minus(sNom(s.id)) + (s.via && s.via.length ? ' (comme dans ' + esc(s.via[0]) + ')' : ''); })) + '.');
    if (x.univers && x.univers.length) p.push('Vous connaissez déjà cet univers, puisque vous aimez ' + liste(x.univers.map(function (t) { return U[t] || t; })) + '.');
    if (x.nouveaux.length) p.push('Vous y découvririez ' + liste(x.nouveaux.map(function (s) { return minus(sNom(s)); })) + '.');
    return p.join(' ');
  }

  function carteChamp(x) {
    return '<div class="carte"><div class="ligne"><h3>' + esc(x.nom) + '</h3><span class="meta">' + Math.round(x.part * 100) + ' % déjà aimé</span></div>' +
      '<div class="jauge" aria-hidden="true"><i style="width:' + Math.round(x.part * 100) + '%"></i></div>' +
      '<p class="meta" style="color:var(--ink)">' + raisonsChamp(x) + '</p>' +
      '<div class="actions"><button class="btn clair petit" data-a="champ-aime" data-id="' + x.id + '">J\'ai essayé, et j\'aime</button>' +
      '<button class="btn clair petit" data-a="champ-chemin" data-id="' + x.id + '">Tracer un chemin</button></div></div>';
  }

  function vueChamp() {
    var c = E.etat.champ, h = '<h1>Mon champ des possibles</h1><p class="intro">Voici ce à quoi vos désirs actuels vous relient déjà, même si vous ne l\'avez pas encore découvert. Ce champ se transforme chaque fois que vos désirs changent.</p>' + msg();
    if (!E.etat.desires.length) return h + '<p class="vide">Ajoutez d\'abord quelques désirs pour voir apparaître votre champ des possibles.</p>';
    var proches = c.champ.filter(function (x) { return x.zone === 'proche'; }), dans = c.champ.filter(function (x) { return x.zone !== 'proche'; });
    if (!c.champ.length && !c.unPas.length) return h + '<p class="vide">Rien n\'apparaît encore. Ajoutez d\'autres désirs, ou précisez ce que vous aimez dans ceux que vous avez indiqués.</p>';
    if (proches.length) h += '<h2>Tout proche de vous</h2>' + proches.map(carteChamp).join('');
    if (dans.length) h += '<h2>Dans votre champ des possibles</h2>' + dans.map(carteChamp).join('');
    if (c.unPas.length) h += '<h2>À un pas de votre champ</h2><p class="aide">Vous y avez déjà une accroche, mais l\'essentiel resterait à découvrir.</p>' + c.unPas.map(carteChamp).join('');
    return h;
  }

  var STATUTS = { a_faire: 'À faire', en_cours: 'En cours', aime: 'J\'aime maintenant' };

  function carteChemin(p) {
    var h = '<div class="carte"><div class="ligne"><h3>Vers : ' + esc(p.cible.nom) + '</h3><span class="meta">' + Math.round(p.partDepart * 100) + ' % déjà aimé au départ</span></div>';
    if (p.dejaAime) h += '<p>Ce désir fait maintenant partie de ceux que vous avez.</p>';
    else if (p.direct) h += '<p>Ce désir est déjà dans votre champ des possibles. Il vous suffit d\'en faire l\'expérience.</p>';
    else if (!p.atteint) h += '<p class="message">Avec vos désirs actuels, je n\'ai pas trouvé de chemin complet' + (p.etapes.length ? ', seulement un début' : '') + '. Ajoutez d\'autres désirs ou précisez vos raisons, puis recalculez.</p>';
    if (p.limites && p.limites.length) h += '<p class="message">Ce désir repose beaucoup sur ' + liste(p.limites.map(function (s) { return minus(sNom(s)); })) + ', que vous avez indiqué comme ne vous correspondant pas. Il touche peut-être à une limite de votre tempérament.</p>';
    if (p.recit && p.recit.intro) h += '<p>' + esc(p.recit.intro) + '</p>';
    if (p.etapes.length) {
      h += '<ol class="chemin"><li class="depart"><h4>Ce que vous aimez aujourd\'hui</h4></li>';
      p.etapes.forEach(function (e, i) {
        var r = p.recit && p.recit.etapes ? p.recit.etapes.filter(function (x) { return x.id === e.id; })[0] : null;
        h += '<li class="' + (e.cible ? 'cible ' : '') + (e.statut === 'aime' ? 'aime' : '') + '"><h4>' + esc(e.nom) + '</h4>';
        if (e.appuis.length) h += '<p>Vous y retrouveriez ' + liste(e.appuis.slice(0, 3).map(function (a) { return minus(sNom(a.id)) + (a.via && a.via.length ? ' (comme dans ' + esc(a.via[0]) + ')' : ''); })) + '.</p>';
        if (e.univers && e.univers.length) h += '<p>Vous resteriez dans un univers connu, avec ' + liste(e.univers.map(function (t) { return U[t] || t; })) + '.</p>';
        if (e.nouveaux.length) h += '<p>Vous y découvririez ' + liste(e.nouveaux.map(function (s) { return minus(sNom(s)); })) + '.</p>';
        if (r && r.pourquoi) h += '<div class="recit"><p>' + esc(r.pourquoi) + '</p>' + (r.action ? '<p><strong>Pour commencer.</strong> ' + esc(r.action) + '</p>' : '') + (r.signe ? '<p><strong>Pour passer à la suite.</strong> ' + esc(r.signe) + '</p>' : '') + '</div>';
        h += '<div class="actions" style="margin-top:.4rem">' + Object.keys(STATUTS).map(function (k) { return '<button class="puce" data-a="etape" data-p="' + p.id + '" data-i="' + i + '" data-v="' + k + '" aria-pressed="' + (e.statut === k) + '">' + STATUTS[k] + '</button>'; }).join('') + '</div></li>';
      });
      h += '</ol>';
    }
    if (p.recit && p.recit.conclusion) h += '<p style="margin-top:.8rem">' + esc(p.recit.conclusion) + '</p>';
    h += '<div class="actions">';
    if (p.etapes.length && !p.recit && E.etat.ia) h += '<button class="btn petit" data-a="recit" data-p="' + p.id + '"' + (E.etat.quota.opus ? '' : ' disabled') + '>Faire rédiger ce chemin par l\'IA</button>';
    h += '<button class="btn clair petit" data-a="recalcul" data-p="' + p.id + '">Recalculer</button><button class="btn clair petit" data-a="suppr-chemin" data-p="' + p.id + '">Supprimer</button></div></div>';
    return h;
  }

  function vueChemins() {
    var e = E.etat, h = '<h1>Mes chemins de désir</h1><p class="intro">Choisissez un désir que vous aimeriez avoir. La plateforme cherche une suite d\'étapes dont chacune a quelque chose en commun avec ce que vous aimez déjà, et vous fait découvrir un peu de ce qui vous manque.</p>' + msg();
    h += '<form id="f-chemin" class="panneau"><label for="c-cible">Le désir que vous aimeriez avoir</label><input id="c-cible" type="text" list="activites" maxlength="80" placeholder="Par exemple : les échecs" required>' +
      '<div class="actions"><button class="btn">Tracer le chemin</button></div></form>';
    if (!e.chemins.length) return h + '<p class="vide">Vous n\'avez encore tracé aucun chemin.</p>';
    return h + e.chemins.map(carteChemin).join('');
  }

  function vueComprendre() {
    var e = E.etat, L = e.lecture, h = '<h1>Pourquoi j\'aime ce que j\'aime</h1><p class="intro">Quand on aime une activité, on aime en réalité certains schémas que l\'on y trouve. Voici ceux qui reviennent le plus dans vos désirs.</p>' + msg();
    if (!e.desires.length) return h + '<p class="vide">Ajoutez d\'abord quelques désirs.</p>';
    var nomD = function (id) { var d = e.desires.filter(function (x) { return x.id === id; })[0]; return d ? d.nom : ''; };
    h += '<h2>Vos schémas dominants</h2>';
    L.dominants.forEach(function (x) {
      h += '<div class="carte"><div class="ligne"><h3>' + esc(sNom(x.id)) + '</h3><span class="meta">' + esc(S[x.id] ? S[x.id].desc : '') + '</span></div>' +
        '<div class="jauge" aria-hidden="true"><i style="width:' + Math.round(x.force * 100) + '%"></i></div><p class="meta">Présent dans ' + liste(x.via.map(esc)) + '.</p></div>';
    });
    if (L.liens.length) {
      h += '<h2>Ce qui relie vos désirs</h2>';
      L.liens.slice(0, 12).forEach(function (l) {
        var quoi = l.schemas.map(function (s) { return minus(sNom(s)); }).concat((l.univers || []).map(function (t) { return U[t] || t; }));
        h += '<div class="carte"><h3>' + esc(nomD(l.a)) + ' et ' + esc(nomD(l.b)) + '</h3><p class="meta" style="color:var(--ink)">En commun : ' + liste(quoi) + '.</p></div>';
      });
    }
    if (L.isoles.length) h += '<h2>Désirs peu reliés aux autres</h2><p>' + liste(L.isoles.map(function (id) { return esc(nomD(id)); })) + '. Un désir que plus rien ne relie aux autres est celui qui a le plus de chances de s\'estomper avec le temps.</p>';
    var est = e.desires.filter(function (d) { return d.estomper; });
    if (est.length) h += '<h2>Désirs que vous souhaitez voir s\'estomper</h2><p>' + liste(est.map(function (d) { return esc(d.nom); })) + '. Il ne s\'agit pas de revenir en arrière, mais d\'avancer dans une autre direction. Votre champ des possibles est calculé sans ' + (est.length > 1 ? 'eux' : 'lui') + ' : nourrissez les désirs qu\'il vous propose, et ' + (est.length > 1 ? 'ceux-ci seront' : 'celui-ci sera') + ' de moins en moins relié' + (est.length > 1 ? 's' : '') + ' au reste.</p>';
    h += '<h2>Votre portrait</h2>';
    if (e.portrait && e.portrait.paragraphes) h += e.portrait.paragraphes.map(function (p) { return '<p>' + esc(p) + '</p>'; }).join('');
    if (e.ia) h += '<div class="actions"><button class="btn petit" data-a="portrait"' + (e.quota.opus ? '' : ' disabled') + '>' + (e.portrait ? 'Refaire rédiger mon portrait' : 'Faire rédiger mon portrait par l\'IA') + '</button></div>';
    else h += '<p class="aide">Le portrait rédigé sera disponible lorsque l\'IA sera activée.</p>';
    return h;
  }

  function vueCompte() {
    var q = E.etat.quota;
    return '<h1>Mon compte</h1>' + msg() + '<p>Connecté avec ' + esc(E.email) + '.</p>' +
      '<p class="aide">' + (E.etat.ia ? 'Aujourd\'hui, il vous reste ' + q.sonnet + ' analyses et ' + q.opus + ' rédactions par l\'IA.' : 'L\'IA n\'est pas encore activée sur cette plateforme. Le champ des possibles et les chemins fonctionnent sans elle.') + '</p>' +
      '<div class="actions"><button class="btn clair" data-a="deconnexion">Me déconnecter</button><button class="btn clair" data-a="suppr-compte">Supprimer mon compte et mes données</button></div>';
  }

  var ONGLETS = [['desirs', 'Mes désirs'], ['champ', 'Champ des possibles'], ['chemins', 'Chemins'], ['comprendre', 'Comprendre'], ['compte', 'Compte']];

  function rendre() {
    var garde = {};
    [].forEach.call(app.querySelectorAll('input[id], textarea[id]'), function (el) { if (el.type !== 'password') garde[el.id] = el.value; });
    var actif = document.activeElement && document.activeElement.id;
    if (!E.email || !E.etat) app.innerHTML = vueAccueil();
    else {
      var vues = { desirs: vueDesirs, champ: vueChamp, chemins: vueChemins, comprendre: vueComprendre, compte: vueCompte };
      app.innerHTML = '<header class="top"><div class="top-in"><span class="brand">Contrôle tes désirs</span><nav class="tabs" aria-label="Sections">' +
        ONGLETS.map(function (o) { return '<button data-a="onglet" data-v="' + o[0] + '"' + (E.onglet === o[0] ? ' aria-current="page"' : '') + '>' + o[1] + '</button>'; }).join('') +
        '</nav></div></header><main>' + vues[E.onglet]() + '</main>' +
        '<datalist id="activites">' + E.cat.activites.map(function (a) { return '<option value="' + esc(a.nom) + '">'; }).join('') + '</datalist>';
    }
    Object.keys(garde).forEach(function (id) { var el = document.getElementById(id); if (el && !el.value && !E.vider) el.value = garde[id]; });
    E.vider = false;
    if (actif) { var f = document.getElementById(actif); if (f) f.focus(); }
  }

  function desir(id) { return E.etat.desires.filter(function (d) { return d.id === id; })[0]; }

  // ── Événements ──

  app.addEventListener('submit', function (ev) {
    ev.preventDefault();
    var f = ev.target.id;
    if (f === 'f-auth') agir('POST', E.mode === 'inscription' ? '/inscription' : '/connexion', { email: document.getElementById('email').value, motDePasse: document.getElementById('mdp').value }, function () { E.onglet = 'desirs'; });
    if (f === 'f-desir') agir('POST', '/desirs', { label: document.getElementById('d-label').value, intensite: Number(document.getElementById('d-int').value), pourquoi: document.getElementById('d-pq').value }, function () { E.vider = true; });
    if (f === 'f-chemin') agir('POST', '/chemins', { cible: document.getElementById('c-cible').value }, function () { E.vider = true; });
  });

  app.addEventListener('change', function (ev) {
    var t = ev.target;
    if (t.dataset && t.dataset.a === 'intensite') agir('PUT', '/desirs/' + t.dataset.d, { intensite: Number(t.value) });
  });

  app.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-a]'); if (!t || t.tagName === 'SELECT') return;
    var a = t.dataset.a, d;
    if (a === 'mode') { E.mode = E.mode === 'inscription' ? 'connexion' : 'inscription'; E.message = null; rendre(); }
    else if (a === 'onglet') { E.onglet = t.dataset.v; E.message = null; rendre(); window.scrollTo(0, 0); }
    else if (a === 'schema') { d = desir(t.dataset.d); var s = t.dataset.s, l = d.schemas.slice(), i = l.indexOf(s); if (i >= 0) l.splice(i, 1); else l.push(s); agir('PUT', '/desirs/' + d.id, { schemas: l }); }
    else if (a === 'pourquoi') agir('PUT', '/desirs/' + t.dataset.d, { pourquoi: document.getElementById('pq-' + t.dataset.d).value }, function () { E.message = { ok: true, texte: 'Vos raisons sont enregistrées.' }; });
    else if (a === 'estomper') agir('PUT', '/desirs/' + t.dataset.d, { estomper: t.dataset.v === '1' });
    else if (a === 'suppr-desir') agir('DELETE', '/desirs/' + t.dataset.d);
    else if (a === 'aversion') { var av = E.etat.aversions.slice(), k = av.indexOf(t.dataset.s); if (k >= 0) av.splice(k, 1); else av.push(t.dataset.s); agir('PUT', '/aversions', { liste: av }); }
    else if (a === 'champ-aime') agir('POST', '/champ/aime', { id: t.dataset.id }, function () { E.message = { ok: true, texte: 'Ajouté à vos désirs. Votre champ des possibles vient d\'être recalculé.' }; });
    else if (a === 'champ-chemin') agir('POST', '/chemins', { activite: t.dataset.id, cible: '' }, function () { E.onglet = 'chemins'; window.scrollTo(0, 0); });
    else if (a === 'etape') agir('POST', '/chemins/' + t.dataset.p + '/etape', { index: Number(t.dataset.i), statut: t.dataset.v });
    else if (a === 'recit') agir('POST', '/chemins/' + t.dataset.p + '/recit');
    else if (a === 'recalcul') agir('POST', '/chemins/' + t.dataset.p + '/recalcul');
    else if (a === 'suppr-chemin') agir('DELETE', '/chemins/' + t.dataset.p);
    else if (a === 'portrait') agir('POST', '/portrait');
    else if (a === 'deconnexion') agir('POST', '/deconnexion', {}, function () { E.email = null; E.etat = null; });
    else if (a === 'suppr-compte') { if (window.confirm('Supprimer définitivement votre compte et toutes vos données ?')) agir('DELETE', '/compte', {}, function () { E.email = null; E.etat = null; }); }
  });

  // ── Démarrage ──

  Promise.all([api('GET', '/catalogue'), api('GET', '/moi')]).then(function (r) {
    E.cat = r[0];
    (E.cat.schemas || []).forEach(function (s) { S[s.id] = s; });
    (E.cat.activites || []).forEach(function (a) { A[a.id] = a; });
    U = E.cat.univers || {};
    if (r[1].etat) { E.email = r[1].email; E.etat = r[1].etat; }
    rendre();
  }).catch(function () { app.innerHTML = '<p class="attente">Le service est momentanément indisponible.</p>'; });
})();
