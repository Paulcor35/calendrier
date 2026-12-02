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
      return new Date(a, m - 1, j);
    }
    const n = new Date();
    return new Date(n.getFullYear(), n.getMonth(), n.getDate());
  }
 
  const today = aujourdhui();
 
  function estDeverrouillee(jour) {
    if (CONFIG.mode === "libre") return true;
    return today >= new Date(CONFIG.annee, 11, jour);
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
      afficherToast(`Patience… cette porte s'ouvrira le ${jour} ${MOIS} 🎄`);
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
 
    if (typeof fenetre.showModal === "function") fenetre.showModal();
    else fenetre.setAttribute("open", "");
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
 