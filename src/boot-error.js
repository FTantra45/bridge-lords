// Start-up guard (classic script, runs before the game module): if a game file fails to load or the game
// crashes before it starts (no WebGL, old browser), turn the menu into a clear message with a Reload button
// instead of leaving a Play button that does nothing. Errors after the game started are left alone.
(function () {
  function showBootError() {
    if (window.__game) return;
    var title = document.getElementById('ov-title');
    var text = document.getElementById('ov-text');
    var btn = document.getElementById('ov-btn');
    if (!title || !text || !btn) return;
    title.textContent = "Bridge Lords can't start";
    text.textContent = 'This browser could not load the game. Check your connection and reload, or open it in an up-to-date Chrome or Safari with hardware acceleration on.';
    btn.textContent = 'Reload';
    btn.onclick = function () { location.reload(); };
    document.getElementById('overlay').classList.remove('hidden');
  }
  // Capture phase also catches <script> load failures, which do not bubble.
  window.addEventListener('error', showBootError, true);
  window.addEventListener('unhandledrejection', showBootError);
})();
