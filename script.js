(() => {
  "use strict";

  const params = new URLSearchParams(location.search);
  const MOIS = "décembre";
  // Le mode strict conserve les sauvegardes déjà présentes sur l’appareil.
  const modeLibre = CONFIG.mode === "libre";
  const CLE_STOCKAGE = `calendrier-avent-${CONFIG.annee}` + (modeLibre ? "-essai" : "");

  /* ---------- Date du jour (avec ?date=AAAA-MM-JJ pour tester) ---------- */
  function aujourdhui() {
    const test = params.get("date");
    if (test && /^\d{4}-\d{2}-\d{2}$/.test(test)) {
      const [a, m, j] = test.split("-").map(Number);
      return new Date(a, m - 1, j, 23, 59); // ?date= : toute la journée est considérée écoulée
    }
    return new Date();
  }

  // Heure d'ouverture des portes (0 = minuit, 8 = 8 h du matin)
  const HEURE_OUVERTURE = Number.isFinite(CONFIG.heureOuverture) ? CONFIG.heureOuverture : 0;

  function estDeverrouillee(jour) {
    if (modeLibre) return true;
    if (jour === 24) return horloge() >= veille;
    return aujourdhui() >= new Date(CONFIG.annee, 11, jour, HEURE_OUVERTURE, 0);
  }

  /* ---------- Mémorisation des portes ouvertes ---------- */
  function lireOuvertes() {
    try {
      return new Set(JSON.parse(localStorage.getItem(CLE_STOCKAGE) || "[]"));
    } catch (e) {
      return new Set();
    }
  }

  function sauverOuvertes(set) {
    try {
      localStorage.setItem(CLE_STOCKAGE, JSON.stringify([...set]));
    } catch (e) { /* stockage indisponible : on ignore */ }
  }

  const ouvertes = lireOuvertes();

  /* ---------- Éléments ---------- */
  const grille = document.getElementById("grille");
  const fenetre = document.getElementById("fenetre");
  const elJour = document.getElementById("fenetre-jour");
  const elTitre = document.getElementById("fenetre-titre");
  const elMessage = document.getElementById("fenetre-message");
  const elFigure = document.getElementById("fenetre-figure");
  const elImage = document.getElementById("fenetre-image");
  const toast = document.getElementById("toast");
  const boutonPlus = document.getElementById("bouton-plus");
  const fenetrePlus = document.getElementById("fenetre-plus");
  const plusTitre = document.getElementById("plus-titre");
  const plusMessage = document.getElementById("plus-message");
  let contenuPlus = null;

  const zoneSurprise = document.getElementById("zone-surprise");
  const boutonSurprise = document.getElementById("bouton-surprise");
  const attenteSurprise = document.getElementById("surprise-attente");
  const attenteTexte = document.getElementById("surprise-attente-texte");
  const resultatSurprise = document.getElementById("surprise-resultat");
  const figureSurprise = document.getElementById("surprise-figure");
  const imageSurprise = document.getElementById("surprise-image");
  const messageSurprise = document.getElementById("surprise-message");
  const lienTelecharger = document.getElementById("surprise-telecharger");
  let contenuSurprise = null;
  let minuterieSurprise = null;

  const zoneChoix = document.getElementById("zone-choix");
  const choixIntro = document.getElementById("choix-intro");
  const choixListe = document.getElementById("choix-liste");
  const choixValider = document.getElementById("choix-valider");
  const choixConfirmation = document.getElementById("choix-confirmation");
  const choixRecap = document.getElementById("choix-recap");
  const choixEnvoyer = document.getElementById("choix-envoyer");
  const choixModifier = document.getElementById("choix-modifier");
  let contenuChoix = null;
  let jourChoix = null;
  let selection = null;

  /* ---------- Textes généraux ---------- */
  document.title = CONFIG.titre;
  document.getElementById("titre").textContent = CONFIG.titre;
  document.getElementById("sous-titre").textContent = CONFIG.sousTitre || "";
  document.getElementById("pied").textContent = CONFIG.pied || "";

  /* ---------- Ordre des portes (mélange stable, facultatif) ---------- */
  function ordreDesJours() {
    const jours = Array.from({ length: 24 }, (_, i) => i + 1);
    if (!CONFIG.melanger) return jours;
    let graine = CONFIG.annee;
    const alea = () => {
      graine = (graine * 1664525 + 1013904223) % 4294967296;
      return graine / 4294967296;
    };
    for (let i = jours.length - 1; i > 0; i--) {
      const j = Math.floor(alea() * (i + 1));
      [jours[i], jours[j]] = [jours[j], jours[i]];
    }
    return jours;
  }

  /* ---------- Grille ---------- */
  function majPorte(bouton, jour) {
    const deverrouillee = estDeverrouillee(jour);
    const ouverte = ouvertes.has(jour) && deverrouillee;
    bouton.classList.toggle("verrouillee", !deverrouillee);
    bouton.classList.toggle("ouverte", ouverte);
    bouton.classList.toggle("disponible", deverrouillee && !ouverte);
    bouton.setAttribute(
      "aria-label",
      !deverrouillee
        ? `Jour ${jour}, pas encore disponible`
        : ouverte
        ? `Jour ${jour}, déjà ouvert`
        : `Jour ${jour}, à ouvrir`
    );
  }

  const portes = new Map();

  /* CHASSE DU 24 — personnalisation et médias */
  const veille = Date.UTC(CONFIG.annee, 11, 24, 22, 59); // 23 h 59 à Paris en décembre
  const horloge = () => Date.now();
  const missions = [
    {
      titre: "Une première mise en jambes", code: "VANILLE",
      papier: "Dans la cuisine, au dessus de l'endroit ou tu mets tes bouteilles vides.",
      indice: "Bravo Sherlock ! Direction la pièce où tu prends le temps de te préparer… Même si, entre nous, tu n’en as pas vraiment besoin. Quelque chose de gourmand s’est glissé parmi tes produits de beauté.",
      cachette: "Dans le placard du bas de la salle de bain au fond, cherche le paquet n° 1.",
      succes: "Te voilà en possession d’une poudre verte parfaitement légale.\nIl te reste encore deux cadeaux à découvrir ❤️",
      cadeau: "Un matcha à la vanille"
    },
    {
      titre: "L’art de la préparation", code: "CEREMONIE",
      papier: "Dans la salle de bain, sous ton sac à linge salle.",
      indice: "Rends-toi à l’endroit où tu passes tes nuits et où tu pourrais aussi passer une bonne partie de tes journées. Il va falloir te mettre à quatre pattes… Promis, ce n’est pas un monstre !",
      cachette: "Regarde sous le lit, de mon côté. C’est le paquet n° 2.",
      succes: "Le bol, le fouet, le tamis… Tu as maintenant tout ce qu’il faut. Je me porte volontaire pour la première dégustation !\n\nIl reste un cadeau. Celui-là est un peu différent. ❤️",
      cadeau: "Le coffret cérémonie"
    },
    {
      titre: "Une dernière surprise", code: "NOUS",
      papier: "Sous ta chaudière mimi !",
      indice: "Retourne là où tout a commencé ce soir. Là où on prépare de bonnes choses, où on partage des moments et où j’espère qu’on se créera encore beaucoup de souvenirs. Prends ton temps pour ouvrir ce dernier cadeau. ❤️",
      cachette: "Dans la cuisine, au dessus de ton placard à nourriture, cherche un petit sac. Ouvre-le et lis la lettre jusqu’au bout.",
      succes: "Tu as retrouvé les trois cadeaux. Merci d’avoir joué le jeu jusqu’au bout. ❤️",
      cadeau: "Le petit sac"
    }
  ];
  const cleJeu = CLE_STOCKAGE + "-chasse-v1";
  const nuit = document.createElement("dialog");
  nuit.id = "reveillon";
  nuit.setAttribute("aria-labelledby", "titre24");
  document.body.appendChild(nuit);
  let etape = 0, lecture = -1, delai, tic, memoire = true;
  try {
    const n = Number(localStorage.getItem(cleJeu));
    if (Number.isInteger(n) && n >= 0 && n <= 7) etape = n;
    localStorage.setItem(cleJeu, String(etape));
  } catch { memoire = false; }

  // 0 introduction, 1/3/5 recherches, 2/4/6 réussites, 7 conclusion.
  const courant = () => lecture >= 0 ? lecture : etape;
  function avancer(n) {
    if (lecture >= 0) lecture = n === 7 ? -1 : n;
    else {
      etape = n;
      try { localStorage.setItem(cleJeu, String(n)); } catch { memoire = false; }
    }
    pageJeu();
  }
  function viderJeu() {
    clearTimeout(delai);
    clearTimeout(tic);
    const v = nuit.querySelector("video");
    if (v) { v.pause(); v.removeAttribute("src"); v.load(); }
    nuit.replaceChildren();
  }
  nuit.addEventListener("close", () => {
    if (!nuit.open) { viderJeu(); lecture = -1; }
  });
  const noeud = (parent, tag, classe, texte) => {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texte !== undefined) e.textContent = texte;
    parent.appendChild(e);
    return e;
  };
  function action(parent, texte, clic, discret = false) {
    const b = noeud(parent, "button", discret ? "lien-discret" : "bouton-plus", texte);
    b.type = "button";
    b.addEventListener("click", clic);
    return b;
  }
  function carteJeu(titre, rubrique, sombre = false) {
    viderJeu();
    const carte = noeud(nuit, "article", "carte chasse24" + (sombre ? " ciel24" : ""));
    const fermer = action(carte, "×", () => nuit.close());
    fermer.className = "fermer";
    fermer.setAttribute("aria-label", "Fermer");
    noeud(carte, "p", "carte-jour", rubrique);
    const h = noeud(carte, "h2", "", titre);
    h.id = "titre24";
    h.tabIndex = -1;
    if (!nuit.open) nuit.showModal();
    h.focus({preventScroll:true});
    return carte;
  }
  function attente24() {
    const carte = carteJeu("Patience, petite curieuse…", "24 décembre  ✦  Le réveillon", true);
    noeud(carte, "div", "paquet24", "🎁");
    noeud(carte, "p", "", "Tu pensais vraiment que la dernière case serait aussi facile à ouvrir que les autres ?");
    const compteur = noeud(carte, "div", "chrono24");
    compteur.setAttribute("role", "timer");
    const phrase = noeud(carte, "p", "", "Rendez-vous le 24 décembre à 23 h 59, heure de Paris.\nPromis, l’attente en vaut la peine. ❤️");
    function actualiser() {
      if (!nuit.open || !carte.isConnected) return;
      const s = Math.ceil((veille - horloge()) / 1000);
      if (s <= 0) {
        majPorte(portes.get(24), 24);
        compteur.textContent = "C’est l’heure !";
        phrase.textContent = "Ta dernière surprise est prête.";
        action(carte, "Déballer mon cadeau", () => {
          nuit.close();
          cliquer(24, portes.get(24));
        }).focus();
        return;
      }
      const deux = v => String(v).padStart(2, "0");
      compteur.textContent = (s >= 86400 ? Math.floor(s/86400)+" j  " : "") +
        deux(Math.floor(s/3600)%24)+" h "+deux(Math.floor(s/60)%60)+" min "+deux(s%60)+" s";
      tic = setTimeout(actualiser, Math.min(1000, veille - horloge()));
    }
    actualiser();
  }
  function surveiller24() {
    majPorte(portes.get(24),24);
    if (horloge() < veille) setTimeout(surveiller24, Math.min(60000, Math.max(50, veille-horloge())));
  }


  function video24(carte, nom, titre, remplacement) {
    const bloc = noeud(carte, "div", "media24");
    const film = noeud(bloc, "video");
    film.controls = film.playsInline = true;
    film.preload = "metadata";
    film.setAttribute("aria-label", titre);
    film.addEventListener("error", () => {
      if (!bloc.isConnected || !film.hasAttribute("src")) return;
      film.hidden = true;
      noeud(bloc, "p", "secours24", remplacement);
    }, {once:true});
    film.src = "videos/jour-24-" + nom + ".mp4";
  }
  function progression(carte, valides) {
    const barre = noeud(carte, "div", "piste24");
    barre.setAttribute("aria-hidden", "true");
    missions.forEach((m,i) => {
      const etat = i < valides ? "trouve24" : i === valides ? "actif24" : "attend24";
      const caseJeu = noeud(barre, "div", etat);
      noeud(caseJeu, "span", "", i < valides ? ["🍵","🥣","💌"][i] : i === valides ? "🎁" : "🔒");
      noeud(caseJeu, "small", "", i < valides ? "Trouvé" : "N° "+(i+1));
    });
    noeud(carte, "p", "bilan24", valides+" / 3 "+(valides === 1 ? "cadeau retrouvé" : "cadeaux retrouvés"));
  }
  function aide24(carte, question, reponse) {
    const details = noeud(carte, "details");
    noeud(details, "summary", "", question);
    noeud(details, "p", "", reponse);
    return details;
  }
  function code24(texte) {
    return texte.normalize("NFD").replace(/[\u0300-\u036f\s]/g,"").toUpperCase();
  }
  function mission24(carte, i, m) {
    progression(carte, i);
    video24(carte, "mission-"+(i+1), "Cachette du Post-it n° "+(i+1), "La vidéo joue à cache-cache… Ouvre le premier indice un peu plus bas.");
    noeud(carte, "p", "", "Retrouve le Post-it de la vidéo, puis suis son énigme. " +
      (i === 2 ? "Prends le temps de lire la lettre avant de revenir ici. ❤️" : "Le code est sur ton paquet."));
    const form = noeud(carte, "form");
    const label = noeud(form, "label", "", "Code secret du cadeau n° "+(i+1));
    label.htmlFor = "code24";
    const champ = noeud(form, "input");
    champ.id = "code24";
    champ.autocomplete = "off";
    champ.spellcheck = false;
    champ.maxLength = 60;
    champ.placeholder = "Ton mot secret";
    const retour = noeud(form, "div", "retour24");
    retour.setAttribute("role", "status");
    const ok = noeud(form, "button", "bouton-plus", "Valider mon code");
    ok.type = "submit";
    let essais = 0;
    form.addEventListener("submit", e => {
      e.preventDefault();
      if (code24(champ.value) === code24(m.code)) { avancer(2*i+2); return; }
      retour.textContent = ["Mes lutins ne connaissent pas ce mot… Réessaie !","Presque, Sherlock ! Vérifie les lettres du code.","Un petit coup de pouce ? Les indices sont juste en dessous."][essais++ % 3];
      champ.select();
    });
    aide24(carte, "Je ne trouve pas le Post-it", m.papier);
    aide24(carte, "Relire l’énigme", m.indice);
    aide24(carte, "Où est caché le cadeau ?", m.cachette);
    const secours = aide24(carte, "J’ai le cadeau, mais le code manque", "Si l’étiquette s’est perdue, voici le mot à saisir.");
    aide24(secours, "Afficher le code de secours", m.code);
  }
  function conclusion24() {
    const carte = carteJeu("La dernière case", "24 décembre  ✦  3 cadeaux retrouvés", true);
    const phrases = ["24 jours…","24 petites surprises…","3 cadeaux cachés…","Et une lettre pour toi…"];
    const ligne = noeud(carte,"p","phrase24");
    ligne.setAttribute("aria-live","polite");
    let i = 0;
    function suite() {
      if (!carte.isConnected || !nuit.open) return;
      if (i < phrases.length && !mouvementReduit()) {
        ligne.replaceChildren();
        noeud(ligne,"span","",phrases[i++]);
        delai = setTimeout(suite, 1850);
        return;
      }
      ligne.remove();
      carte.querySelector("h2").textContent = "Joyeux Noël Aurélie ❤️";
      const photo = noeud(carte, "img", "photo24");
      photo.alt = "Aurélie et Paul";
      photo.hidden = true;
      photo.onload = () => { photo.hidden = false; };
      photo.src = "images/jour-24.jpg";
      noeud(carte,"p","signature24","La dernière case de ce calendrier, mais peut-être le début d’une très belle histoire…\n\nPaul");
      action(carte,"Revoir l’aventure", () => { lecture = 0; pageJeu(); });
      pluieDeCoeurs(carte);
    }
    suite();
  }
  function pageJeu() {
    const n = courant();
    if (n === 7) return conclusion24();
    const i = Math.floor((n-1)/2), m = missions[i];
    const carte = carteJeu(n === 0 ? "Opération Noël" : n%2 ? m.titre : m.cadeau,
      n === 0 ? "24 décembre  ✦  La dernière mission" : "Mission "+(i+1)+" sur 3", i === 2);
    if (!memoire) noeud(carte,"p","secours24","La sauvegarde est indisponible. Garde cette page ouverte.");
    if (!n) {
      video24(carte, "intro", "Paul présente la chasse au trésor", "Bonsoir Aurélie ! J’ai profité de mon passage pour cacher trois surprises dans ton appartement. À toi de jouer, petite détective !");
      noeud(carte, "p", "", "Trois vidéos, trois Post-it, trois cadeaux. Suis les indices dans l’ordre et entre le code de chaque cadeau pour découvrir la suite. Pas de triche, je te connais…");
      progression(carte, 0);
      action(carte, "Commencer l’aventure", () => avancer(1));
    } else if (n%2) mission24(carte, i, m);
    else {
      progression(carte, i+1);
      const paquet = noeud(carte, "div", "gain24");
      noeud(paquet, "span", "", ["🍵","🥣","💌"][i]);
      noeud(paquet, "b", "", "🎁");
      noeud(carte, "p", "", m.succes);
      action(carte, ["Continuer l’aventure","Découvrir la dernière mission","Terminer la chasse"][i], () => avancer(n+1));
      pluieDeCoeurs(carte);
    }
    if (lecture >= 0) action(carte, "Retour à la conclusion", () => avancer(7), true);
  }


  ordreDesJours().forEach((jour) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "porte";
    b.textContent = jour;
    b.setAttribute("role", "listitem");
    b.addEventListener("click", () => cliquer(jour, b));
    majPorte(b, jour);
    portes.set(jour, b);
    grille.appendChild(b);
  });

  if (modeLibre) {
    // Réinitialise uniquement la chasse d’essai, pas les autres cases.
    action(document.querySelector(".pied"), "Réinitialiser le test du 24", () => {
      lecture = -1;
      etape = 0;
      ouvertes.delete(24);
      sauverOuvertes(ouvertes);
      try { localStorage.setItem(cleJeu, "0"); } catch { memoire = false; }
      majPorte(portes.get(24), 24);
      afficherToast("Test réinitialisé. Ouvre la case 24 pour recommencer.");
    });
  } else {
    surveiller24();
  }
  window.addEventListener("pageshow", () => majPorte(portes.get(24),24));

  /* ---------- Interactions ---------- */
  function afficherToast(texte) {
    toast.textContent = texte;
    toast.classList.add("visible");
    clearTimeout(afficherToast.t);
    afficherToast.t = setTimeout(() => toast.classList.remove("visible"), 2600);
  }

  function cliquer(jour, bouton) {
    if (!estDeverrouillee(jour)) {
      if (jour === 24) return attente24();
      bouton.classList.remove("secousse");
      void bouton.offsetWidth; // relance l'animation
      bouton.classList.add("secousse");
      const heure = HEURE_OUVERTURE > 0 ? ` à ${HEURE_OUVERTURE} h` : "";
      afficherToast(`Patience… cette porte s'ouvrira le ${jour} ${MOIS}${heure} 🎄`);
      return;
    }
    const reveler = () => {
      if (jour === 24) pageJeu();
      else ouvrir(jour);
      ouvertes.add(jour);
      sauverOuvertes(ouvertes);
      majPorte(bouton, jour);
    };
    if (jour === 24) deballer(bouton, reveler);
    else reveler();
  }

  /* 24 décembre – animation indépendante du contenu de la carte. */
  function deballer(porte, reveler) {
    const scene = document.createElement("dialog");
    if (mouvementReduit() || !scene.showModal) return reveler();
    const depart = porte.getBoundingClientRect();
    scene.setAttribute("aria-label", "Ouverture du cadeau du 24 décembre");
    scene.style.cssText = "width:min(54vw,34vh,248px);aspect-ratio:1;overflow:visible";
    scene.innerHTML = `
      <svg aria-hidden="true" viewBox="0 0 120 120" style="display:block;width:100%;overflow:visible;pointer-events:none">
        <defs>
        <linearGradient id="noel24-or"><stop stop-color="#b66a16"/><stop offset=".18" stop-color="#f8cc69"/><stop offset=".37" stop-color="#fff5c3"/><stop offset=".72" stop-color="#e7a639"/><stop offset=".94" stop-color="#ffdc77"/><stop offset="1" stop-color="#ac5c17"/></linearGradient>
        <linearGradient id="noel24-pli" x2=".28" y2="1"><stop stop-color="#fff7c0"/><stop offset=".45" stop-color="#fbd073"/><stop offset="1" stop-color="#b4630e"/></linearGradient>
        <path id="noel24-etoile" d="M0 -7Q.8 -.8 6 0Q.8 .8 0 7Q-.8 .8 -6 0Q-.8 -.8 0 -7" fill="#ffea9b"/>
        <g id="noel24-boucle" stroke="#8a4218" stroke-width=".8">
        <path fill="url(#noel24-pli)" d="M60 26Q47 27 35 44L33 36L24 36Q36 24 56 21Z"/>
        <path fill="url(#noel24-pli)" d="M61 24C47 8 34 3 31 16C25 36 42 31 61 24Z"/>
        <path fill="#9b5118" d="M55 24C42 18 32 19 33 25Q36 32 55 24"/>
        <path fill="none" stroke="#fff1ac" d="M32 17Q36 1 56 21"/>
        </g>
        <linearGradient id="noel24-papier" x2=".7" y2="1"><stop stop-color="#df2546"/><stop offset="1" stop-color="#800d24"/></linearGradient>
        <radialGradient id="noel24-feu"><stop stop-color="#fff"/><stop offset=".24" stop-color="#fff5c3"/><stop offset="1" stop-color="#ffab23" stop-opacity="0"/></radialGradient></defs><g data-piece="lueur"><circle r="82" fill="url(#noel24-feu)"/></g>
        <g data-piece="bas"><rect x="3" y="26" width="114" height="93" rx="8" fill="url(#noel24-papier)" stroke="#ffdc77"/>
        <rect x="7" y="30" width="106" height="85" rx="6" fill="none" stroke="#fdd881"/>
        <g fill="#fff3ba">
        <circle cx="23" cy="48" r="1.3"/><circle cx="99" cy="37" r="1.3"/><circle cx="86" cy="103" r="1.4"/><circle cx="30" cy="97" r="1.5"/><circle cx="14" cy="90" r="1"/><circle cx="104" cy="109" r="1"/>
        </g>
        <use href="#noel24-etoile" x="103" y="51"/><use href="#noel24-etoile" x="98" y="90"/><use href="#noel24-etoile" x="20" y="103"/>
        <path d="M5 30H115" stroke="#fff1ba" stroke-width="3"/></g>
        <g data-piece="haut"><rect x="0" y="0" width="120" height="30" rx="6" fill="url(#noel24-papier)" stroke="#ffdc77"/><rect x="4" y="4" width="112" height="22" rx="4" fill="none" stroke="#ffdc77"/><use href="#noel24-etoile" x="16" y="15"/><use href="#noel24-etoile" x="104" y="15"/></g>
        <g data-piece="bande"><path fill="url(#noel24-or)" d="M52 0h16v120H52z"/></g>
        <g data-piece="lienG"><rect x="61" y="0" width="14" height="60" transform="rotate(90 60 60)" fill="url(#noel24-or)"/></g>
        <g data-piece="lienD"><rect x="61" y="60" width="14" height="60" transform="rotate(90 60 60)" fill="url(#noel24-or)"/></g>
        <g data-piece="medaille"><circle cx="60" cy="70" r="35" fill="#240e20" opacity=".42"/>
        <circle cx="60" cy="68" r="35" fill="url(#noel24-pli)"/>
        <circle cx="60" cy="68" r="32" fill="#75112b"/>
        <circle cx="60" cy="68" r="29" fill="none" stroke="#fdd881" stroke-dasharray="1 3"/>
        <text x="60" y="80" text-anchor="middle" fill="#fff3c9" font-family="Georgia,serif" font-weight="bold" font-size="35">24</text></g>
        <g data-piece="boucleG"><use href="#noel24-boucle"/></g>
        <g data-piece="boucleD"><use href="#noel24-boucle" transform="translate(120 0) scale(-1 1)"/></g>
        <g data-piece="centre"><rect x="53" y="18" width="14" height="13" rx="4" fill="url(#noel24-or)" stroke="#974410"/>
        </g>
        
      </svg>`;
    document.body.appendChild(scene);
    const svg = scene.querySelector("svg");
    const parties = {};
    svg.querySelectorAll("[data-piece]").forEach(n => { parties[n.dataset.piece] = n; });
    const etoiles = Array.from({length: 32}, (_, i) => {
      const n = document.createElementNS("http://www.w3.org/2000/svg", "path");
      n.setAttribute("d", i % 5 ? "M0 -6Q.7 -.6 5 0Q.7 .6 0 6Q-.7 .6 -5 0Q-.7 -.6 0 -6" :
        "M0 5C-11 -2 -4 -8 0 -4C4 -8 11 -2 0 5");
      n.setAttribute("fill", i % 5 ? (i % 2 ? "#fff6ce" : "#ffd16a") : "#ff7881");
      svg.appendChild(n);
      return n;
    });
    let trame, fini = false;
    function terminer(afficher) {
      if (fini) return;
      fini = true;
      cancelAnimationFrame(trame);
      scene.close();
      scene.remove();
      if (afficher) reveler();
    }
    scene.addEventListener("cancel", e => { e.preventDefault(); terminer(false); });
    scene.addEventListener("close", () => terminer(false));
    scene.showModal();
    const cible = svg.getBoundingClientRect();
    const dx = depart.left + depart.width / 2 - cible.left - cible.width / 2;
    const dy = depart.top + depart.height / 2 - cible.top - cible.height / 2;
    const ratio = depart.width / (cible.width || 1);
    const debut = performance.now();

    function dessiner(temps) {
      const t = temps - debut;
      const phase = (debut, duree) => Math.min(1, Math.max(0, (t - debut) / duree));
      const doux = x => x * x * (3 - 2 * x);
      const arrivee = doux(phase(0, 620));
      const reste = 1 - arrivee;
      const sortie = doux(phase(2370, 400));
      const zoom = (ratio * reste + arrivee + .085 * Math.sin(arrivee * Math.PI)) * (1 - .12 * sortie);
      svg.style.transform = `translate(${dx*reste}px,${dy*reste}px) scale(${zoom})`;
      svg.style.opacity = 1 - sortie;
      const noeud = doux(phase(670, 610));
      const ruban = doux(phase(970, 580));
      const lever = 1 - (1 - phase(1520, 800)) ** 3;
      const piece = (nom, tr, op = 1) => {
        parties[nom].setAttribute("transform", tr);
        parties[nom].setAttribute("opacity", op);
      };
      for (const sens of [-1, 1]) {
        const cote = sens < 0 ? "G" : "D";
        piece("boucle"+cote, `translate(${sens*68*noeud} ${36*noeud*noeud-17*noeud}) rotate(${sens*76*noeud} 60 24)`, 1-noeud**3);
        piece("lien"+cote, `translate(${sens*80*ruban} ${45*ruban*ruban}) rotate(${sens*45*ruban} 60 68)`, 1-ruban**3);
      }
      piece("centre", `translate(60 24) scale(${1-noeud}) translate(-60 -24)`);
      piece("bande", `translate(60 120) scale(${1-ruban} 1) translate(-60 -120)`);
      piece("medaille", `translate(0 ${22*lever})`);
      piece("bas", `translate(0 ${22*lever})`);
      piece("haut", `translate(${26*lever} ${-84*lever+4*Math.sin(noeud*Math.PI)}) rotate(${lever*24} 60 25)`, 1-doux(phase(1850,440)));
      piece("lueur", `translate(60 36) scale(${lever*1.35})`, lever*(1-phase(1990,630)));
      etoiles.forEach((n, i) => {
        const p = phase(1540+(i*83)%310, 930);
        const x = 60 + (i*37%137-68)*1.8*p;
        const y = 33 - (146+i*23%145)*p + 203*p*p;
        const taille = Math.sin(Math.PI*p)*(.46+(i%7)*.105);
        n.setAttribute("transform", `translate(${x} ${y}) rotate(${i%5 ? 165*p : x/3-20}) scale(${taille})`);
      });
      if (t >= 2770) terminer(true);
      else trame = requestAnimationFrame(dessiner);
    }
    dessiner(debut);
  }

  function ouvrir(jour) {
    const contenu = JOURS[jour] || {};
    elJour.textContent = `${jour} ${MOIS}`;
    elTitre.textContent = contenu.titre || `Jour ${jour}`;
    elMessage.textContent = contenu.message || "";

    if (contenu.image && !contenu.courrier) {
      elFigure.hidden = false;
      elImage.alt = contenu.alt || contenu.titre || "";
      elImage.onerror = () => { elFigure.hidden = true; };
      elImage.src = contenu.image;
    } else {
      elFigure.hidden = true;
      elImage.removeAttribute("src");
    }

    // Bouton facultatif "En découvrir plus" (uniquement si le jour a un bloc "plus")
    contenuPlus = contenu.plus || null;
    if (contenuPlus) {
      boutonPlus.textContent = contenuPlus.bouton || "En découvrir plus";
      boutonPlus.hidden = false;
    } else {
      boutonPlus.hidden = true;
    }

    preparerReport(contenu.report);
    preparerRoue(contenu.roue, jour);
    preparerSandwich(contenu.sandwich, jour);
    preparerSurprise(contenu.surprise);
    preparerChoix(contenu.choix, jour);
    preparerDevinette(contenu.devinette, jour);
    preparerAnnonce(contenu.annonce);
    preparerCourrier(contenu);

    if (typeof fenetre.showModal === "function") fenetre.showModal();
    else fenetre.setAttribute("open", "");
  }

  /* ---------- Lettre du pôle Nord ---------- */
  const courrier = document.getElementById("courrier");
  const lettre = document.getElementById("lettre");
  const liaison = document.getElementById("liaison");
  const projection = document.getElementById("projection");
  const film = document.getElementById("film");
  const infoFilm = document.getElementById("info-film");
  const suiteFilm = document.getElementById("suite-film");
  const souvenir = document.getElementById("souvenir");
  const revoir = document.getElementById("revoir");
  let envoiNoel = null;
  let transitionLettre;

  function fermerCourrier() {
    clearTimeout(transitionLettre);
    envoiNoel = null;
    courrier.hidden = true;
    lettre.classList.remove("deplie");
    lettre.disabled = false;
    liaison.hidden = projection.hidden = souvenir.hidden = true;
    souvenir.querySelectorAll(".roue-coeur-vole").forEach(n => n.remove());
    if (film.hasAttribute("src")) {
      film.pause();
      film.removeAttribute("src");
      film.load();
    }
  }

  function preparerCourrier(contenu) {
    fermerCourrier();
    if (!contenu.courrier) return;
    envoiNoel = contenu;
    courrier.hidden = lettre.hidden = false;
    elMessage.textContent = contenu.courrier.intro;
    elTitre.textContent = contenu.courrier.titre;
    souvenir.querySelector("p").textContent = contenu.message;
    souvenir.querySelector("strong").textContent = contenu.courrier.chute;
    const photo = souvenir.querySelector("img");
    photo.parentElement.hidden = true;
    photo.onload = () => { photo.parentElement.hidden = false; };
    photo.onerror = () => { photo.parentElement.hidden = true; };
    photo.alt = contenu.alt || "Nous deux";
    if (contenu.image) photo.src = contenu.image;
    else photo.removeAttribute("src");
  }

  function etapeCourrier(titre, texte, cible) {
    elTitre.textContent = titre;
    elMessage.textContent = texte;
    fenetre.querySelector(".carte").scrollTop = 0;
    cible.focus({ preventScroll: true });
  }

  function projeter() {
    if (!envoiNoel || !fenetre.open) return;
    const c = envoiNoel.courrier;
    lettre.hidden = liaison.hidden = souvenir.hidden = true;
    projection.hidden = film.hidden = false;
    infoFilm.textContent = "Monte un peu le son et appuie sur lecture ♫";
    etapeCourrier(c.titre, "", film);
    film.src = c.video;
    film.load();
  }

  lettre.addEventListener("click", () => {
    lettre.disabled = true;
    lettre.classList.add("deplie");
    liaison.hidden = false;
    transitionLettre = setTimeout(projeter, mouvementReduit() ? 0 : 2100);
  });

  film.addEventListener("error", () => {
    if (!envoiNoel || projection.hidden || !film.error) return;
    film.hidden = true;
    infoFilm.textContent = "La vidéo n’a pas pu arriver jusqu’ici… Mais il reste un petit mot pour toi 💌";
    suiteFilm.focus({ preventScroll: true });
  });
  film.addEventListener("playing", () => { infoFilm.textContent = ""; });

  function revelerSouvenir() {
    if (!envoiNoel || projection.hidden || !fenetre.open) return;
    film.pause();
    projection.hidden = true;
    souvenir.hidden = false;
    etapeCourrier(envoiNoel.titre, "", revoir);
    pluieDeCoeurs(souvenir);
  }

  film.addEventListener("ended", revelerSouvenir);
  suiteFilm.addEventListener("click", revelerSouvenir);
  revoir.addEventListener("click", projeter);
  fenetre.addEventListener("close", () => { if (!fenetre.open) fermerCourrier(); });

  /* ---------- Composer un sandwich (couches qui s'empilent + ticket de caisse) ---------- */
  const zoneSw = document.getElementById("zone-sandwich");
  const swIntro = document.getElementById("sw-intro");
  const swScene = document.getElementById("sw-scene");
  const swPainHaut = document.getElementById("sw-pain-haut");
  const swCouches = document.getElementById("sw-couches");
  const swCompteur = document.getElementById("sw-compteur");
  const swIngredients = document.getElementById("sw-ingredients");
  const swValider = document.getElementById("sw-valider");
  const swFinal = document.getElementById("sw-final");
  const swTicket = document.getElementById("sw-ticket");
  const swEnvoyer = document.getElementById("sw-envoyer");
  const swRefaire = document.getElementById("sw-refaire");
  const swRetour = document.getElementById("sw-retour");
  const swBravo = document.getElementById("sw-bravo");
  let contenuSw = null;
  let jourSw = null;
  let choisis = [];

  const ingredientsSw = () => (contenuSw.ingredients || []).map((i) => (typeof i === "string" ? { nom: i } : i));
  const trouverIngredient = (nom) => ingredientsSw().find((i) => i.nom === nom);
  // Avec une « cible » (bons ingrédients), il faut en choisir exactement autant
  const minSw = () => (contenuSw.cible && contenuSw.cible.length ? contenuSw.cible.length : contenuSw.min || 2);
  const maxSw = () => (contenuSw.cible && contenuSw.cible.length ? contenuSw.cible.length : contenuSw.max || 4);

  function listeFrancaise(noms) {
    if (noms.length < 2) return noms.join("");
    return noms.slice(0, -1).join(", ") + " et " + noms[noms.length - 1];
  }

  function cleSw(jour) { return `${CLE_STOCKAGE}-sandwich-${jour}`; }
  function lireSw(jour) {
    try {
      const v = JSON.parse(localStorage.getItem(cleSw(jour)) || "[]");
      return Array.isArray(v) ? v : [];
    } catch (e) { return []; }
  }
  function sauverSw(jour, noms) {
    try { localStorage.setItem(cleSw(jour), JSON.stringify(noms)); } catch (e) { /* ignoré */ }
  }
  function oublierSw(jour) {
    try { localStorage.removeItem(cleSw(jour)); } catch (e) { /* ignoré */ }
  }

  function ajouterCouche(ing, retard) {
    const d = document.createElement("div");
    d.className = "sw-couche";
    d.dataset.nom = ing.nom;
    d.style.background = ing.couleur || "#d9c9a8";
    d.textContent = (ing.emoji || "").repeat(8);
    if (retard) d.style.animationDelay = retard + "s";
    swCouches.prepend(d); // la dernière couche choisie se retrouve en haut
  }

  function retirerCouche(nom) {
    const c = [...swCouches.children].find((x) => x.dataset.nom === nom);
    if (c) c.remove();
  }

  function majSw() {
    const max = maxSw();
    const min = minSw();
    swCompteur.textContent = `${choisis.length}/${max} choisis` + (choisis.length < min ? ` · encore ${min - choisis.length} au minimum` : "");
    swValider.disabled = choisis.length < min;
    swIngredients.querySelectorAll(".sw-chip").forEach((b) => {
      const choisi = choisis.includes(b.dataset.nom);
      b.setAttribute("aria-pressed", choisi ? "true" : "false");
      b.disabled = !choisi && choisis.length >= max;
    });
  }

  function basculerIngredient(nom) {
    const max = maxSw();
    swRetour.hidden = true;
    if (choisis.includes(nom)) {
      choisis = choisis.filter((n) => n !== nom);
      retirerCouche(nom);
    } else if (choisis.length < max) {
      choisis.push(nom);
      ajouterCouche(trouverIngredient(nom));
    }
    majSw();
  }

  function montrerComposition(oui) {
    swIntro.hidden = !oui;
    swCompteur.hidden = !oui;
    swIngredients.hidden = !oui;
    swValider.hidden = !oui;
    swFinal.hidden = oui;
    if (oui) swPainHaut.hidden = true;
  }

  function construireTicket() {
    const t = contenuSw.ticket || {};
    const ligne = (texte, prix, classe) =>
      `<div class="sw-ligne${classe ? " " + classe : ""}"><span>${echapper(texte)}</span><i class="sw-pointilles"></i><span>${echapper(prix)}</span></div>`;
    let html = `<p class="sw-ticket-titre">${echapper(t.titre || "Snack bar maison 🥪")}</p>`;
    if (contenuSw.nom) html += `<p class="sw-ticket-nom">1 × ${echapper(contenuSw.nom)}</p>`;
    html += "<hr>";
    choisis.forEach((nom) => {
      const ing = trouverIngredient(nom) || { nom };
      html += ligne(`${ing.emoji ? ing.emoji + " " : ""}${ing.nom}`, t.prixIngredient || "1 bisou");
    });
    (t.lignes || []).forEach((l) => { html += ligne(l.texte, l.prix); });
    const total = t.total || { texte: "TOTAL", prix: "0 € · offert avec amour 💕" };
    html += "<hr>" + ligne(total.texte, total.prix, "sw-total");
    if (t.pied) html += `<p class="sw-ticket-pied">${echapper(t.pied)}</p>`;
    swTicket.innerHTML = html;
  }

  function terminerSandwich(anime) {
    swPainHaut.hidden = true;
    void swPainHaut.offsetWidth; // relance la chute de la tranche du dessus
    swPainHaut.hidden = false;
    construireTicket();
    const bravo = contenuSw.messageReussi || (contenuSw.nom ? "Bravo, c'est un vrai {nom} ! 🎉" : "");
    swBravo.textContent = bravo.replace("{nom}", contenuSw.nom || "");
    swBravo.hidden = !bravo;
    swRetour.hidden = true;
    montrerComposition(false);
    if (anime) {
      swScene.classList.remove("sw-fait");
      void swScene.offsetWidth;
      swScene.classList.add("sw-fait");
      pluieDeCoeurs(swScene);
      sauverSw(jourSw, choisis);
    }
  }

  function preparerSandwich(s, jour) {
    contenuSw = s || null;
    jourSw = jour;
    choisis = [];
    swCouches.innerHTML = "";
    swScene.classList.remove("sw-fait");
    swScene.querySelectorAll(".roue-coeur-vole").forEach((n) => n.remove());
    if (!s) {
      zoneSw.hidden = true;
      return;
    }
    zoneSw.hidden = false;
    swIntro.textContent = s.intro || "Compose ton sandwich 👇";
    swValider.textContent = s.boutonValider || "Préparer mon sandwich 🥪";
    swEnvoyer.textContent = s.boutonEnvoyer || "Envoyer ma commande";
    swRefaire.textContent = s.boutonRefaire || "Refaire mon sandwich";
    swEnvoyer.hidden = !s.envoi; // pas de bouton d'envoi sans bloc « envoi »
    swRetour.hidden = true;

    swIngredients.innerHTML = "";
    ingredientsSw().forEach((ing) => {
      const b = document.createElement("button");
      b.type = "button";
      b.className = "sw-chip";
      b.dataset.nom = ing.nom;
      const e = document.createElement("span");
      e.className = "sw-emoji";
      e.textContent = ing.emoji || "";
      const n = document.createElement("span");
      n.textContent = ing.nom;
      b.append(e, n);
      b.addEventListener("click", () => basculerIngredient(ing.nom));
      swIngredients.appendChild(b);
    });

    let sauve = lireSw(jour).filter((nom) => trouverIngredient(nom)).slice(0, maxSw());
    const cible = s.cible && s.cible.length ? s.cible : null;
    // Avec une cible, on ne restaure qu'un sandwich réussi (même ingrédients que la cible)
    if (cible && !(sauve.length === cible.length && cible.every((n) => sauve.includes(n)))) sauve = [];
    if (sauve.length) {
      // Sandwich déjà préparé : on le remet tel quel, avec son ticket
      sauve.forEach((nom, i) => {
        choisis.push(nom);
        ajouterCouche(trouverIngredient(nom), i * 0.12);
      });
      terminerSandwich(false);
    } else {
      montrerComposition(true);
      majSw();
    }
  }

  swValider.addEventListener("click", () => {
    if (!contenuSw || choisis.length < minSw()) return;
    const cible = contenuSw.cible && contenuSw.cible.length ? contenuSw.cible : null;
    if (cible) {
      const bons = choisis.filter((n) => cible.includes(n)).length;
      if (bons < cible.length) {
        // Pas encore le bon sandwich : la scène tremble et on indique combien sont justes
        swRetour.textContent = (contenuSw.messageRate || "Hmm… ce n'est pas tout à fait ça 🤔 {bons}/{total} ingrédients sont les bons.")
          .replace("{bons}", bons)
          .replace("{total}", cible.length);
        swRetour.hidden = false;
        swScene.classList.remove("secousse");
        void swScene.offsetWidth;
        swScene.classList.add("secousse");
        return;
      }
    }
    terminerSandwich(true);
  });

  swEnvoyer.addEventListener("click", () => {
    if (!contenuSw || !choisis.length) return;
    const envoi = contenuSw.envoi || {};
    envoyerMessage(
      envoi,
      (envoi.message || "Ma commande : {ingredients}")
        .replace("{nom}", contenuSw.nom || "sandwich")
        .replace("{ingredients}", listeFrancaise(choisis))
    );
  });

  swRefaire.addEventListener("click", () => {
    swRetour.hidden = true;
    choisis = [];
    swCouches.innerHTML = "";
    swScene.classList.remove("sw-fait");
    oublierSw(jourSw);
    montrerComposition(true);
    majSw();
  });

  /* ---------- Roue de la chance (s'arrête toujours sur la part « resultat ») ---------- */
  const zoneRoue = document.getElementById("zone-roue");
  const roueCadre = document.getElementById("roue-cadre");
  const roueDisque = document.getElementById("roue-disque");
  const roueBouton = document.getElementById("roue-bouton");
  const roueResultat = document.getElementById("roue-resultat");
  const roueDestination = document.getElementById("roue-destination");
  const rouePhrase = document.getElementById("roue-phrase");
  let contenuRoue = null;
  let jourRoue = null;
  let rotationRoue = 0;
  let roueEnCours = false;
  let minuterieRoue = null;
  let dernierePhrase = -1;

  const mouvementReduit = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const echapper = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function partsRoue(r) {
    return (r.parts || []).map((p) => (typeof p === "string" ? { nom: p } : p));
  }

  function indexGagnant(r, parts) {
    const i = parts.findIndex((p) => p.nom === r.resultat);
    return i >= 0 ? i : 0;
  }

  // Rotation (en degrés) à appliquer pour que la part i se retrouve sous la pointe (en haut)
  function angleArret(i, n, decalage) {
    const pas = 360 / n;
    const cible = i * pas + pas / 2 + decalage;
    return (360 - (cible % 360)) % 360;
  }

  function construireRoue(parts, r) {
    const n = parts.length || 1;
    const pas = 360 / n;
    const couleurs = r.couleurs || ["#c1121f", "#f7b6c2"];
    const textes = r.couleursTexte || ["#fff8e7", "#8f0d17"];
    const rad = (d) => (d * Math.PI) / 180;
    const R = 136;
    let svg = '<svg viewBox="0 0 300 300" aria-hidden="true" focusable="false">';
    svg += '<circle cx="150" cy="150" r="150" fill="#f4c95d"/>';
    parts.forEach((p, i) => {
      const a0 = rad(i * pas - 90);
      const a1 = rad((i + 1) * pas - 90);
      const x0 = 150 + R * Math.cos(a0), y0 = 150 + R * Math.sin(a0);
      const x1 = 150 + R * Math.cos(a1), y1 = 150 + R * Math.sin(a1);
      svg += `<path d="M150 150 L${x0.toFixed(2)} ${y0.toFixed(2)} A${R} ${R} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)} Z" fill="${couleurs[i % couleurs.length]}" stroke="#f4c95d" stroke-width="2"/>`;
      const mid = i * pas + pas / 2;
      const col = textes[i % textes.length];
      svg += `<g transform="rotate(${(mid - 90).toFixed(2)} 150 150)">`;
      svg += `<text x="${150 + 80}" y="150" fill="${col}" font-family="Georgia, serif" font-weight="bold" font-size="${r.taillePolice || 14}" text-anchor="middle" dominant-baseline="central">${echapper(p.nom)}</text>`;
      if (p.emoji) svg += `<text x="${150 + 126}" y="150" font-size="18" text-anchor="middle" dominant-baseline="central">${echapper(p.emoji)}</text>`;
      svg += "</g>";
    });
    for (let k = 0; k < 18; k++) {
      const a = rad(k * 20 - 90);
      svg += `<circle class="roue-led${k % 2 ? " b" : ""}" cx="${(150 + 143 * Math.cos(a)).toFixed(2)}" cy="${(150 + 143 * Math.sin(a)).toFixed(2)}" r="2.6" fill="#fff8e7"/>`;
    }
    svg += "</svg>";
    roueDisque.innerHTML = svg;
  }

  function cleRoue(jour) { return `${CLE_STOCKAGE}-roue-${jour}`; }
  function roueDejaJouee(jour) {
    try { return localStorage.getItem(cleRoue(jour)) === "1"; } catch (e) { return false; }
  }
  function memoriserRoue(jour) {
    try { localStorage.setItem(cleRoue(jour), "1"); } catch (e) { /* ignoré */ }
  }

  function phraseAleatoire(r) {
    const liste = (r.messages || []).filter(Boolean);
    if (!liste.length) return "";
    if (liste.length === 1) return liste[0];
    let i;
    do { i = Math.floor(Math.random() * liste.length); } while (i === dernierePhrase);
    dernierePhrase = i;
    return liste[i];
  }

  function afficherResultatRoue(part) {
    const r = contenuRoue;
    roueDestination.textContent = (r.texteResultat || "Destination : {nom} {emoji}")
      .replace("{nom}", part.nom)
      .replace("{emoji}", part.emoji || "")
      .trim();
    rouePhrase.textContent = phraseAleatoire(r);
    roueResultat.hidden = true;
    void roueResultat.offsetWidth; // relance l'animation d'apparition
    roueResultat.hidden = false;
  }

  function pluieDeCoeurs(cadre = roueCadre) {
    if (mouvementReduit()) return;
    const symboles = ["❤️", "💖", "💕", "💗"];
    for (let k = 0; k < 16; k++) {
      const c = document.createElement("span");
      c.className = "roue-coeur-vole";
      c.textContent = symboles[k % symboles.length];
      c.style.left = 5 + Math.random() * 88 + "%";
      c.style.fontSize = 14 + Math.random() * 18 + "px";
      c.style.animationDelay = Math.random() * 0.9 + "s";
      cadre.appendChild(c);
      setTimeout(() => c.remove(), 4200);
    }
  }

  function preparerRoue(r, jour) {
    clearTimeout(minuterieRoue);
    minuterieRoue = null;
    roueEnCours = false;
    contenuRoue = r || null;
    jourRoue = jour;
    dernierePhrase = -1;
    roueCadre.classList.remove("gagne");
    roueCadre.querySelectorAll(".roue-coeur-vole").forEach((n) => n.remove());
    if (!r) {
      zoneRoue.hidden = true;
      return;
    }
    zoneRoue.hidden = false;
    const parts = partsRoue(r);
    construireRoue(parts, r);
    roueBouton.disabled = false;
    roueBouton.setAttribute("aria-label", r.bouton || "Tourner la roue");
    roueDisque.style.transition = "none";
    if (roueDejaJouee(jour)) {
      // Déjà jouée : la roue est posée sur la destination, sans animation
      rotationRoue = angleArret(indexGagnant(r, parts), parts.length, 0);
      roueDisque.style.transform = `rotate(${rotationRoue}deg)`;
      afficherResultatRoue(parts[indexGagnant(r, parts)]);
      roueBouton.textContent = r.boutonRejouer || "Encore";
    } else {
      rotationRoue = 0;
      roueDisque.style.transform = "rotate(0deg)";
      roueResultat.hidden = true;
      roueBouton.textContent = r.bouton || "Tourner";
    }
  }

  function tournerRoue() {
    if (!contenuRoue || roueEnCours) return;
    const r = contenuRoue;
    const parts = partsRoue(r);
    const n = parts.length || 1;
    const pas = 360 / n;
    const i = indexGagnant(r, parts);
    roueEnCours = true;
    roueBouton.disabled = true;
    roueResultat.hidden = true;
    roueCadre.classList.remove("gagne");

    const tours = Math.max(3, r.tours || 5);
    const decalage = (Math.random() - 0.5) * pas * 0.6; // l'arrêt varie un peu, toujours dans la bonne part
    const suivante = Math.floor(rotationRoue / 360) * 360 + 360 * tours + angleArret(i, n, decalage);
    const duree = mouvementReduit() ? 0 : r.duree || 5000;
    roueDisque.style.transition = duree ? `transform ${duree}ms cubic-bezier(.15,.65,.12,1)` : "none";
    void roueDisque.offsetWidth;
    rotationRoue = suivante;
    roueDisque.style.transform = `rotate(${suivante}deg)`;

    minuterieRoue = setTimeout(() => {
      minuterieRoue = null;
      roueEnCours = false;
      afficherResultatRoue(parts[i]);
      roueBouton.textContent = r.boutonRejouer || "Encore";
      roueBouton.disabled = false;
      roueCadre.classList.add("gagne");
      pluieDeCoeurs();
      memoriserRoue(jourRoue);
    }, duree + 150);
  }

  roueBouton.addEventListener("click", tournerRoue);

  /* ---------- Report d'une sortie (animation : barré, « Reporté », nouvelle date) ---------- */
  const zoneReport = document.getElementById("zone-report");

  function preparerReport(r) {
    zoneReport.hidden = true;
    if (!r) return;
    document.getElementById("report-date-avant").textContent = r.dateAvant || "";
    document.getElementById("report-avant").textContent = r.avant || "";
    document.getElementById("report-tampon").textContent = r.tampon || "Reporté";
    document.getElementById("report-date-apres").textContent = r.dateApres || "";
    document.getElementById("report-apres").textContent = r.apres || r.avant || "";
    document.getElementById("report-note").textContent = r.note || "";
    void zoneReport.offsetWidth; // relance l'animation à chaque ouverture
    zoneReport.hidden = false;
  }

  /* ---------- Surprise (bouton + attente + image bonus + téléchargement) ---------- */
  function reinitialiserSurprise() {
    clearTimeout(minuterieSurprise);
    minuterieSurprise = null;
    attenteSurprise.hidden = true;
    resultatSurprise.hidden = true;
    imageSurprise.removeAttribute("src");
  }

  function preparerSurprise(s) {
    reinitialiserSurprise();
    contenuSurprise = s || null;
    if (!s) {
      zoneSurprise.hidden = true;
      return;
    }
    zoneSurprise.hidden = false;
    boutonSurprise.hidden = false;
    boutonSurprise.textContent = s.bouton || "Générer la surprise";
  }

  function lancerSurprise() {
    if (!contenuSurprise || minuterieSurprise) return;
    const s = contenuSurprise;
    boutonSurprise.hidden = true;
    attenteTexte.textContent = s.attente || "Génération de ta surprise…";
    attenteSurprise.hidden = false;

    minuterieSurprise = setTimeout(() => {
      minuterieSurprise = null;
      attenteSurprise.hidden = true;
      messageSurprise.textContent = s.message || "";

      if (s.image) {
        figureSurprise.hidden = false;
        lienTelecharger.hidden = false;
        lienTelecharger.textContent = s.boutonTelecharger || "Télécharger l'image";
        lienTelecharger.href = s.image;
        lienTelecharger.setAttribute("download", s.nomFichier || s.image.split("/").pop());
        imageSurprise.alt = s.alt || "";
        // Si l'image est introuvable : on garde le message, sans image ni bouton
        imageSurprise.onerror = () => {
          figureSurprise.hidden = true;
          lienTelecharger.hidden = true;
        };
        imageSurprise.src = s.image;
      } else {
        figureSurprise.hidden = true;
        lienTelecharger.hidden = true;
      }
      resultatSurprise.hidden = false;
    }, typeof s.delai === "number" ? s.delai : 2500);
  }

  boutonSurprise.addEventListener("click", lancerSurprise);

  // Téléchargement : on récupère l'image puis on la sauvegarde, sans quitter la page.
  // Repli (ex. site ouvert en local depuis un fichier) : l'image s'ouvre dans un nouvel onglet.
  async function telecharger(url, nom) {
    try {
      const reponse = await fetch(url);
      if (!reponse.ok) throw new Error("fichier introuvable");
      const blob = await reponse.blob();
      const lien = document.createElement("a");
      lien.href = URL.createObjectURL(blob);
      lien.download = nom;
      document.body.appendChild(lien);
      lien.click();
      lien.remove();
      setTimeout(() => URL.revokeObjectURL(lien.href), 1000);
    } catch (err) {
      window.open(url, "_blank", "noopener");
    }
  }

  lienTelecharger.addEventListener("click", (e) => {
    e.preventDefault();
    telecharger(lienTelecharger.getAttribute("href"), lienTelecharger.getAttribute("download") || "image");
  });
  fenetre.addEventListener("close", reinitialiserSurprise);

  /* ---------- Choix dans une liste (ex. restaurants) ---------- */
  function cleChoix(jour) {
    return `${CLE_STOCKAGE}-choix-${jour}`;
  }

  function lireChoix(jour) {
    try { return localStorage.getItem(cleChoix(jour)); } catch (e) { return null; }
  }

  function sauverChoix(jour, valeur) {
    try { localStorage.setItem(cleChoix(jour), valeur); } catch (e) { /* ignoré */ }
  }

  function marquerChoix(radio) {
    choixListe.querySelectorAll(".choix-option").forEach((o) => {
      o.classList.toggle("coche", o.contains(radio) && radio.checked);
    });
  }

  function montrerListe() {
    choixIntro.hidden = false;
    choixListe.hidden = false;
    choixValider.hidden = false;
    choixConfirmation.hidden = true;
  }

  function afficherConfirmation(nom) {
    selection = nom;
    choixIntro.hidden = true;
    choixListe.hidden = true;
    choixValider.hidden = true;
    choixRecap.textContent = (contenuChoix.confirmation || "Ton choix : {choix}").replace("{choix}", nom);
    choixConfirmation.hidden = false;
  }

  function preparerChoix(c, jour) {
    contenuChoix = c || null;
    jourChoix = jour;
    selection = null;
    if (!c) {
      zoneChoix.hidden = true;
      return;
    }
    zoneChoix.hidden = false;
    choixIntro.textContent = c.intro || "Fais ton choix :";
    choixListe.querySelectorAll(".choix-option").forEach((n) => n.remove());

    (c.options || []).forEach((opt) => {
      const label = document.createElement("label");
      label.className = "choix-option";
      const radio = document.createElement("input");
      radio.type = "radio";
      radio.name = `choix-${jour}`;
      radio.value = opt.nom;
      radio.addEventListener("change", () => {
        selection = opt.nom;
        choixValider.disabled = false;
        marquerChoix(radio);
      });
      const texte = document.createElement("span");
      texte.className = "choix-texte";
      const nom = document.createElement("strong");
      nom.textContent = opt.nom;
      texte.appendChild(nom);
      if (opt.description) {
        const d = document.createElement("small");
        d.textContent = opt.description;
        texte.appendChild(d);
      }
      label.append(radio, texte);
      choixListe.appendChild(label);
    });

    choixValider.textContent = c.boutonValider || "Valider mon choix";
    choixValider.disabled = true;
    choixEnvoyer.textContent = c.boutonEnvoyer || "Envoyer mon choix";

    const deja = lireChoix(jour);
    if (deja && (c.options || []).some((o) => o.nom === deja)) afficherConfirmation(deja);
    else montrerListe();
  }

  choixValider.addEventListener("click", () => {
    if (!selection) return;
    sauverChoix(jourChoix, selection);
    afficherConfirmation(selection);
  });

  choixModifier.addEventListener("click", () => {
    montrerListe();
    // on recoche l'ancien choix pour qu'elle puisse le garder ou en changer
    const radio = [...choixListe.querySelectorAll("input")].find((r) => r.value === selection);
    if (radio) {
      radio.checked = true;
      marquerChoix(radio);
      choixValider.disabled = false;
    }
  });

  // Envoi : message prérempli (SMS ou WhatsApp si un numéro est indiqué dans data.js),
  // sinon menu de partage du téléphone, sinon copie dans le presse-papiers.
  choixEnvoyer.addEventListener("click", () => {
    if (!contenuChoix || !selection) return;
    const envoi = contenuChoix.envoi || {};
    envoyerMessage(envoi, (envoi.message || "Mon choix : {choix}").replace("{choix}", selection));
  });

  async function envoyerMessage(envoi, texte) {
    const numero = String(envoi.numero || "").replace(/[^\d+]/g, "");

    if (numero) {
      const url = envoi.canal === "whatsapp"
        ? `https://wa.me/${numero.replace(/^\+/, "")}?text=${encodeURIComponent(texte)}`
        : `sms:${numero}?&body=${encodeURIComponent(texte)}`;
      const lien = document.createElement("a");
      lien.href = url;
      if (envoi.canal === "whatsapp") { lien.target = "_blank"; lien.rel = "noopener"; }
      document.body.appendChild(lien);
      lien.click();
      lien.remove();
      return;
    }

    if (navigator.share) {
      try {
        await navigator.share({ text: texte });
        return;
      } catch (err) {
        if (err && err.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(texte);
      afficherToast("Message copié : colle-le dans vos messages 💌");
    } catch (err) {
      afficherToast(texte);
    }
  }

  /* ---------- Devinette : zone de réponse + pop-up « Bravo » ---------- */
  const zoneDevinette = document.getElementById("zone-devinette");
  const devinetteForm = document.getElementById("devinette-form");
  const devinetteChamp = document.getElementById("devinette-champ");
  const devinetteValider = document.getElementById("devinette-valider");
  const devinetteRetour = document.getElementById("devinette-retour");
  const devinetteRevoir = document.getElementById("devinette-revoir");
  const fenetreBravo = document.getElementById("fenetre-bravo");
  const bravoTitre = document.getElementById("bravo-titre");
  const bravoFigure = document.getElementById("bravo-figure");
  const bravoImage = document.getElementById("bravo-image");
  const bravoMessage = document.getElementById("bravo-message");
  const bravoTelecharger = document.getElementById("bravo-telecharger");
  bravoTelecharger.addEventListener("click", (e) => {
    e.preventDefault();
    telecharger(bravoTelecharger.getAttribute("href"), bravoTelecharger.getAttribute("download") || "fichier");
  });
  let contenuDevinette = null;
  let jourDevinette = null;

  // Met le texte en minuscules, sans accents, sans ponctuation, sans article au début.
  function normaliser(texte) {
    let t = String(texte)
      .toLowerCase()
      .replace(/œ/g, "oe")
      .replace(/æ/g, "ae")
      .normalize("NFD")
      .replace(/[̀-ͯ]/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
    for (let i = 0; i < 2; i++) {
      t = t.replace(/^(le|la|les|l|un|une|des|du|de|d|mon|ma|ce|cette|c est|c) /, "");
    }
    return t;
  }

  // Distance de Levenshtein : nombre de fautes de frappe entre deux mots
  function distance(a, b) {
    if (!a.length) return b.length;
    if (!b.length) return a.length;
    let prec = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
      const cur = [i];
      for (let j = 1; j <= b.length; j++) {
        cur[j] = Math.min(prec[j] + 1, cur[j - 1] + 1, prec[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      }
      prec = cur;
    }
    return prec[b.length];
  }

  function estBonneReponse(saisie, d) {
    const s = normaliser(saisie);
    if (!s) return false;
    const tolerance = typeof d.tolerance === "number" ? d.tolerance : 1;
    const mots = s.split(" ");
    return (d.reponses || []).some((r) => {
      const attendu = normaliser(r);
      if (!attendu) return false;
      if (s === attendu) return true;
      // Faute de frappe tolérée sur les réponses assez longues (5 lettres et plus)
      if (attendu.length >= 5 && distance(s, attendu) <= tolerance) return true;
      // Réponse noyée dans une phrase (« je pense que c'est une bougie »)
      if (!attendu.includes(" ")) {
        return mots.some((m) => m === attendu || (attendu.length >= 5 && distance(m, attendu) <= tolerance));
      }
      return false;
    });
  }

  function cleDevinette(jour) {
    return `${CLE_STOCKAGE}-devinette-${jour}`;
  }

  function devinetteResolue(jour) {
    try { return localStorage.getItem(cleDevinette(jour)) === "1"; } catch (e) { return false; }
  }

  function memoriserDevinette(jour) {
    try { localStorage.setItem(cleDevinette(jour), "1"); } catch (e) { /* ignoré */ }
  }

  function preparerDevinette(d, jour) {
    contenuDevinette = d || null;
    jourDevinette = jour;
    if (!d) {
      zoneDevinette.hidden = true;
      return;
    }
    zoneDevinette.hidden = false;
    devinetteChamp.value = "";
    devinetteChamp.placeholder = d.placeholder || "Ta réponse…";
    devinetteChamp.classList.remove("erreur", "secousse");
    devinetteValider.textContent = d.boutonValider || "Valider";
    devinetteRevoir.textContent = d.boutonRevoir || "Revoir mon bravo 🎉";
    devinetteRetour.hidden = true;
    const resolue = devinetteResolue(jour);
    devinetteForm.hidden = resolue;
    devinetteRevoir.hidden = !resolue;
  }

  function ouvrirBravo() {
    const b = (contenuDevinette && contenuDevinette.bravo) || {};
    bravoTitre.textContent = b.titre || "Bravo ! 🎉";
    bravoMessage.textContent = b.message || "Tu as trouvé la bonne réponse !";
    if (b.image) {
      bravoFigure.hidden = false;
      bravoImage.alt = b.alt || "";
      bravoImage.onerror = () => { bravoFigure.hidden = true; };
      bravoImage.src = b.image;
    } else {
      bravoFigure.hidden = true;
      bravoImage.removeAttribute("src");
    }
    // Bouton de téléchargement facultatif (ex. un billet PDF)
    const t = b.telechargement;
    if (t && t.fichier) {
      bravoTelecharger.hidden = false;
      bravoTelecharger.textContent = t.bouton || "Télécharger";
      bravoTelecharger.href = t.fichier;
      bravoTelecharger.setAttribute("download", t.nomFichier || t.fichier.split("/").pop());
    } else {
      bravoTelecharger.hidden = true;
    }
    if (typeof fenetreBravo.showModal === "function") fenetreBravo.showModal();
    else fenetreBravo.setAttribute("open", "");
  }

  devinetteForm.addEventListener("submit", (e) => {
    e.preventDefault();
    if (!contenuDevinette) return;
    const saisie = devinetteChamp.value;
    if (!saisie.trim()) {
      devinetteChamp.focus();
      return;
    }
    if (estBonneReponse(saisie, contenuDevinette)) {
      memoriserDevinette(jourDevinette);
      devinetteChamp.classList.remove("erreur");
      devinetteRetour.hidden = true;
      devinetteForm.hidden = true;
      devinetteRevoir.hidden = false;
      ouvrirBravo();
    } else {
      devinetteRetour.textContent = contenuDevinette.erreur || "Ce n'est pas ça… essaie encore 🤔";
      devinetteRetour.hidden = false;
      devinetteChamp.classList.add("erreur");
      devinetteChamp.classList.remove("secousse");
      void devinetteChamp.offsetWidth; // relance l'animation
      devinetteChamp.classList.add("secousse");
      devinetteChamp.select();
    }
  });

  devinetteChamp.addEventListener("input", () => devinetteChamp.classList.remove("erreur"));
  devinetteRevoir.addEventListener("click", ouvrirBravo);

  document.getElementById("fermer-bravo").addEventListener("click", () => fenetreBravo.close());
  fenetreBravo.addEventListener("click", (e) => {
    if (e.target === fenetreBravo) fenetreBravo.close();
  });

  /* ---------- Annonce animée (ex. une sortie reportée) ---------- */
  const zoneAnnonce = document.getElementById("annonce");

  function preparerAnnonce(a) {
    zoneAnnonce.classList.remove("joue");
    if (!a) {
      zoneAnnonce.hidden = true;
      return;
    }
    document.getElementById("annonce-avant").textContent = a.avant || "";
    document.getElementById("annonce-tampon").textContent = a.tampon || "Reporté";
    document.getElementById("annonce-apres").textContent = a.apres || "";
    zoneAnnonce.hidden = false;
    void zoneAnnonce.offsetWidth; // relance l'animation à chaque ouverture
    zoneAnnonce.classList.add("joue");
  }

  function ouvrirPlus() {
    if (!contenuPlus) return;
    plusTitre.textContent = contenuPlus.titre || "";
    plusMessage.textContent = contenuPlus.message || "";
    if (typeof fenetrePlus.showModal === "function") fenetrePlus.showModal();
    else fenetrePlus.setAttribute("open", "");
  }

  boutonPlus.addEventListener("click", ouvrirPlus);

  document.getElementById("fermer").addEventListener("click", () => fenetre.close());
  fenetre.addEventListener("click", (e) => {
    if (e.target === fenetre) fenetre.close(); // clic sur le fond
  });

  document.getElementById("fermer-plus").addEventListener("click", () => fenetrePlus.close());
  fenetrePlus.addEventListener("click", (e) => {
    if (e.target === fenetrePlus) fenetrePlus.close();
  });

  /* ---------- Neige discrète ---------- */
  (function neige() {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const canvas = document.getElementById("neige");
    const ctx = canvas.getContext("2d");
    let L, H, flocons;

    function init() {
      L = canvas.width = window.innerWidth;
      H = canvas.height = window.innerHeight;
      const n = Math.min(90, Math.floor(L / 14));
      flocons = Array.from({ length: n }, () => ({
        x: Math.random() * L,
        y: Math.random() * H,
        r: Math.random() * 2.4 + .8,
        v: Math.random() * .8 + .3,
        d: Math.random() * Math.PI * 2,
      }));
    }

    function dessiner() {
      ctx.clearRect(0, 0, L, H);
      ctx.fillStyle = "rgba(255,255,255,.8)";
      flocons.forEach((f) => {
        f.y += f.v;
        f.d += .01;
        f.x += Math.sin(f.d) * .4;
        if (f.y > H) { f.y = -5; f.x = Math.random() * L; }
        ctx.beginPath();
        ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
        ctx.fill();
      });
      requestAnimationFrame(dessiner);
    }

    window.addEventListener("resize", init);
    init();
    dessiner();
  })();
})();
