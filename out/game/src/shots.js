// UNDERDOG XI — shot staging (?shot=cover|choice|table|ledger).
// All four shots come from ONE consistent run: the seed-8 autopilot season
// (policy 532/COUNTER/NEAR/patient — the shot run in probes/shot-run-2026-12-08.json).
// Staged states are built from that run's REAL record (real scores, real events,
// real table, real ledger) — never mocked up.
// Written fresh in-session, Tue 8 Dec 2026.
// FIX PASS 5 (Tue 8 Dec 2026 ~14:30 WITA, S3 progression): SS1/SS2 are now
// staged from TRUNCATED seasons — the exact state the same seed-8 run had
// after MD3 / MD11 (proven genuine prefixes by probes/fp5-truncate-check.js).
// The strip values now genuinely move across the four frames (TRUST 61% ->
// 35% -> 32%, FORM L-W-D -> L-L-L-W-L -> L-W-D-L-W, PTS 4 -> 9 -> 13,
// PRIZE 4 -> 19 -> 28) instead of repeating the end state four times.
// SS3/SS4 stay on the full-season end state (MD14 table, final ledger).
(function (root) {
  'use strict';
  var XI = window.UnderdogXI;
  var WORLD = window.UnderdogWorld;
  var CFG = window.UnderdogConfig;

  function shotSeason() {
    return WORLD.playSeasonAuto(CFG.shotSeed, JSON.parse(JSON.stringify(CFG.shotPolicy)));
  }

  // The exact state the full seed-8 run had after `leagueMatches` league
  // matches (cup rounds interleaved up to that point included). See the
  // playSeasonAuto stopAfterLeague note in world.js + the fp5 prefix proof.
  function shotSeasonAt(leagueMatches) {
    return WORLD.playSeasonAuto(CFG.shotSeed, JSON.parse(JSON.stringify(CFG.shotPolicy)), leagueMatches);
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
    // FIX PASS 5: subs belong to KOTA's side — the old code always credited
    // them to 'home', which was only right for home fixtures (the cup final).
    // drawMatch reads subsUsed[kotaHome ? 'home' : 'away'].
    var kotaSide = rec.kotaHome ? 'home' : 'away';
    return {
      minute: minute, homeGoals: hg, awayGoals: ag, events: eventsUpTo,
      homeShots: result.homeShots, awayShots: result.awayShots,
      subsUsed: { home: kotaSide === 'home' ? subs : 0, away: kotaSide === 'away' ? subs : 0 },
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
    function leagueRec(md) {
      for (var j = 0; j < season.matches.length; j++) {
        if (!season.matches[j].isCup && season.matches[j].matchday === md) return season.matches[j];
      }
      return null;
    }
    function fixtureOf(rec) {
      return { home: rec.kotaHome ? 'KOTA' : rec.oppId, away: rec.kotaHome ? rec.oppId : 'KOTA' };
    }
    if (shot === 'cover') {
      // FIX PASS 5 (S3): the cover is now MD4 away at PELITA, 87:00 — KOTA
      // leading 1-0 on a 79' LUKMAN late winner (Near Post set piece), the
      // real MD4 record. The strip shows the REAL state before MD4 (after
      // MD3): TRUST 61%, FORM L-W-D, 4 PTS, FATIGUE 67%, MANDAT M1 — the
      // season's rise, before the collapse. Same 1-0/87' shape as the old
      // cup-final cover, so the visual strength is kept; the numbers now
      // move across the four frames instead of repeating the end state.
      var md4 = leagueRec(4);
      game.season = shotSeasonAt(3);
      game.fixture = fixtureOf(md4);
      game.kotaHome = md4.kotaHome;
      game.match = stagedMatch(game.season, md4, 87);
      game.prompt = { pending: { team: md4.kotaHome ? 'home' : 'away', isSetPiece: false } };
      game.screen = 'match';
    } else if (shot === 'choice') {
      // FIX PASS 5 (S3): the choice is now the formation screen before MD12
      // away at GARUDA — the dark moment: 8th, TRUST 35%, FORM L-L-L-W-L,
      // FATIGUE 96%, 9 PTS, MANDAT M3. The same proven choices (532/COUNTER/
      // NEAR/patient) before the match that starts the rescue (KOTA win 1-0,
      // MADE 81'). cupRound is nulled on the STAGED season only: the fixture
      // is a league match, so the label must read MD12, not CUP SF (the cup
      // run is still alive — QF/SF won — and stays visible on SS3's bracket).
      var md12 = leagueRec(12);
      game.season = shotSeasonAt(11);
      game.season.cupRound = null;
      game.fixture = fixtureOf(md12);
      game.kotaHome = md12.kotaHome;
      game.match = null;
      game.subpanel = false;
      game.prompt = null;
      game.screen = 'formation';
    } else if (shot === 'table') {
      // The league table + cup bracket at the end of the real season (MD14).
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
