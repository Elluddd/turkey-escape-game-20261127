// GOBBLE DASH — boot: wire the canvas to the game and start it.
// Reads ?shot=title|play|caught|escaped&seed=N for deterministic renders.
'use strict';

(function () {
  const canvas = document.getElementById('game');
  const params = new URLSearchParams(window.location.search);
  Game.boot(canvas, params);
})();
