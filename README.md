# Contrôle tes désirs

Plateforme qui met en pratique la théorie de l'évolution des désirs exposée dans
[L'intelligence et le mal](https://lintelligenceetlemal.netlify.app/#emotions-et-desirs) :
comprendre pourquoi l'on aime ce que l'on aime, voir son champ des possibles de désirs, et tracer un
chemin vers un désir que l'on voudrait avoir.

## Principe

- On aime une activité pour certains **schémas** qu'on y trouve (progresser, anticiper, créer…).
- Deux désirs sont reliés lorsqu'ils partagent des schémas ou un univers.
- Le **champ des possibles** contient ce à quoi les désirs actuels relient déjà la personne.
- Un **chemin de désir** est une suite d'étapes. Chaque étape a quelque chose en commun avec ce que
  la personne aime déjà, et lui fait découvrir de nouveaux schémas, jusqu'au désir visé.

Presque tout est calculé sans IA (`functions/_lib/engine.js`, à partir du catalogue
`functions/_lib/catalog.js`). L'IA n'intervient que pour :

- ranger dans les schémas un goût absent du catalogue, et lire les raisons écrites librement (Sonnet) ;
- mettre en mots un chemin ou un portrait déjà calculés (Opus).

## Organisation

- `public/` : l'interface (HTML, CSS, JavaScript, sans étape de construction).
- `functions/api/[[route]].js` : l'API (comptes, désirs, champ, chemins).
- `functions/_lib/` : catalogue, moteur, stockage, appels à l'IA.
- `test/engine.test.mjs` : vérifie le moteur, dont l'exemple du football aux échecs (`npm test`).

## Hébergement

Cloudflare Pages, relié à ce dépôt : chaque envoi sur `main` publie le site.
Les données sont dans un espace KV (liaison `KV`). La clé OpenRouter se règle dans Cloudflare comme
secret nommé `OPENROUTER_API_KEY` (Pages > controle-tes-desirs > Paramètres > Variables et secrets).
Sans cette clé, la plateforme fonctionne avec le seul catalogue.

Site : https://controle-tes-desirs.pages.dev

## Intelligences contextuelles et itinéraires

- **Intelligences contextuelles** : quatorze domaines, chacun décrit par les schémas que l'on y exerce. La personne déclare son niveau (1 à 5). À défaut, le moteur le suppose d'après ses désirs et le temps qu'elle y passe. Une table de synergies indique ce que développer une intelligence apporterait à une autre, déjà forte, et le moteur propose les désirs qui y mènent.
- **Itinéraires** : la recherche en faisceau garde jusqu'à trois itinéraires nettement différents vers le même désir. Chaque étape indique les schémas déjà aimés et ceux qu'une étape précédente a fait découvrir.
- **Carte du champ des possibles** et **carte des itinéraires** : dessinées en SVG côté navigateur à partir de l'état renvoyé par l'API.
- **Changer de direction** : pour un désir à estomper, le moteur propose ce qui porte une partie des mêmes schémas.
