// Safety net for loading. If the game hasn't appeared after a while, or a script fails, offer a button
// that clears the saved offline copy and reloads, so nobody is ever stuck on the loading screen.
(function () {
  function offerFix(message) {
    var s = document.querySelector('.splash');
    if (!s || s.dataset.fix) return;
    s.dataset.fix = '1';
    s.innerHTML = '<img class="splash-card" src="logo-card.svg" alt="TenFold, the daily game show" width="150" height="200" />' +
      '<p class="fine" style="text-align:center;max-width:28ch">' + message + '</p>' +
      '<button class="go" id="boot-fix" type="button">Reload the game</button>';
    document.getElementById('boot-fix').onclick = function () {
      var jobs = [];
      try { jobs.push(navigator.serviceWorker.getRegistrations().then(function (rs) { return Promise.all(rs.map(function (r) { return r.unregister(); })); })); } catch (e) {}
      try { jobs.push(caches.keys().then(function (ks) { return Promise.all(ks.map(function (k) { return caches.delete(k); })); })); } catch (e) {}
      Promise.all(jobs).catch(function () {}).then(function () { location.reload(); });
    };
  }
  setTimeout(function () { offerFix('This is taking longer than usual. Check your connection, or tap below to load a fresh copy.'); }, 12000);
  window.addEventListener('error', function (e) {
    if (e && e.target && e.target.tagName === 'SCRIPT') offerFix("Part of the game didn't load. Tap below to try again.");
    else setTimeout(function () { offerFix('Something went wrong while loading. Tap below to load a fresh copy.'); }, 1500);
  }, true);
})();
