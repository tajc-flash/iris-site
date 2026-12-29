// Page d'accueil du site (29/12/2026, P1-07, docs/entreprise/COMMUNAUTES.md §7) : un lien de communauté
// moniris.app/?via=<source> passe sa source aux liens vers l'app (app/…), qui compte l'arrivée par jour et par
// source, sans identifiant (src/services/acquisition.web.ts). Rien n'est enregistré par cette page.
// Fichier à part (pas de script dans la page) : compatible avec une politique de sécurité du contenu.
(function () {
  var m = /[?&]via=([a-zA-Z0-9-]{1,32})(?:&|#|$)/.exec(window.location.search);
  if (!m) return;
  var via = m[1].toLowerCase();
  document.querySelectorAll('a[href^="app/"]').forEach(function (a) {
    var href = a.getAttribute('href');
    var hash = '';
    var i = href.indexOf('#');
    if (i >= 0) { hash = href.slice(i); href = href.slice(0, i); }
    a.setAttribute('href', href + (href.indexOf('?') >= 0 ? '&' : '?') + 'via=' + encodeURIComponent(via) + hash);
  });
})();
