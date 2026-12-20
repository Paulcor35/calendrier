/* ============================================================
   CONTENU DU CALENDRIER — c'est le seul fichier à modifier !
   ============================================================ */
 
const CONFIG = {
  titre: "Calendrier de l'Avent",
  sousTitre: "Une petite surprise chaque jour, rien que pour toi",
  pied: "Fait avec ❤️",
  annee: 2026,

  // Heure d'ouverture des portes : 0 = minuit, 8 = 8 h du matin (heure de l'appareil)
  heureOuverture: 8,
 
  // "strict" : une porte ne s'ouvre qu'à partir de sa date (1er au 24 décembre)
  // "libre"  : toutes les portes sont ouvrables tout de suite (pratique pour tester)
  mode: "strict",
 
  // true : les portes sont disposées dans le désordre (comme un vrai calendrier)
  melanger: false,
};
 
/* Pour chaque jour :
   - titre   : petit titre (facultatif)
   - message : ton message (les retours à la ligne sont conservés)
   - image   : chemin vers une image dans le dossier images/ (facultatif)
   - alt     : description de l'image pour l'accessibilité (facultatif)
   - plus    : bouton facultatif qui ouvre une 2e pop-up, sous la forme
               plus: { bouton: "En découvrir plus", titre: "...", message: "..." }
   - surprise : bouton facultatif « Générer la surprise » : attente, puis image bonus,
               message et bouton de téléchargement. Voir le jour 8 pour un exemple.
   - choix   : liste d'options à choisir (ex. restaurants) puis envoi du choix par
               message. Voir le jour 10 pour un exemple.
   - devinette : zone de réponse : si la réponse est bonne, une pop-up « Bravo » s'affiche
               avec une nouvelle image. Voir le jour 11 pour un exemple.
   - report  : animation « sortie reportée » (ancienne date barrée, tampon, nouvelle date).
               Voir le jour 20 pour un exemple.
   - roue    : roue de la chance qui s'arrête toujours sur la même destination, puis affiche
               une phrase au hasard. Voir le jour 21 pour un exemple.
   - sandwich : composer un sandwich (ingrédients à choisir, couches animées, ticket de caisse
               qui s'imprime, envoi de la commande). Voir le jour 22 pour un exemple.
 
   Si l'image est absente ou introuvable, seul le texte s'affiche. */
 
const JOURS = {
  1: {
    titre: "Un petit massage offert 💆",
    message: "Pour bien commencer décembre : un massage rien que pour toi, à utiliser dès ce soir ! Détente garantie, mains chaudes comprises.",
    image: "images/jour-01.jpg",
  },
  2: {
    titre: "Petit mot doux",
    message: "Le meilleur moment de ma journée, c'est quand je pense à toi. Autant dire que je passe de très bonnes journées.",
    image: "images/jour-02.jpg",
  },
  3: {
    titre: "Pour toi",
    message: "Que penses tu de ma nouvelle déco de salle de bain ? (PS : Tout ne se partage pas avec Yaëlle, on a dit !)",
    image: "images/jour-03.jpg",
    // Bouton facultatif : n'apparaît que sur les jours qui ont un bloc "plus".
    plus: {
      bouton: "En découvrir plus 😏",
      titre: "HUMMMMM",
      message: "Je vois tu es une petite coquine enfaite 😂😂😂",
    },
  },
  4: {
    titre: "Ma plus belle surprise",
    message: "Tu es la plus belle surprise de mon année, et pourtant je suis officiellement diplômé (j'étais un peu attaqué sur cette photo 😅).",
    image: "images/jour-04.jpg",
  },
  5: {
    titre: "Activité créative 🎨",
    message: "Demain, on fait une activité créative tous les deux. Prévois ton âme d'artiste.",
    image: "images/jour-05.jpg",
  },
  6: {
    titre: "Bon pour un matcha 🍵",
    message: "Ce bon est valable aujourd'hui uniquement : un matcha offert, à déguster sans modération.",
    image: "images/jour-06.jpg",
  },
  7: {
    titre: "Pour toi",
    message: "Avec toi, même un lundi matin a un petit goût de vacances. Surtout quand je sais que j'ai cette photo dans ma galerie !",
    image: "images/jour-07.jpg",
  },
  8: {
    titre: "Tuto : Comment ne pas doser",
    message: "Moi et mon pote qui matons la meuf trop fraîche qui ouvre sa nouvelle case du jour : « Oh, c'est toi ! »",
    image: "images/jour-08.jpg",
    // Surprise facultative : bouton, attente, image bonus + message, téléchargement.
    surprise: {
      bouton: "Générer la surprise",
      attente: "Génération de ta surprise…",
      delai: 3000, // durée d'attente en millisecondes (3000 = 3 secondes)
      image: "images/bonus-08.jpg",
      alt: "Image bonus du jour 8",
      message: "Surprise ! Voici ton image bonus 🎁 (à remplacer par ton message).",
      boutonTelecharger: "Télécharger l'image",
      nomFichier: "surprise.jpg",
    },
  },
  9: {
    titre: "Dîner en amoureux 🕯️",
    message: "Ce soir, rendez-vous chez toi : dîner en amoureux, préparé par mes soins. Menu surprise, tablier obligatoire (pour moi).",
    image: "images/jour-09.jpg",
  },
  10: {
    titre: "Déjà dix !",
    message: "Dix portes ouvertes, et je ne me lasse toujours pas de toi. Demain soir, c'est restaurant : à toi de choisir où on va 👇",
    image: "images/jour-10.jpg",
    // Choix dans une liste : elle choisit, puis envoie son choix par message.
    choix: {
      intro: "Où veux-tu aller demain soir ?",
      options: [
        { nom: "Crêperie La Rozell", description: "Crêperie préférée de Aurel !" },
        { nom: "Mono pizza napolitaine", description: "Restaurant italien avec de très belles pizzas !" },
        { nom: "Ikimasho", description: "Restaurant japonais avec une ambiance typique !" },
        { nom: "Sipario", description: "Restaurant italien avec des plats plus typiques !" },
      ],
      boutonValider: "Valider mon choix",
      confirmation: "Super choix : {choix} ! Plus qu'à me le dire 💌",
      boutonEnvoyer: "Envoyer mon choix",
      // Envoi du choix. Laisse numero vide pour qu'elle choisisse elle-même le destinataire
      // (menu de partage du téléphone). Sinon : numero: "+33612345678", canal: "sms" ou "whatsapp".
      envoi: {
        canal: "sms",
        numero: "",
        message: "Mon choix pour demain soir : {choix} 🍽️",
      },
    },
  },
  11: {
    titre: "Devinette : Cadeau à la clée",
    message: "Je suis née pour imiter ce qui existait avant moi,\nJe transforme sans détruire,\nJe me vide sans jamais me renverser,\nEt pour me redonner vie, deux ressources sont nécessaires.\n Qui suis-je ?\n\nRéponse à découvrir demain…",
    image: "images/jour-11.jpg",
    // Zone de réponse : si la réponse est bonne, une pop-up « Bravo » s'affiche avec une image.
    devinette: {
      // Réponses acceptées (majuscules, accents, articles et petites fautes de frappe sont tolérés).
      // Ajoute des variantes si besoin, par exemple ["bougie", "bougie parfumée"].
      reponses: ["CE", "ce", "cigarette électronique", "cigarette electronique", "puff", "puf"],
      tolerance: 0, // nombre de fautes de frappe acceptées (0 = réponse exacte)
      placeholder: "Ta réponse…",
      boutonValider: "Valider",
      erreur: "Ce n'est pas ça… essaie encore 🤔",
      boutonRevoir: "Revoir mon bravo 🎉",
      bravo: {
        titre: "Bravo ! 🎉",
        message: "Plutot puff goût paff du coup !",
        image: "images/bravo-11.jpg",
        alt: "Image de félicitations",
      },
    },
  },
  12: {
    titre: "Soirée Miss France !! 👑",
    message: "Ce soir, on s'installe devant Miss France : plaid, grignotages et commentaires sans pitié. Jury officiel : nous deux.",
    image: "images/jour-12.jpg",
  },
  13: {
    titre: "Atelier pâtisserie 🧁",
    message: "Aujourd'hui, on met les mains à la pâte : pâtisserie sans four (t'as capté 😉). Farine et gourmandise au programme.",
    image: "images/jour-13.jpg",
  },
  14: {
    titre: "L'étoile du sapin",
    message: "Si l'amour était un sapin, tu serais l'étoile tout en haut : celle qui illumine tout autour d'elle.",
    image: "images/jour-14.jpg",
  },
  15: {
    titre: "Ma chanson préférée",
    message: "Ton rire est ma chanson de Noël préférée. Et la bonne nouvelle, c'est qu'on peut l'écouter toute l'année.",
    image: "images/jour-15.jpg",
  },
  16: {
    titre: "Une devinette",
    message: "Je n'ai pas de voix, pourtant je dis « je pense à toi ».\nJe n'ai pas de parfum de marque, pourtant tu me sentiras de loin.\nJe fais plaisir sans un bruit.\nQui suis-je ?\n\nRéponse à découvrir aujourd'hui…",
    image: "images/jour-16.jpg",
  },
  17: {
    titre: "Running à deux 🏃‍♀️",
    message: "Bon pour une sortie course à pied ensemble. J'avoue, ce n'est pas vraiment un cadeau… mais il faudra bien éliminer la case du 19 😉",
    image: "images/jour-17.jpg",
  },
  18: {
    titre: "Illuminations au Thabor ✨",
    message: "Ce soir, balade au Thabor pour admirer les illuminations. Prends ton écharpe, je prends ta main.",
    image: "images/jour-18.jpg",
    plus: {
      bouton: "Cliques !",
      titre: "Vasy toi tu es médium ?",
      message: "Heureusement pour moi tu ne trouveras jamais ton cadeau de Noël avant le 24 😏.\n Bonne journée petit coeur j'ai hâte de te retrouver ❤️❤️❤️",
    },
  },
  19: {
    titre: "Liste d'envies pour 2027",
    message: "Liste 3 choses que tu voudrais que l'on fasse ensemble en 2027, et on se les partagera quand on se retrouvera !",
    image: "images/jour-19.jpg",
  },
  20: {
    titre: "Balade au marché de Noël de Vannes 🎄",
    message: "J'avais prévu qu'on aille se balader au marché de Noël de Vannes aujourd'hui… mais ce ne sera pas possible. Regarde 👇",
    image: "images/gif-20.gif",
    // Animation de report : date barrée, tampon « Reporté », puis nouvelle date.
    report: {
      dateAvant: "Dimanche 20 décembre",
      avant: "Marché de Noël de Vannes",
      tampon: "Reporté",
      dateApres: "Dimanche 3 janvier",
      apres: "Marché de Noël de Vannes 🎄",
      note: "Ce n'est que partie remise 💛",
    },
    devinette: {
      reponses: ["pourmimilaplusbelle"],
      tolerance: 0,
      placeholder: "Mot de passe :",
      boutonValider: "Valider",
      erreur: "Apprends à lire 😅",
      boutonRevoir: "Revoir le billet",
      bravo: {
        titre: "Ticket Les Luminéales du Thabor",
        message: "Balade prévu le 2 janvier à 19h30",
        image: "images/ticket.gif",
        alt: "Ticket",
        // Bouton de téléchargement (facultatif) : le fichier PDF est à déposer dans le dossier documents/
        telechargement: {
          bouton: "Télécharger le billet (PDF)",
          fichier: "documents/ticket-lumineales.pdf",
          nomFichier: "Ticket Lumineales du Thabor.pdf", // évite les accents dans ce nom
        },
      },
    },
  },
  21: {
    titre: "Un week-end en amoureux 💕",
    message: "Bon pour un week-end rien que tous les deux. Plus qu'à trouver la destination… laisse la roue décider 🎡",
    image: "images/gif-21.gif",
    // Roue de la chance : tourne au clic sur le bouton central et s'arrête TOUJOURS sur la part « resultat ».
    roue: {
      bouton: "Tourner",
      boutonRejouer: "Encore",
      resultat: "Bretagne", // nom de la part sur laquelle la roue s'arrête à chaque fois
      texteResultat: "Destination : {nom} {emoji}",
      duree: 5000, // durée de rotation en millisecondes
      tours: 5, // nombre de tours complets avant l'arrêt
      // 6 parts égales : change l'ordre, les noms ou les emojis comme tu veux
      parts: [
        { nom: "La Réunion", emoji: "🌴" },
        { nom: "La Réunion", emoji: "🌴" },
        { nom: "La Réunion", emoji: "🌴" },
        { nom: "La Réunion", emoji: "🌴" },
        { nom: "Bretagne", emoji: "🌊" },
        { nom: "La Réunion", emoji: "🌴" },
      ],
      // Une phrase est tirée au hasard après chaque tour (jamais deux fois la même d'affilée)
      messages: [
        "La Bretagne, c'est top tu sais 😏",
        "Le destin fait bien les choses ✨",
        "Décidément, la Bretagne, ça vous gagne !",
        "La roue a parlé : on ne discute pas avec le destin 🎡",
        "Coïncidence ? Je ne crois pas… 😏",
        "La Réunion attendra : cette fois, la Bretagne a gagné !",
        "Pas de palmiers, mais des embruns et de la tendresse 🌬️",
        "Galettes, crêpes et câlins : le programme est lancé 🥞",
        "Toi, moi, la Bretagne : le trio parfait 💕",
        "Un week-end breton, ça ne se refuse pas 🌊",
      ],
    },
  },
  22: {
    titre: "Joe and the Juice maison 🥤",
    message: "Aujourd'hui, je t'ouvre mon snack bar : Joe and the Juice, version maison. Compose ton sandwich à la carte, service garanti 🥪",
    image: "images/jour-22.jpg",
    // Sandwich à composer : elle choisit ses ingrédients, les couches s'empilent, puis un ticket de caisse s'imprime.
    sandwich: {
      intro: "Compose ton sandwich : choisis de 2 à 4 ingrédients 👇",
      min: 2, // nombre minimum d'ingrédients
      max: 4, // nombre maximum d'ingrédients
      // Ingrédients proposés (exemples à adapter à ce que tu prépares vraiment) :
      // nom, emoji, couleur de la couche dans le sandwich
      ingredients: [
        { nom: "Thon", emoji: "🐟", couleur: "#f2a7a0" },
        { nom: "Avocat", emoji: "🥑", couleur: "#9ccc65" },
        { nom: "Tomate", emoji: "🍅", couleur: "#e5483c" },
        { nom: "Pesto", emoji: "🌿", couleur: "#7cc576" },
      ],
      boutonValider: "Préparer mon sandwich 🥪",
      boutonEnvoyer: "Envoyer ma commande",
      boutonRefaire: "Refaire mon sandwich",
      // Ticket de caisse qui s'imprime avec les ingrédients choisis
      ticket: {
        titre: "Snack bar maison 🥪",
        prixIngredient: "1 bisou", // prix de chaque ingrédient
        lignes: [
          { texte: "Service", prix: "1 câlin" },
          { texte: "Pain", prix: "offert" },
        ],
        total: { texte: "TOTAL", prix: "0 € · offert 💕" },
        pied: "Fait avec amour, à très vite !",
      },
      // Envoi de la commande. numero vide : elle choisit elle-même le destinataire
      // (menu de partage du téléphone). Sinon : numero: "+33612345678", canal: "sms" ou "whatsapp".
      envoi: {
        canal: "sms",
        numero: "",
        message: "Ma commande : un sandwich {ingredients} 🥪",
      },
    },
  },
  23: {
    titre: "Le plus beau cadeau",
    message: "Noël approche, mais mon plus beau cadeau, je l’ai déjà.",
    image: "images/jour-23.jpg",
    alt: "Nous deux",
    courrier: {
      titre: "Un message du pôle Nord",
      intro: "J’ai reçu un message assez inattendu ce matin… Apparemment, il ne m’était pas destiné.",
      video: "videos/jour-23.mp4",
      chute: "C’est toi. ❤️",
    },
  },
  24: {
    titre: "Surprise !!",
    message: "Bon pour un petit cadeau à recevoir aujourd'hui. Ne cherche pas, c'est déjà bien caché. Plus qu'à me demander où !",
    image: "",
  },
};