// Page d'accueil du site (25/12/2026) : boutons « Installer Sukio » (attribut data-install).
// Chrome, Edge, Samsung Internet (Android, ordinateur) : le navigateur annonce que Sukio (app/manifest.webmanifest)
// peut s'installer ; le bouton ouvre alors sa fenêtre d'installation, sans quitter la page.
// Sinon (iPhone, iPad, Firefox, Safari, navigateur intégré d'une autre app, annonce refusée) : le lien ouvre Sukio
// avec ?install=1, qui affiche les gestes à faire pour cet appareil (src/web/InstallApp.web.tsx).
// Fichier à part (pas de script dans la page) : compatible avec une politique de sécurité du contenu.
(function () {
  var DONE = "Sukio est installé : ouvre-le depuis ton écran d'accueil ou tes applications.";
  var deferred = null;

  function done() {
    document.querySelectorAll('[data-install-note]').forEach(function (note) {
      note.textContent = DONE;
      note.classList.add('ok');
    });
  }

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();               // pas la petite barre du navigateur : les boutons de la page à la place
    deferred = e;
  });
  window.addEventListener('appinstalled', function () {
    deferred = null;
    done();
  });

  document.querySelectorAll('[data-install]').forEach(function (btn) {
    btn.addEventListener('click', function (ev) {
      if (!deferred) return;          // lien ordinaire : app/?install=1
      ev.preventDefault();
      var e = deferred;
      deferred = null;                // la fenêtre ne s'ouvre qu'une fois par annonce
      e.prompt();
      e.userChoice.then(function (choice) {
        if (choice && choice.outcome === 'accepted') done();
      }, function () {});
    });
  });
})();
