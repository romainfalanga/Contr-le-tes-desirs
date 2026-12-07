// Interface. Elle n'effectue aucun calcul : elle affiche l'état renvoyé par le serveur.
(function () {
  'use strict';
  var app = document.getElementById('app');
  var E = { email: null, etat: null, cat: null, onglet: 'desirs', menu: false, point: null, message: null, occupe: false, mode: 'connexion' };
  var S = {}, A = {}, U = {}, F = {};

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
      '<li>Vous renseignez vos intelligences contextuelles, et elle vous indique celles que vous gagneriez à développer.</li>' +
      '<li>Vous choisissez un désir que vous aimeriez avoir, et elle trace plusieurs itinéraires, étape par étape, pour y arriver.</li></ol>' +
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
  var TEMPS = ['J\'y passe peu de temps', 'J\'y passe du temps régulièrement', 'J\'y passe beaucoup de temps'];
  var NIVEAUX = ['très faible', 'faible', 'moyenne', 'forte', 'très forte'];
  function niveau(n) { return NIVEAUX[Math.round(n * 4)]; }
  function pct(x) { return Math.round(x * 100); }

  function vueDesirs() {
    var e = E.etat, h = '<h1>Mes désirs</h1><p class="intro">Indiquez ce que vous aimez, puis dites pourquoi vous pensez l\'aimer. Plus vos raisons sont précises, plus votre champ des possibles sera juste.</p>' + msg();
    h += '<form id="f-desir" class="panneau"><div class="champs deux">' +
      '<div><label for="d-label">Une chose que vous aimez</label><input id="d-label" type="text" list="activites" maxlength="80" placeholder="Par exemple : le football" required></div>' +
      '<div><label for="d-int">À quel point</label><select id="d-int">' + options(5, 3, INTENSITES) + '</select></div></div>' +
      '<div style="margin-top:.8rem"><label for="d-temps">Le temps que vous y consacrez</label><select id="d-temps">' + options(3, 2, TEMPS) + '</select></div>' +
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
        '<span class="selects"><select data-a="intensite" data-d="' + d.id + '" aria-label="Intensité">' + options(5, d.intensite, INTENSITES) + '</select>' +
        '<select data-a="temps" data-d="' + d.id + '" aria-label="Temps consacré">' + options(3, d.temps, TEMPS) + '</select></span></div>' +
        (d.estomper ? '<p class="meta">Vous souhaitez que ce désir s\'estompe. Il ne compte plus dans votre champ des possibles.</p>' + autreDirection(d) : '<p class="meta">' + (e.desires.length < 2 ? '' : deg ? 'Relié à ' + deg + ' autre' + (deg > 1 ? 's' : '') + ' de vos désirs.' : 'Aucun de vos autres désirs n\'y est relié pour l\'instant.') + '</p>') +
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

  // Changer de direction : ce qui porte une partie de ce que la personne trouve dans un désir à estomper.
  function autreDirection(d) {
    var r = (E.etat.redirections || {})[d.id] || [];
    if (!r.length) return '';
    return '<div class="recit"><p>Pour qu\'un désir s\'estompe, il ne s\'agit pas de lutter contre lui, mais d\'en nourrir d\'autres. Voici ce qui porte une partie de ce que vous y trouvez :</p><ul class="pistes">' +
      r.map(function (x) { return '<li><span><strong>' + esc(x.nom) + '</strong>, où vous retrouveriez ' + liste(x.schemas.map(function (s) { return minus(sNom(s)); })) + '.</span> <button class="btn clair petit" data-a="champ-chemin" data-id="' + x.id + '">Voir les itinéraires</button></li>'; }).join('') + '</ul></div>';
  }

  function raisonsChamp(x) {
    var p = [];
    if (x.schemas.length) p.push('Vous y retrouveriez ' + liste(x.schemas.slice(0, 3).map(function (s) { return minus(sNom(s.id)) + (s.via && s.via.length ? ' (comme dans ' + esc(s.via[0]) + ')' : ''); })) + '.');
    if (x.univers && x.univers.length) p.push('Vous connaissez déjà cet univers, puisque vous aimez ' + liste(x.univers.map(function (t) { return U[t] || t; })) + '.');
    if (x.nouveaux.length) p.push('Vous y découvririez ' + liste(x.nouveaux.map(function (s) { return minus(sNom(s)); })) + '.');
    return p.join(' ');
  }

  function carteChamp(x) {
    return '<div class="carte" id="fiche-' + x.id + '"><div class="ligne"><h3>' + esc(x.nom) + '</h3><span class="meta">' + pct(x.part) + ' % déjà aimé</span></div>' +
      '<div class="jauge" aria-hidden="true"><i style="width:' + pct(x.part) + '%"></i></div>' +
      '<p class="meta" style="color:var(--ink)">' + raisonsChamp(x) + '</p>' +
      '<div class="actions"><button class="btn clair petit" data-a="champ-aime" data-id="' + x.id + '">J\'ai essayé, et j\'aime</button>' +
      '<button class="btn clair petit" data-a="champ-chemin" data-id="' + x.id + '">Voir les itinéraires</button></div></div>';
  }

  // Carte du champ des possibles : vos désirs au centre, et autour d'eux ce à quoi ils vous relient.
  // Plus un point est proche du centre, plus vous aimez déjà ce qui le compose. Les points sont
  // regroupés par famille d'activités.
  function carteDuChamp(items) {
    var cx = 200, cy = 200, B = { proche: [52, 84], champ: [98, 132], un_pas: [146, 172] };
    var parF = {}, ordre = [];
    items.forEach(function (x) { if (!parF[x.famille]) { parF[x.famille] = []; ordre.push(x.famille); } parF[x.famille].push(x); });
    var pas = 2 * Math.PI / items.length, k = 0, h = '', etiq = '', sep = '';
    ordre.forEach(function (f) {
      var debut = k;
      parF[f].forEach(function (x) {
        var b = B[x.zone], lim = x.zone === 'proche' ? [0.6, 1] : x.zone === 'champ' ? [0.45, 0.6] : [0, 0.45];
        var t = Math.max(0, Math.min(1, (x.part - lim[0]) / (lim[1] - lim[0])));
        var r = b[1] - t * (b[1] - b[0]), a = -Math.PI / 2 + (k + 0.5) * pas;
        var px = cx + r * Math.cos(a), py = cy + r * Math.sin(a), sel = E.point === x.id;
        h += '<g class="pt' + (sel ? ' sel' : '') + '" data-a="point" data-id="' + x.id + '" tabindex="0" role="button" aria-label="' + esc(x.nom) + ', ' + pct(x.part) + ' % déjà aimé"><circle class="zone-clic" cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="11"/><circle class="dot ' + x.zone + '" cx="' + px.toFixed(1) + '" cy="' + py.toFixed(1) + '" r="' + (sel ? 7 : 5) + '"/><title>' + esc(x.nom) + '</title></g>';
        k++;
      });
      var a0 = -Math.PI / 2 + debut * pas, am = -Math.PI / 2 + (debut + k) / 2 * pas;
      if (ordre.length > 1) sep += '<line x1="' + (cx + 44 * Math.cos(a0)).toFixed(1) + '" y1="' + (cy + 44 * Math.sin(a0)).toFixed(1) + '" x2="' + (cx + 178 * Math.cos(a0)).toFixed(1) + '" y2="' + (cy + 178 * Math.sin(a0)).toFixed(1) + '"/>';
      var c = Math.cos(am), lx = cx + 186 * c, ly = cy + 190 * Math.sin(am) + 4;
      etiq += '<text x="' + lx.toFixed(1) + '" y="' + ly.toFixed(1) + '" text-anchor="' + (c > 0.35 ? 'start' : c < -0.35 ? 'end' : 'middle') + '">' + esc((F[f] || 'Ajouté par vous').replace(' et découvertes', '').replace('Équilibre personnel', 'Équilibre')) + '</text>';
    });
    var n = E.etat.desires.filter(function (d) { return !d.estomper; }).length;
    return '<figure class="figure"><svg class="carte-champ" viewBox="-52 -8 504 416" role="img" aria-label="Carte de votre champ des possibles : vos désirs au centre, puis ce qui est tout proche, ce qui est dans votre champ et ce qui est à un pas.">' +
      '<circle class="anneau" cx="200" cy="200" r="178"/><circle class="anneau" cx="200" cy="200" r="139"/><circle class="anneau" cx="200" cy="200" r="91"/>' +
      '<g class="sep">' + sep + '</g>' +
      '<circle class="centre" cx="200" cy="200" r="42"/><text class="centre-t" x="200" y="197" text-anchor="middle">Vos désirs</text><text class="centre-n" x="200" y="212" text-anchor="middle">' + n + '</text>' +
      '<g class="familles">' + etiq + '</g>' + h + '</svg>' +
      '<figcaption><span class="leg"><i class="dot proche"></i>tout proche</span><span class="leg"><i class="dot champ"></i>dans votre champ</span><span class="leg"><i class="dot un_pas"></i>à un pas</span><br>Plus un point est près du centre, plus vous aimez déjà ce qui le compose. Touchez un point pour voir ce qu\'il représente.</figcaption></figure>';
  }

  function vueChamp() {
    var c = E.etat.champ, h = '<h1>Mon champ des possibles</h1><p class="intro">Voici ce à quoi vos désirs actuels vous relient déjà, même si vous ne l\'avez pas encore découvert. Ce champ se transforme chaque fois que vos désirs changent.</p>' + msg();
    if (!E.etat.desires.length) return h + '<p class="vide">Ajoutez d\'abord quelques désirs pour voir apparaître votre champ des possibles.</p>';
    var proches = c.champ.filter(function (x) { return x.zone === 'proche'; }), dans = c.champ.filter(function (x) { return x.zone !== 'proche'; });
    if (!c.champ.length && !c.unPas.length) return h + '<p class="vide">Rien n\'apparaît encore. Ajoutez d\'autres désirs, ou précisez ce que vous aimez dans ceux que vous avez indiqués.</p>';
    var tous = c.champ.concat(c.unPas);
    var sel = tous.filter(function (x) { return x.id === E.point; })[0];
    h += carteDuChamp(tous) + '<div id="fiche-point" aria-live="polite">' + (sel ? carteChamp(sel).replace('id="fiche-' + sel.id + '"', 'id="fiche-sel"') : '') + '</div>';
    if (proches.length) h += '<h2>Tout proche de vous</h2>' + proches.map(carteChamp).join('');
    if (dans.length) h += '<h2>Dans votre champ des possibles</h2>' + dans.map(carteChamp).join('');
    if (c.unPas.length) h += '<h2>À un pas de votre champ</h2><p class="aide">Vous y avez déjà une accroche, mais l\'essentiel resterait à découvrir.</p>' + c.unPas.map(carteChamp).join('');
    return h;
  }

  // ── Intelligences contextuelles ──

  function vueIntelligences() {
    var I = E.etat.intelligences, h = '<h1>Mes intelligences contextuelles</h1><p class="intro">Une intelligence contextuelle est celle que l\'on possède dans un domaine précis. Indiquez votre niveau dans chacune, de 1 (très faible) à 5 (très forte). Tant que vous n\'avez rien indiqué, la plateforme s\'appuie sur ce que vos désirs et le temps que vous y passez laissent supposer.</p>' + msg();
    h += '<h2>Ce que vous gagneriez à développer</h2>';
    if (!I.gains.length) h += '<p class="vide">' + (I.domaines.some(function (d) { return d.niveau != null; }) ? 'Rien ne ressort pour l\'instant. Il faut au moins une intelligence forte et une intelligence faible qui pourrait la nourrir.' : 'Renseignez vos intelligences ci-dessous, ou ajoutez quelques désirs.') + '</p>';
    I.gains.forEach(function (g) {
      h += '<div class="carte"><div class="ligne"><h3>L\'intelligence ' + esc(g.nom) + '</h3><span class="meta">aujourd\'hui ' + niveau(g.niveau) + '</span></div><p class="meta">' + esc(g.desc) + '.</p>' +
        g.nourrit.map(function (n) { return '<p class="nourrit"><span class="fleche" aria-hidden="true">→</span> Elle nourrirait votre intelligence <strong>' + esc(n.nom) + '</strong>, où vous êtes déjà à l\'aise. ' + esc(n.raison) + '</p>'; }).join('');
      if (g.pistes.length) h += '<p class="aide" style="margin:.7rem 0 .2rem">Des désirs qui y mènent :</p><ul class="pistes">' + g.pistes.map(function (x) {
        return '<li><span><strong>' + esc(x.nom) + '</strong> <span class="meta">' + (x.dansChamp ? 'déjà dans votre champ des possibles' : pct(x.part) + ' % déjà aimé') + '</span></span> <button class="btn clair petit" data-a="champ-chemin" data-id="' + x.id + '">Voir les itinéraires</button></li>'; }).join('') + '</ul>';
      h += '</div>';
    });
    h += '<h2>Votre niveau dans chaque intelligence</h2>';
    I.domaines.forEach(function (d) {
      var b = '';
      for (var i = 1; i <= 5; i++) b += '<button class="cran" data-a="niveau" data-id="' + d.id + '" data-v="' + i + '" aria-pressed="' + (d.declare === i) + '" aria-label="' + NIVEAUX[i - 1] + '">' + i + '</button>';
      var etat = d.declare != null ? 'Vous l\'estimez ' + NIVEAUX[d.declare - 1] + '.' : d.deduit != null ? 'Non renseignée.' : 'Non renseignée.';
      var sup = d.deduit != null ? ' D\'après vos désirs, elle serait ' + niveau(d.deduit) + (d.via.length && d.deduit >= 0.25 ? ' (' + liste(d.via.map(esc)) + ')' : '') + '.' : '';
      h += '<div class="carte intel"><h3>Intelligence ' + esc(d.nom) + '</h3><p class="meta">' + esc(d.desc) + '.</p>' +
        '<div class="jauge double" aria-hidden="true">' + (d.deduit != null ? '<i class="deduit" style="width:' + pct(d.deduit) + '%"></i>' : '') + (d.declare != null ? '<i style="width:' + pct((d.declare - 1) / 4 || 0.03) + '%"></i>' : '') + '</div>' +
        '<div class="crans" role="group" aria-label="Votre niveau">' + b + '</div><p class="meta">' + etat + sup + '</p></div>';
    });
    h += '<p class="aide">La barre pleine correspond à ce que vous déclarez, la barre claire à ce que vos désirs laissent supposer. Touchez de nouveau un chiffre pour retirer votre réponse.</p>';
    return h;
  }

  var STATUTS = { a_faire: 'À faire', en_cours: 'En cours', aime: 'J\'aime maintenant' };

  function couper(nom) {
    var mots = nom.split(' '), l = [''];
    mots.forEach(function (m) { var c = l[l.length - 1]; if ((c + ' ' + m).trim().length <= 17 || !c) l[l.length - 1] = (c + ' ' + m).trim(); else l.push(m); });
    if (l.length > 2) { l = l.slice(0, 2); l[1] = l[1].slice(0, 15) + '…'; }
    return l;
  }

  // Carte des itinéraires : le point de départ en haut, le désir visé en bas, et entre les deux
  // un tracé par itinéraire. L'itinéraire choisi est mis en avant.
  function carteItineraires(p) {
    var R = p.routes, n = R.length, X = n === 1 ? [180] : n === 2 ? [96, 264] : [62, 180, 298];
    var M = Math.max.apply(null, R.map(function (r) { return r.etapes.length - (p.atteint ? 1 : 0); }));
    var H = 86 + M * 66 + (p.atteint ? 44 : 0), yFin = H - 40;
    function trace(pts) {
      var d = 'M' + pts[0][0] + ' ' + pts[0][1];
      for (var i = 1; i < pts.length; i++) { var a = pts[i - 1], b = pts[i], m = (a[1] + b[1]) / 2; d += ' C' + a[0] + ' ' + m + ' ' + b[0] + ' ' + m + ' ' + b[0] + ' ' + b[1]; }
      return d;
    }
    function texte(x, y, nom, cls) { return '<text class="' + (cls || '') + '" x="' + x + '" y="' + y + '" text-anchor="middle">' + couper(nom).map(function (l, i) { return '<tspan x="' + x + '" dy="' + (i ? 12 : 0) + '">' + esc(l) + '</tspan>'; }).join('') + '</text>'; }
    var fond = '', devant = '';
    R.forEach(function (r, k) {
      var et = p.atteint ? r.etapes.slice(0, -1) : r.etapes, pts = [[180, 30]], g = '';
      et.forEach(function (e, i) { pts.push([X[k], 92 + i * 66]); });
      if (p.atteint) pts.push([180, yFin]);
      g += '<path class="trace" d="' + trace(pts) + '"/>';
      et.forEach(function (e, i) { g += '<circle class="noeud' + (e.statut === 'aime' ? ' aime' : '') + '" cx="' + X[k] + '" cy="' + (92 + i * 66) + '" r="7"/>' + texte(X[k], 92 + i * 66 + 21, e.nom); });
      g = '<g class="iti' + (k === p.choisi ? ' choisi' : '') + '" data-a="choix" data-p="' + p.id + '" data-i="' + k + '">' + g + '</g>';
      if (k === p.choisi) devant = g; else fond += g;
    });
    return '<figure class="figure"><svg class="carte-iti" viewBox="0 0 360 ' + H + '" role="img" aria-label="Carte des itinéraires vers ' + esc(p.cible.nom) + '">' + fond + devant +
      '<circle class="depart" cx="180" cy="30" r="8"/>' + texte(180, 14, 'Aujourd\'hui', 'borne') +
      (p.atteint ? '<circle class="arrivee" cx="180" cy="' + yFin + '" r="9"/>' + texte(180, yFin + 24, p.cible.nom, 'borne') : '') + '</svg></figure>';
  }

  function etapeHtml(p, r, e, i) {
    var rec = r.recit && r.recit.etapes ? r.recit.etapes.filter(function (x) { return x.id === e.id; })[0] : null;
    var h = '<li class="' + (e.cible ? 'cible ' : '') + (e.statut === 'aime' ? 'aime' : '') + '"><h4>' + esc(e.nom) + '</h4>';
    var auj = e.appuis.filter(function (a) { return !a.etape; }), parE = {}, noms = [];
    e.appuis.forEach(function (a) { if (a.etape) { if (!parE[a.etape]) { parE[a.etape] = []; noms.push(a.etape); } parE[a.etape].push(a.id); } });
    if (auj.length) h += '<p>Vous y retrouveriez ' + liste(auj.slice(0, 3).map(function (a) { return minus(sNom(a.id)) + (a.via && a.via.length ? ' (comme dans ' + esc(a.via[0]) + ')' : ''); })) + '.</p>';
    noms.forEach(function (nm) { h += '<p class="pont"><span class="fleche" aria-hidden="true">↳</span> ' + (auj.length ? 'Vous y retrouveriez aussi ' : 'Vous y retrouveriez ') + liste(parE[nm].map(function (s) { return minus(sNom(s)); })) + ', que « ' + esc(nm) + ' » vous aurait fait découvrir.</p>'; });
    if (e.univers && e.univers.length) h += '<p>Vous resteriez dans un univers connu, avec ' + liste(e.univers.map(function (t) { return U[t] || t; })) + '.</p>';
    if (e.nouveaux.length) h += '<p>Vous y découvririez ' + liste(e.nouveaux.map(function (s) { return minus(sNom(s)); })) + '.</p>';
    if (rec && rec.pourquoi) h += '<div class="recit"><p>' + esc(rec.pourquoi) + '</p>' + (rec.action ? '<p><strong>Pour commencer.</strong> ' + esc(rec.action) + '</p>' : '') + (rec.signe ? '<p><strong>Pour passer à la suite.</strong> ' + esc(rec.signe) + '</p>' : '') + '</div>';
    return h + '<div class="actions" style="margin-top:.4rem">' + Object.keys(STATUTS).map(function (k) { return '<button class="puce" data-a="etape" data-p="' + p.id + '" data-i="' + i + '" data-v="' + k + '" aria-pressed="' + (e.statut === k) + '">' + STATUTS[k] + '</button>'; }).join('') + '</div></li>';
  }

  function carteChemin(p) {
    var r = p.routes[p.choisi] || { etapes: [] };
    var h = '<div class="carte"><div class="ligne"><h3>Vers : ' + esc(p.cible.nom) + '</h3><span class="meta">' + pct(p.partDepart) + ' % déjà aimé au départ</span></div>';
    if (p.dejaAime) h += '<p>Ce désir fait maintenant partie de ceux que vous avez.</p>';
    else if (p.direct) h += '<p>Ce désir est déjà dans votre champ des possibles. Il vous suffit d\'en faire l\'expérience.</p>';
    else if (!p.atteint) h += '<p class="message">Avec vos désirs actuels, je n\'ai pas trouvé d\'itinéraire complet' + (r.etapes.length ? ', seulement un début' : '') + '. Ajoutez d\'autres désirs ou précisez vos raisons, puis recalculez.</p>';
    if (p.limites && p.limites.length) h += '<p class="message">Ce désir repose beaucoup sur ' + liste(p.limites.map(function (s) { return minus(sNom(s)); })) + ', que vous avez indiqué comme ne vous correspondant pas. Il touche peut-être à une limite de votre tempérament.</p>';
    if (!p.dejaAime && !p.direct && r.etapes.length) {
      h += carteItineraires(p);
      if (p.routes.length > 1) h += '<div class="itis" role="group" aria-label="Itinéraires">' + p.routes.map(function (x, k) {
        var nb = x.etapes.length - 1;
        return '<button class="iti-btn" data-a="choix" data-p="' + p.id + '" data-i="' + k + '" aria-pressed="' + (k === p.choisi) + '"><strong>' + esc(x.etiquette) + '</strong><span>' + nb + ' étape' + (nb > 1 ? 's' : '') + ' avant d\'arriver' + (x.par ? ', par ' + esc(x.par) : '') + '</span><span>' + pct(x.familiarite) + ' % de déjà aimé en moyenne à chaque étape</span></button>'; }).join('') + '</div>';
    }
    if (r.recit && r.recit.intro) h += '<p>' + esc(r.recit.intro) + '</p>';
    if (r.etapes.length) h += '<ol class="chemin"><li class="depart"><h4>Ce que vous aimez aujourd\'hui</h4></li>' + r.etapes.map(function (e, i) { return etapeHtml(p, r, e, i); }).join('') + '</ol>';
    if (r.recit && r.recit.conclusion) h += '<p style="margin-top:.8rem">' + esc(r.recit.conclusion) + '</p>';
    h += '<div class="actions">';
    if (r.etapes.length && !r.recit && E.etat.ia) h += '<button class="btn petit" data-a="recit" data-p="' + p.id + '"' + (E.etat.quota.opus ? '' : ' disabled') + '>Faire rédiger cet itinéraire par l\'IA</button>';
    h += '<button class="btn clair petit" data-a="recalcul" data-p="' + p.id + '">Recalculer</button><button class="btn clair petit" data-a="suppr-chemin" data-p="' + p.id + '">Supprimer</button></div></div>';
    return h;
  }

  function vueChemins() {
    var e = E.etat, h = '<h1>Mes itinéraires de désir</h1><p class="intro">Choisissez un désir que vous aimeriez avoir. La plateforme cherche plusieurs itinéraires pour y arriver. Chaque étape a quelque chose en commun avec ce que vous aimez déjà, et vous fait découvrir un peu de ce qui vous manque pour la suivante.</p>' + msg();
    h += '<form id="f-chemin" class="panneau"><label for="c-cible">Le désir que vous aimeriez avoir</label><input id="c-cible" type="text" list="activites" maxlength="80" placeholder="Par exemple : les échecs" required>' +
      '<div class="actions"><button class="btn">Chercher les itinéraires</button></div></form>';
    if (!e.chemins.length) return h + '<p class="vide">Vous n\'avez encore cherché aucun itinéraire.</p>';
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
    var o = e.orientation;
    if (o && e.desires.length >= 2) h += '<h2>La part des autres dans vos désirs</h2><p>Environ ' + pct(o.part) + ' % de ce que vous aimez passe par les autres ou par le soin du vivant' + (o.schemas.length ? ', surtout à travers ' + liste(o.schemas.slice(0, 3).map(function (s) { return minus(sNom(s)); })) : '') + '. Ce chiffre ne porte aucun jugement. Il indique seulement dans quelle direction vos désirs actuels vous emmènent.</p>';
    var est = e.desires.filter(function (d) { return d.estomper; });
    if (est.length) h += '<h2>Désirs que vous souhaitez voir s\'estomper</h2><p>' + liste(est.map(function (d) { return esc(d.nom); })) + '. Il ne s\'agit pas de revenir en arrière, mais d\'avancer dans une autre direction. Votre champ des possibles est calculé sans ' + (est.length > 1 ? 'eux' : 'lui') + ' : nourrissez les désirs qu\'il vous propose, et ' + (est.length > 1 ? 'ceux-ci seront' : 'celui-ci sera') + ' de moins en moins relié' + (est.length > 1 ? 's' : '') + ' au reste.</p>' + est.map(autreDirection).join('');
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

  var ONGLETS = [['desirs', 'Mes désirs'], ['intelligences', 'Mes intelligences'], ['champ', 'Champ des possibles'], ['chemins', 'Itinéraires'], ['comprendre', 'Comprendre'], ['compte', 'Compte']];

  function rendre() {
    var garde = {};
    [].forEach.call(app.querySelectorAll('input[id], textarea[id]'), function (el) { if (el.type !== 'password') garde[el.id] = el.value; });
    var actif = document.activeElement && document.activeElement.id;
    if (!E.email || !E.etat) app.innerHTML = vueAccueil();
    else {
      var vues = { desirs: vueDesirs, intelligences: vueIntelligences, champ: vueChamp, chemins: vueChemins, comprendre: vueComprendre, compte: vueCompte };
      app.innerHTML = '<header class="top"><div class="top-in"><span class="brand">Contrôle tes désirs</span>' +
        '<button class="menu-btn" data-a="menu" aria-expanded="' + E.menu + '" aria-controls="tabs"><svg viewBox="0 0 20 14" width="20" height="14" aria-hidden="true"><path d="M0 1h20M0 7h20M0 13h20" stroke="currentColor" stroke-width="2"/></svg><span>Menu</span></button>' +
        '<nav class="tabs' + (E.menu ? ' ouvert' : '') + '" id="tabs" aria-label="Sections">' +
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
    if (f === 'f-desir') agir('POST', '/desirs', { label: document.getElementById('d-label').value, intensite: Number(document.getElementById('d-int').value), temps: Number(document.getElementById('d-temps').value), pourquoi: document.getElementById('d-pq').value }, function () { E.vider = true; });
    if (f === 'f-chemin') agir('POST', '/chemins', { cible: document.getElementById('c-cible').value }, function () { E.vider = true; });
  });

  app.addEventListener('change', function (ev) {
    var t = ev.target;
    if (t.dataset && t.dataset.a === 'intensite') agir('PUT', '/desirs/' + t.dataset.d, { intensite: Number(t.value) });
    if (t.dataset && t.dataset.a === 'temps') agir('PUT', '/desirs/' + t.dataset.d, { temps: Number(t.value) });
  });

  app.addEventListener('click', function (ev) {
    var t = ev.target.closest('[data-a]'); if (!t || t.tagName === 'SELECT') return;
    var a = t.dataset.a, d;
    if (a === 'mode') { E.mode = E.mode === 'inscription' ? 'connexion' : 'inscription'; E.message = null; rendre(); }
    else if (a === 'onglet') { E.onglet = t.dataset.v; E.menu = false; E.message = null; rendre(); window.scrollTo(0, 0); }
    else if (a === 'menu') { E.menu = !E.menu; rendre(); }
    else if (a === 'point') { E.point = E.point === t.dataset.id ? null : t.dataset.id; rendre(); }
    else if (a === 'niveau') { var dom = E.etat.intelligences.domaines.filter(function (x) { return x.id === t.dataset.id; })[0], v = Number(t.dataset.v); agir('PUT', '/intelligences', { id: t.dataset.id, niveau: dom && dom.declare === v ? 0 : v }); }
    else if (a === 'choix') { if (Number(t.dataset.i) !== (E.etat.chemins.filter(function (x) { return x.id === t.dataset.p; })[0] || {}).choisi) agir('POST', '/chemins/' + t.dataset.p + '/choix', { index: Number(t.dataset.i) }); }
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

  app.addEventListener('keydown', function (ev) {
    if ((ev.key === 'Enter' || ev.key === ' ') && ev.target.matches && ev.target.matches('g[data-a]')) { ev.preventDefault(); ev.target.dispatchEvent(new MouseEvent('click', { bubbles: true })); }
    if (ev.key === 'Escape' && E.menu) { E.menu = false; rendre(); }
  });

  // ── Démarrage ──

  Promise.all([api('GET', '/catalogue'), api('GET', '/moi')]).then(function (r) {
    E.cat = r[0];
    (E.cat.schemas || []).forEach(function (s) { S[s.id] = s; });
    (E.cat.activites || []).forEach(function (a) { A[a.id] = a; });
    U = E.cat.univers || {}; F = E.cat.familles || {};
    if (r[1].etat) { E.email = r[1].email; E.etat = r[1].etat; }
    rendre();
  }).catch(function () { app.innerHTML = '<p class="attente">Le service est momentanément indisponible.</p>'; });
})();
