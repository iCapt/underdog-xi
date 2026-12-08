// UNDERDOG XI — keyboard + mouse input (commands only, no logic).
// Written fresh in-session, Tue 8 Dec 2026.
(function (root) {
  'use strict';
  function attach(game, onKey, onClick) {
    window.addEventListener('keydown', function (e) {
      // Ignore repeats; Enter/Space/arrows should not scroll the page.
      if (e.repeat) return;
      var k = e.key;
      if (k === ' ' || k === 'ArrowUp' || k === 'ArrowDown' || k === 'ArrowLeft' || k === 'ArrowRight') e.preventDefault();
      onKey(k === ' ' ? 'space' : k);
    });
    var canvas = document.getElementById('game');
    canvas.addEventListener('click', function (e) {
      var rect = canvas.getBoundingClientRect();
      var scaleX = canvas.width / rect.width;
      var scaleY = canvas.height / rect.height;
      var x = (e.clientX - rect.left) * scaleX;
      var y = (e.clientY - rect.top) * scaleY;
      onClick(x, y);
    });
  }
  var API = { attach: attach };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.UnderdogInput = API;
})(typeof window !== 'undefined' ? window : globalThis);
