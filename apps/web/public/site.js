/* Public website: the only script these pages load. */
(function () {
  // Signed-in users go straight to their workspace, as before.
  if (window.location.pathname === '/') {
    try {
      var saved = JSON.parse(window.localStorage.getItem('sonalit-auth') || 'null');
      if (saved && saved.state && saved.state.user) window.location.replace('/home');
    } catch (error) {
      // Storage is unavailable: stay on the public page.
    }
  }

  // Escape closes the phone menu and returns focus to its button.
  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    var menu = document.querySelector('details.nav-menu[open]');
    if (!menu) return;
    menu.open = false;
    var summary = menu.querySelector('summary');
    if (summary) summary.focus();
  });
})();
