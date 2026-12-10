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

    if (contenu.image) {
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

    preparerSurprise(contenu.surprise);
    preparerChoix(contenu.choix, jour);
    preparerDevinette(contenu.devinette, jour);

    if (typeof fenetre.showModal === "function") fenetre.showModal();
    else fenetre.setAttribute("open", "");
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
  lienTelecharger.addEventListener("click", async (e) => {
    e.preventDefault();
    const url = lienTelecharger.getAttribute("href");
    const nom = lienTelecharger.getAttribute("download") || "image";
    try {
      const reponse = await fetch(url);
      if (!reponse.ok) throw new Error("image introuvable");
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
  choixEnvoyer.addEventListener("click", async () => {
    if (!contenuChoix || !selection) return;
    const envoi = contenuChoix.envoi || {};
    const texte = (envoi.message || "Mon choix : {choix}").replace("{choix}", selection);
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
  });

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
