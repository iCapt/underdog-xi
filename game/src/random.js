// UNDERDOG XI — seeded RNG for the presentation layer.
// The sim has its own mulberry32; this is the small UI-side helper (wobble,
// drift, tie-breaking) so the render layer never touches Math.random.
(function (root) {
  'use strict';
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function createRng(seed) { return mulberry32(seed); }
  var API = { mulberry32: mulberry32, createRng: createRng };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.UnderdogRandom = API;
})(typeof window !== 'undefined' ? window : globalThis);
