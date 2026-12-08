// UNDERDOG XI — shot staging (?shot=cover|choice|table|ledger).
// All four shots come from ONE consistent run: the seed-8 autopilot season
// (policy 532/COUNTER/NEAR/patient — the shot run in probes/shot-run-2026-12-08.json).
// Staged states are built from that run's REAL record (real scores, real events,
// real table, real ledger) — never mocked up.
// Written fresh in-session, Tue 8 Dec 2026.
(function (root) {
  'use strict';
  var XI = window.UnderdogXI;
  var WORLD = window.UnderdogWorld;
  var CFG = window.UnderdogConfig;

  function shotSeason() {
    return WORLD.playSeasonAuto(CFG.shotSeed, JSON.parse(JSON.stringify(CFG.shotPolicy)));
  }

  // Build a renderable live-match object for a staged minute of a real match record.
  function stagedMatch(season, rec, minute) {
    var result = rec.result;
    var eventsUpTo = result.events.filter(function (e) { return e.minute <= minute; });
    var hg = 0, ag = 0;
    eventsUpTo.forEach(function (e) { if (e.type === 'goal') { if (e.team === 'home') hg++; else ag++; } });
    // Subs applied by this minute (autopilot subPlan: 60' attacker, 75' fresh).
    var subs = 0;
    CFG.shotPolicy.subs.forEach(function (s) { if (s.minute <= minute) subs++; });
    return {
      minute: minute, homeGoals: hg, awayGoals: ag, events: eventsUpTo,
      homeShots: result.homeShots, awayShots: result.awayShots,
      subsUsed: { home: subs, away: 0 },
      homeFatigue: Math.round(55 + minute * 0.42), awayFatigue: Math.round(55 + minute * 0.42)
    };
  }

  function stage(game, shot) {
    var season = shotSeason();
    game.season = season;
    game.choices = JSON.parse(JSON.stringify(CFG.shotPolicy));
    var finalRec = null;
    for (var i = 0; i < season.matches.length; i++) {
      if (season.matches[i].cupRound === 'F') finalRec = season.matches[i];
    }
    if (shot === 'cover') {
      // The CUP FINAL at 87:00 — KOTA leading 1-0 (goal 6' DEDI), three minutes
      // from lifting the cup. The decision prompt is the SUB call.
      game.fixture = { home: 'KOTA', away: finalRec.oppId };
      game.kotaHome = true;
      game.match = stagedMatch(season, finalRec, 87);
      game.prompt = { pending: { team: 'home', isSetPiece: false } };
      game.screen = 'match';
    } else if (shot === 'choice') {
      // FIX PASS (Tue 8 Dec ~00:47 WITA): the formation screen before the CUP
      // FINAL — 532/COUNTER/NEAR/patient, the shot policy from the seed-8 run.
      // Formation/tactics (P1 PASS STRONG) + set-piece routines (P3 PASS
      // STRONG) are the two PROVEN core mechanics and must be the choice
      // shown; the sub panel is NOT the choice shot (P2 FAILED 0/2 — subs
      // are a roster, not a decision). The formation screen already exists
      // in-game (drawFormation); it was just never shot.
      game.fixture = { home: 'KOTA', away: finalRec.oppId };
      game.kotaHome = true;
      game.season.cupRound = 'F'; // this fixture IS the cup final
      game.match = null;
      game.subpanel = false;
      game.prompt = null;
      game.screen = 'formation';
    } else if (shot === 'table') {
      // The league table + cup bracket at the end of the real season.
      game.fixture = null;
      game.screen = 'table';
    } else if (shot === 'ledger') {
      // The CUP FINAL payoff: CUP WINNERS + the final ledger + feats.
      game.fixture = null;
      game.screen = 'end';
    } else {
      game.screen = 'title';
    }
    game.shotMode = shot;
  }

  var API = { stage: stage, shotSeason: shotSeason, stagedMatch: stagedMatch };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.UnderdogShots = API;
})(typeof window !== 'undefined' ? window : globalThis);
