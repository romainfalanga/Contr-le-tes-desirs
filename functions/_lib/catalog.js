// Catalogue du moteur : les « schémas » (ce que l'on aime réellement dans une activité),
// les univers (football, musique…) et les activités décrites par leurs schémas.
// Tout le calcul du champ des possibles et des chemins part de ces données, sans IA.

// id | nom | description | mots-clés (pour reconnaître le schéma dans un texte libre)
const SCHEMAS_SRC = `
effort|L'effort physique|Se dépenser, sentir son corps travailler|effort,physique,dépenser,défouler,transpirer,sport,corps,muscle
endurance|L'endurance|Tenir dans la durée, aller au bout de soi|endurance,tenir,longue,durée,au bout,dépassement,dépasser
vitesse|La vitesse et les sensations|Aller vite, ressentir des sensations fortes|vitesse,vite,sensation,glisse,adrénaline rapide
adresse|L'adresse du geste|Réussir un geste précis avec son corps|adresse,geste,coordination,dextérité,habileté,technique gestuelle
risque|La prise de risque|Le danger maîtrisé, l'adrénaline|risque,danger,adrénaline,frisson,peur
nature|La nature et le plein air|Être dehors, au contact du vivant|nature,dehors,plein air,forêt,montagne,mer,extérieur,paysage
sens|Le plaisir des sens|Goûter, sentir, toucher|goût,saveur,odeur,sentir,toucher,manger,déguster,texture
calme|Le calme|S'apaiser, ralentir, se détendre|calme,détente,détendre,apaise,relax,tranquille,repos,zen,paisible
reflexion|La réflexion pure|Penser longuement, sans rien d'autre que sa tête|réfléchir,réflexion,penser,cérébral,intellectuel,cogiter
strategie|La stratégie|Construire un plan d'ensemble pour atteindre un but|stratégie,stratégique,plan,planifier,long terme
tactique|La tactique et le placement|Bien se placer, lire le jeu, s'adapter à l'adversaire|tactique,placement,lire le jeu,position,schéma de jeu
anticipation|L'anticipation|Prévoir ce qui va se passer et ce que fera l'autre|anticiper,anticipation,prévoir,deviner,coup d'avance
logique|La logique|Résoudre un problème pas à pas|logique,résoudre,problème,énigme,déduction,raisonnement
abstraction|L'abstraction|Manier des idées, des structures, des concepts|abstrait,abstraction,concept,théorie,structure,idées
analyse|L'analyse|Observer, décortiquer, comprendre pourquoi|analyser,analyse,observer,décortiquer,comprendre pourquoi,statistique
apprentissage|Le plaisir d'apprendre|Découvrir des connaissances, comprendre|apprendre,savoir,connaissance,comprendre,culture,instruire
curiosite|La découverte|Explorer, tomber sur de l'inconnu|découvrir,découverte,explorer,curiosité,curieux,nouveau,inconnu
langage|Les mots et le langage|Jouer avec la langue, bien dire|mots,langue,langage,écrire,parler,vocabulaire,style
determinisme|Tout dépend de soi|Aucun hasard : le résultat ne tient qu'à ce que l'on fait|sans hasard,pas de hasard,dépend de moi,mérite,pure
hasard|Le hasard|La chance, l'imprévu, le suspense du tirage|hasard,chance,aléatoire,surprise,loterie
progression|La progression|Devenir meilleur, sentir que l'on maîtrise de plus en plus|progresser,progrès,progression,s'améliorer,meilleur,maîtrise,niveau
competition|La compétition|Se mesurer aux autres, gagner|gagner,compétition,victoire,battre,affronter,se mesurer,classement
defi|Le défi|Se confronter à quelque chose de difficile|défi,difficile,difficulté,challenge,dur,exigeant
plan_reussi|Le plan qui réussit|Préparer quelque chose et le voir fonctionner|plan qui,ça marche,fonctionne,préparer,aboutir,résultat,réussir un projet
precision|La précision|Le soin du détail, la rigueur|précis,précision,détail,rigueur,minutie,soigné,exact
regularite|La régularité|Le rituel, le rendez-vous avec soi-même|routine,rituel,régulier,habitude,chaque jour,quotidien
collection|Compléter et collectionner|Accumuler, compléter une série, tout avoir|collection,collectionner,compléter,accumuler,série complète
controle|Maîtriser un système|Gérer, organiser, optimiser quelque chose|gérer,gestion,optimiser,organiser,contrôle,maîtriser,système
autonomie|L'autonomie|Ne dépendre que de soi, être seul maître à bord|seul,autonomie,indépendant,liberté,libre,à mon rythme
equipe|Le jeu en équipe|Réussir à plusieurs, compter les uns sur les autres|équipe,collectif,ensemble,coéquipier,à plusieurs,groupe
lien|Le lien avec les autres|Partager un moment, être avec des gens|partager,amis,convivial,rencontrer,lien,social,gens,moment ensemble
appartenance|L'appartenance|Faire partie d'une communauté, d'un club, d'une histoire commune|communauté,club,supporter,appartenir,famille,tribu,identité
aider|Aider et transmettre|Être utile à quelqu'un, donner ce que l'on sait|aider,utile,transmettre,donner,enseigner,rendre service,soutenir
mener|Mener et organiser|Entraîner les autres, décider, coordonner|diriger,mener,leader,organiser,décider,coordonner,manager
psycho|Comprendre les autres|Lire les émotions, saisir ce que les gens pensent|comprendre les gens,psychologie,émotions des autres,empathie,écouter,bluff
scene|Être vu|Se produire devant un public, être regardé|public,scène,spectacle,montrer,regardé,applaudi,reconnaissance
creation|Créer|Faire exister quelque chose qui n'existait pas|créer,création,fabriquer,inventer,construire,produire,faire moi-même
expression|S'exprimer|Dire ce que l'on ressent, mettre de soi dans ce que l'on fait|exprimer,expression,ressens,dire,personnel,extérioriser
imagination|L'imagination|Inventer des mondes, des personnages, des possibles|imaginer,imagination,imaginaire,monde,inventer,fantastique,rêver
esthetique|La beauté|Chercher ou contempler ce qui est beau, harmonieux|beau,beauté,esthétique,harmonie,élégant,joli,visuel
mains|Le travail des mains|Toucher la matière, faire de ses mains|mains,manuel,matière,toucher,bricoler,outil
improvisation|L'improvisation|Réagir dans l'instant, sans filet|improviser,improvisation,spontané,instant,imprévu
emotion|Les émotions fortes|Vibrer, trembler, exulter, être ému|émotion,vibrer,suspense,intense,frissons,ému,passion
recit|Les histoires|Suivre des personnages, vouloir connaître la suite|histoire,récit,personnage,intrigue,scénario,raconter,la suite
humour|Le rire|S'amuser, faire rire, être surpris par une chute|rire,humour,drôle,amusant,blague,fun,marrant
immersion|L'évasion|S'oublier dans un autre monde, perdre la notion du temps|évasion,évader,immersion,plonger,oublier,autre monde,déconnecter
contemplation|La contemplation|Regarder longuement, s'émerveiller|contempler,contemplation,regarder,émerveiller,admirer,observer en silence
musique|Le son et le rythme|La musique, les mélodies, le rythme|musique,rythme,mélodie,son,chanson,harmonie musicale
technique|Comprendre comment ça marche|Les mécanismes, les outils, la technologie|technique,technologie,mécanisme,comment ça marche,machine,outil,réglage
soin|Prendre soin|S'occuper d'un être vivant, le voir grandir|prendre soin,s'occuper,soigner,vivant,grandir,animal,plante
spirituel|Le sens et l'intériorité|Se recentrer, chercher du sens|sens,spirituel,intérieur,recentrer,méditer,profond,âme
`;

// Les univers relient deux activités qui portent sur la même chose (le football, la musique…),
// même lorsqu'on n'y aime pas encore les mêmes schémas.
export const THEMES = {
  football: 'le football', sportco: 'les sports collectifs', raquette: 'les sports de raquette',
  jeuvideo: 'les jeux vidéo', plateau: 'les jeux de plateau', musique: 'la musique',
  cuisine: 'la cuisine', livres: 'les livres', ecran: 'les films et les séries',
  science: 'les sciences', tech: 'la technologie', animaux: 'les animaux', art: 'les arts visuels',
  montagne: 'la montagne', eau: "l'eau", scene: 'la scène', sportmeca: 'les sports mécaniques',
};

// id | nom | famille | schémas (nom+poids 1 à 3) | univers | autres noms
const ACTIVITIES_SRC = `
football|Football|sport|effort3 equipe3 emotion2 competition2 adresse2 appartenance2 progression1|football sportco|foot,soccer,jouer au foot
analyse_foot|Analyse tactique du football|sport|tactique3 analyse3 anticipation2 progression2 appartenance1 apprentissage1|football|tactique football,tactique du foot,analyse de match
coaching|Entraîner une équipe sportive|sport|mener3 tactique3 aider2 equipe2 psycho2 plan_reussi2 appartenance1|sportco|coach,entraîneur,coacher
supporter|Suivre le sport en supporter|sport|appartenance3 emotion3 lien2 analyse1 recit1|sportco|supporter,regarder le foot,regarder le sport,matchs à la télé
stats_sport|Statistiques sportives|sport|analyse3 appartenance2 logique1 anticipation1 controle1 abstraction1|sportco|stats sport,data sport
pronostics|Ligues de pronostics entre amis|sport|anticipation2 lien2 competition2 analyse2 appartenance2 hasard1|sportco|pronos,fantasy league,mon petit gazon
basket|Basketball|sport|effort3 equipe3 adresse3 competition2 vitesse2 tactique1|sportco|basket
rugby|Rugby|sport|effort3 equipe3 emotion2 competition2 appartenance2 risque1 tactique1|sportco|
handball|Handball|sport|effort3 equipe3 adresse2 competition2 vitesse2 tactique1|sportco|hand
volley|Volley-ball|sport|equipe3 adresse2 effort2 competition2 anticipation1 lien1|sportco|volley,volleyball
tennis|Tennis|sport|effort3 adresse3 competition3 autonomie2 tactique2 progression2 anticipation1|raquette|
ping|Tennis de table|sport|adresse3 vitesse2 competition2 anticipation2 progression2|raquette|ping-pong,ping pong
badminton|Badminton|sport|adresse3 effort2 vitesse2 competition2 anticipation1 lien1|raquette|bad
padel|Padel|sport|adresse2 equipe2 effort2 competition2 lien2 tactique1|raquette|
course|Course à pied|sport|effort3 endurance3 progression2 autonomie2 regularite2 nature1 calme1||running,courir,footing,jogging
trail|Trail|sport|effort3 endurance3 nature3 defi2 autonomie2|montagne|ultra trail
velo|Cyclisme|sport|effort3 endurance3 nature2 vitesse2 progression1 technique1||vélo,vtt,cyclisme sur route
natation|Natation|sport|effort3 endurance2 calme2 regularite2 progression2 adresse1|eau|nager,piscine
musculation|Musculation|sport|effort3 progression3 regularite3 autonomie2 precision1 controle1||muscu,salle de sport,fitness
cours_co|Cours collectifs de sport|sport|effort3 musique2 lien2 regularite2 appartenance1||zumba,crossfit,cours collectif
yoga|Yoga|sport|calme3 adresse2 regularite2 spirituel2 progression1 effort1||pilates
escalade|Escalade|sport|effort3 defi3 progression3 logique2 adresse2 risque1 nature1|montagne|grimpe,bloc
alpinisme|Alpinisme|sport|nature3 defi3 risque3 endurance3 effort3 autonomie1 equipe1 contemplation1|montagne|
randonnee|Randonnée|sport|nature3 contemplation3 endurance2 calme2 curiosite2 effort2 lien1|montagne|rando,marche en montagne
ski|Ski et snowboard|sport|vitesse3 nature2 adresse2 risque2 effort2 sens1|montagne|snowboard,ski alpin
surf|Surf|sport|nature3 adresse3 vitesse2 risque2 progression2 calme1|eau|
voile|Voile|sport|nature3 technique2 anticipation2 autonomie2 equipe1 risque1|eau|bateau,voilier
kayak|Kayak et canoë|sport|nature3 effort2 calme1 risque1 adresse1|eau|canoë
plongee|Plongée|sport|nature3 contemplation3 curiosite3 calme2 risque1 technique1|eau|plongée sous-marine
skate|Skateboard|sport|adresse3 progression3 risque2 defi2 creation1 expression1 appartenance1||skate
boxe|Boxe et sports de combat|sport|effort3 competition3 anticipation2 tactique2 defi2 risque2 progression2||mma,boxe anglaise,kickboxing
arts_martiaux|Arts martiaux|sport|progression3 effort2 regularite2 precision2 adresse2 spirituel1 anticipation1||judo,karaté,aïkido,taekwondo
danse|Danse|sport|expression3 musique3 effort2 adresse2 esthetique2 scene2 lien1|musique scene|danser
golf|Golf|sport|adresse3 precision3 calme2 nature2 progression2 autonomie1||
equitation|Équitation|sport|soin3 nature2 adresse2 lien1 progression1|animaux|cheval,monter à cheval
tir_arc|Tir à l'arc|sport|precision3 adresse3 calme2 progression2 regularite1||
petanque|Pétanque|sport|lien3 adresse2 precision2 competition1 calme1||boules
orientation|Course d'orientation|sport|nature3 effort2 logique2 anticipation2 autonomie1 analyse1||
sport_meca|Conduite et sports mécaniques|sport|vitesse3 adresse2 technique2 risque2 sens1 controle1|sportmeca|karting,moto,circuit,voiture,conduire
echecs|Échecs|jeu|reflexion3 strategie3 anticipation3 determinisme3 tactique2 competition2 progression2 plan_reussi2|plateau|jeu d'échecs
go|Jeu de go|jeu|reflexion3 strategie3 determinisme3 anticipation2 progression2 contemplation1 esthetique1|plateau|go
dames|Dames|jeu|reflexion2 anticipation2 determinisme3 tactique2 competition1|plateau|jeu de dames
gestion_foot|Jeu vidéo de gestion d'équipe de football|jeu|tactique3 plan_reussi3 strategie2 controle2 anticipation2 progression1 immersion1|football jeuvideo|football manager,jeu d'entraîneur,jeu de manager
jv_foot|Jeux vidéo de football|jeu|competition2 adresse2 emotion1 tactique1 lien1|football jeuvideo|fifa,jeu de foot
jv_strategie|Jeux vidéo de stratégie|jeu|strategie3 anticipation3 plan_reussi3 tactique2 controle2 reflexion2 competition1 determinisme1|jeuvideo|jeux de stratégie,rts,strategie en temps reel,4x
jv_competitif|Jeux vidéo compétitifs en ligne|jeu|competition3 adresse2 equipe2 progression2 tactique2 vitesse2|jeuvideo|fps,moba,esport
jv_aventure|Jeux vidéo d'aventure|jeu|recit3 immersion3 curiosite2 emotion2 esthetique1|jeuvideo|jeux narratifs,jeu d'aventure
jv_rpg|Jeux de rôle vidéo|jeu|progression3 immersion3 recit2 collection2 curiosite2 strategie1|jeuvideo|rpg,jeux de rôle
jv_gestion|Jeux de gestion et de construction|jeu|controle3 creation2 strategie2 plan_reussi2 progression1 calme1|jeuvideo|city builder,jeux de gestion,simulation
jv_bac_sable|Jeux de construction libre|jeu|creation3 imagination2 curiosite2 autonomie2 calme1|jeuvideo|bac à sable,minecraft
jeux_societe|Jeux de société|jeu|lien3 strategie2 competition1 humour1 hasard1 plan_reussi1|plateau|jeu de société,jeux de plateau
jeux_cartes|Jeux de cartes|jeu|lien2 anticipation2 strategie2 hasard2 equipe1|plateau|belote,tarot,cartes
poker|Poker|jeu|hasard3 risque3 anticipation2 analyse2 psycho2 competition2 emotion2 strategie1||
jdr|Jeux de rôle sur table|jeu|imagination3 recit3 lien3 improvisation2 immersion2 strategie1|plateau|jdr,donjons et dragons
escape|Escape games|jeu|logique3 equipe3 defi2 immersion2 emotion1||escape game
puzzles|Puzzles|jeu|calme3 logique2 precision2 collection2 regularite1||puzzle
sudoku|Sudoku et grilles logiques|jeu|logique3 reflexion2 calme2 determinisme2 autonomie1||grilles logiques
mots_croises|Mots croisés|jeu|langage3 logique2 calme2 apprentissage1||mots fléchés,scrabble
casse_tete|Casse-tête et énigmes|jeu|logique3 reflexion2 defi2 autonomie1||énigmes,enigmes
rubik|Rubik's cube|jeu|logique2 adresse2 progression2 defi2 vitesse1 regularite1||speedcubing
quiz|Quiz et culture générale|jeu|apprentissage2 competition2 curiosite2 lien1 collection1||culture générale
geocaching|Chasses au trésor et géocaching|jeu|curiosite3 nature2 logique2 collection2 lien1||géocaching,chasse au trésor
romans|Lire des romans|esprit|recit3 immersion3 imagination2 langage2 calme2 emotion2|livres|lecture,lire,livres,roman
essais|Lire des essais|esprit|apprentissage3 reflexion2 analyse2 curiosite2 calme1|livres|essais,non-fiction
philosophie|Philosophie|esprit|reflexion3 abstraction2 langage2 apprentissage2 analyse2 spirituel1|livres|philo
maths|Mathématiques|esprit|abstraction3 logique3 reflexion3 determinisme2 defi2 esthetique1|science|maths
sciences|Sciences|esprit|curiosite3 apprentissage3 analyse2 abstraction2 technique1 contemplation1|science|physique,biologie,chimie
astronomie|Observer le ciel|esprit|contemplation3 curiosite3 nature2 apprentissage2 calme2 technique1|science|astronomie,étoiles
histoire|Histoire|esprit|apprentissage3 recit2 curiosite2 analyse2|livres|
langues|Apprendre des langues|esprit|langage3 apprentissage3 progression2 lien2 regularite2 curiosite1||anglais,espagnol,langue étrangère
programmation|Programmation|esprit|logique3 creation3 technique3 plan_reussi2 controle2 progression2 autonomie1 defi1|tech|coder,développement,code,informatique
donnees|Analyser des données|esprit|analyse3 logique2 controle2 technique2 plan_reussi1 abstraction1|tech|data,tableur,excel,statistiques
ecriture|Écrire de la fiction|esprit|creation3 expression3 langage3 imagination3 recit2 autonomie1|livres|écrire,écriture
journal|Tenir un journal|esprit|expression2 calme2 regularite2 langage2 spirituel1 autonomie1||journal intime,journaling
poesie|Poésie|esprit|langage3 esthetique3 expression2 emotion2 contemplation1|livres|
debat|Débattre|esprit|langage2 competition2 reflexion2 lien2 psycho1 scene1 analyse1||débat,argumenter
psychologie|Psychologie|esprit|psycho3 apprentissage2 analyse2 curiosite2 aider1|science|psycho
bourse|Investir en bourse|esprit|analyse3 anticipation2 risque2 controle2 strategie2 hasard1 apprentissage1||investissement,trading,finance
documentaires|Regarder des documentaires|esprit|apprentissage3 curiosite3 contemplation1 calme1 recit1|ecran|documentaire
genealogie|Généalogie|esprit|curiosite2 recit2 collection2 analyse2 appartenance2||
dessin|Dessin|creation|creation3 esthetique3 mains2 precision2 expression2 progression2 calme2|art|dessiner
peinture|Peinture|creation|creation3 esthetique3 expression3 calme2 mains2 sens1|art|peindre,aquarelle
photo|Photographie|creation|esthetique3 contemplation2 technique2 creation2 curiosite2 nature1|art|photographie
video|Réaliser des vidéos|creation|creation3 recit2 technique2 expression2 scene1 plan_reussi1|ecran|montage vidéo,court métrage
graphisme|Graphisme|creation|esthetique3 creation3 technique2 precision2|art|design graphique
poterie|Poterie et céramique|creation|mains3 creation3 sens2 calme2 precision2 esthetique2|art|céramique
couture|Couture|creation|mains3 creation3 precision3 esthetique2 calme1 autonomie1||coudre
tricot|Tricot et crochet|creation|mains3 calme3 regularite2 creation2 precision1||crochet,tricoter
bricolage|Bricolage|creation|mains3 technique2 plan_reussi2 autonomie2 creation2 logique1||bricoler,travaux
menuiserie|Travail du bois|creation|mains3 precision3 creation2 plan_reussi2 sens1 calme1||menuiserie,ébénisterie
maquettes|Maquettes et modélisme|creation|precision3 mains3 calme2 collection1 technique1 esthetique1||modélisme,maquette,figurines
briques|Construction en briques|creation|creation2 mains2 calme2 collection2 logique1 plan_reussi1 imagination1||lego
cuisine|Cuisine|creation|sens3 creation3 mains2 lien2 precision1 improvisation1 apprentissage1|cuisine|cuisiner
patisserie|Pâtisserie|creation|precision3 sens3 mains2 creation2 esthetique2 lien1 plan_reussi1|cuisine|pâtisser,gâteaux
jardinage|Jardinage|creation|nature3 soin3 calme2 regularite2 mains2 contemplation1 plan_reussi1||jardin,potager,plantes
decoration|Décoration et aménagement|creation|esthetique3 creation2 controle1 mains1 plan_reussi1|art|déco
calligraphie|Calligraphie|creation|precision3 esthetique3 calme3 mains2 regularite1 langage1|art|
origami|Origami|creation|precision3 mains2 calme2 esthetique2 logique1||
electronique|Électronique et robotique|creation|technique3 logique2 mains2 creation2 plan_reussi2 curiosite2|tech|arduino,robotique,impression 3d
mecanique|Mécanique|creation|technique3 mains3 plan_reussi2 logique1 autonomie1|sportmeca|réparer des voitures,réparer des motos
mode|Mode et style|creation|esthetique3 expression3 scene1 creation1 collection1||vêtements,fringues
drone|Pilotage de drones|creation|technique2 adresse2 controle2 esthetique1 nature1 curiosite1|tech|drone
ecouter_musique|Écouter de la musique|musique|musique3 emotion2 immersion2 calme1 esthetique1|musique|musique
instrument|Jouer d'un instrument|musique|musique3 progression3 adresse2 regularite2 expression2 mains1 precision1|musique|guitare,piano,batterie,violon
chant|Chanter|musique|musique3 expression3 emotion2 scene1 lien1|musique|chant,karaoké
chorale|Chanter en chorale|musique|musique3 equipe3 lien2 appartenance2 esthetique1|musique|chœur
composition|Composer de la musique|musique|musique3 creation3 expression2 technique1 imagination1|musique|composer
mao|Production musicale|musique|musique3 technique3 creation3 controle1|musique tech|mao,beatmaking,dj
concerts|Aller à des concerts|musique|musique3 emotion3 lien2 appartenance2 immersion1|musique scene|concert,festival
theatre|Faire du théâtre|scene|scene3 expression3 recit2 equipe2 emotion2 langage1|scene|théâtre
impro|Théâtre d'improvisation|scene|improvisation3 scene3 humour3 equipe2 lien2 expression2 risque1|scene|impro
humour|Regarder des humoristes|scene|humour3 langage1 lien1 emotion1|scene ecran|stand-up,sketchs
magie|Magie et prestidigitation|scene|adresse3 scene2 progression2 precision2 psycho1 regularite1|scene|tours de magie
parole|Prendre la parole en public|scene|scene3 langage3 defi2 expression2 risque1|scene|éloquence,discours
contenu|Créer du contenu en ligne|scene|scene3 creation2 expression2 technique1 regularite1 lien1|tech|youtube,streaming,podcast
cinema|Cinéma|recit|recit3 immersion3 emotion2 esthetique2 analyse1|ecran|films,film
series|Séries|recit|recit3 immersion3 emotion2 regularite1 lien1|ecran|série
bd|Bandes dessinées et mangas|recit|recit3 esthetique2 immersion2 imagination2 collection1|livres art|bd,manga,mangas,comics,animes
imaginaire|Science-fiction et fantasy|recit|imagination3 recit3 immersion3 curiosite1 abstraction1|livres ecran|sf,fantasy,science-fiction
polars|Enquêtes et romans policiers|recit|recit3 logique2 emotion2 anticipation2 analyse1|livres ecran|polar,policier,thriller
musees|Musées et expositions|recit|esthetique3 contemplation3 apprentissage2 curiosite2 calme1|art|musée,expo
voyage|Voyager|recit|curiosite3 lien2 apprentissage2 nature1 immersion1 autonomie1 emotion1 sens1||voyages,voyager
restaurants|Découvrir des restaurants|recit|sens3 curiosite2 lien2 esthetique1|cuisine|restaurant,gastronomie
oenologie|Œnologie|recit|sens3 apprentissage2 analyse2 collection1 lien1|cuisine|vin,dégustation
camping|Camping et bivouac|nature|nature3 autonomie3 calme2 lien1 mains1|montagne|bivouac
oiseaux|Observer les oiseaux|nature|nature3 contemplation3 collection2 calme2 analyse1 apprentissage1|animaux|ornithologie
animaux|S'occuper d'animaux|nature|soin3 lien2 regularite2 calme1 nature1|animaux|chien,chat,animal
aquariophilie|Aquariophilie|nature|soin3 esthetique2 calme2 controle2 regularite2 technique1|animaux eau|aquarium
cueillette|Cueillette|nature|nature3 curiosite2 apprentissage2 collection1 sens1 calme1||champignons,plantes sauvages
peche|Pêche|nature|calme3 nature3 contemplation2 anticipation1 hasard1 autonomie1|eau|pêcher
marche|Marcher|nature|calme3 contemplation2 nature1 regularite1 curiosite1||promenade,balade,se promener
benevolat|Bénévolat|social|aider3 lien3 appartenance2 equipe1 spirituel1||association,humanitaire
enseigner|Enseigner et transmettre|social|aider3 langage2 lien2 apprentissage2 psycho2 scene1||enseignement,donner des cours,tutorat
ecoute|Écouter et conseiller ses proches|social|psycho3 aider3 lien3 calme1||écouter les autres,conseiller
amis|Sorties entre amis|social|lien3 humour2 emotion1 appartenance1||soirées,sortir,apéro
famille|Temps en famille|social|lien3 soin2 appartenance2 calme1||famille,enfants
organiser|Organiser des événements|social|mener3 plan_reussi3 lien2 controle2 anticipation2||événementiel,organiser des soirées
entreprendre|Entreprendre|social|creation3 plan_reussi3 autonomie3 mener2 risque2 strategie2 defi2 progression1||entrepreneuriat,monter un projet,business
animer|Animer une équipe|social|mener3 equipe3 psycho2 aider2 strategie1||management,manager
engagement|Engagement associatif ou politique|social|appartenance2 aider2 mener2 langage1 analyse1 strategie1 spirituel1||politique,militantisme
collaboratif|Contribuer à des projets collaboratifs en ligne|social|aider2 apprentissage2 precision2 appartenance2 langage1|tech|wikipédia,open source
meditation|Méditation|bien-etre|calme3 spirituel3 regularite2 contemplation2 autonomie1||méditer,pleine conscience
spiritualite|Spiritualité|bien-etre|spirituel3 appartenance2 contemplation2 regularite1 lien1||religion,prière,foi
rangement|Ranger et organiser|bien-etre|controle3 calme2 precision2 plan_reussi1 regularite1||rangement,organisation,minimalisme
collection|Collectionner|bien-etre|collection3 curiosite2 apprentissage1 precision1 appartenance1||collections,timbres,cartes à collectionner
brocante|Chiner|bien-etre|curiosite3 collection2 hasard2 esthetique1 lien1||brocantes,vide-greniers,seconde main
`;

function parseSchemas() {
  const out = {};
  for (const line of SCHEMAS_SRC.trim().split('\n')) {
    const [id, nom, desc, mots] = line.split('|');
    out[id] = { id, nom, desc, mots: mots.split(',').map(s => s.trim()).filter(Boolean) };
  }
  return out;
}

export const SCHEMAS = parseSchemas();

export const FAMILLES = {
  sport: 'Sport et corps', jeu: 'Jeux', esprit: 'Esprit', creation: 'Création', musique: 'Musique',
  scene: 'Scène', recit: 'Récits et découvertes', nature: 'Nature', social: 'Avec les autres',
  'bien-etre': 'Équilibre personnel', perso: 'Ajouté par vous',
};

export function parseWeights(str) {
  const w = {};
  for (const tok of str.trim().split(/\s+/)) {
    const m = tok.match(/^([a-z_]+)([123])$/);
    if (!m || !SCHEMAS[m[1]]) throw new Error('schéma inconnu : ' + tok);
    w[m[1]] = Number(m[2]);
  }
  return w;
}

function parseActivities() {
  const out = {};
  for (const line of ACTIVITIES_SRC.trim().split('\n')) {
    const [id, nom, famille, sch, themes, alias] = line.split('|');
    if (out[id]) throw new Error('doublon : ' + id);
    const th = (themes || '').trim().split(/\s+/).filter(Boolean);
    for (const t of th) if (!THEMES[t]) throw new Error('univers inconnu : ' + t);
    out[id] = {
      id, nom, famille, w: parseWeights(sch), themes: th,
      alias: (alias || '').split(',').map(s => s.trim()).filter(Boolean),
    };
  }
  return out;
}

export const ACTIVITIES = parseActivities();
