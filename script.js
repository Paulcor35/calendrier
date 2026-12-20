(() => {
  "use strict";

  const params = new URLSearchParams(location.search);
  const MOIS = "décembre";
  const CLE_STOCKAGE = `calendrier-avent-${CONFIG.annee}`;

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
    if (CONFIG.mode === "libre") return true;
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
    const ouverte = ouvertes.has(jour);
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

  /* ---------- Interactions ---------- */
  function afficherToast(texte) {
    toast.textContent = texte;
    toast.classList.add("visible");
    clearTimeout(afficherToast.t);
    afficherToast.t = setTimeout(() => toast.classList.remove("visible"), 2600);
  }

  function cliquer(jour, bouton) {
    if (!estDeverrouillee(jour)) {
      bouton.classList.remove("secousse");
      void bouton.offsetWidth; // relance l'animation
      bouton.classList.add("secousse");
      const heure = HEURE_OUVERTURE > 0 ? ` à ${HEURE_OUVERTURE} h` : "";
      afficherToast(`Patience… cette porte s'ouvrira le ${jour} ${MOIS}${heure} 🎄`);
      return;
    }
    ouvrir(jour);
    ouvertes.add(jour);
    sauverOuvertes(ouvertes);
    majPorte(bouton, jour);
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
