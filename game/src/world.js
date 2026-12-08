// UNDERDOG XI — season state machine + autoplay (state + step, no DOM).
// Pure logic. Seeded. Works in Node (module.exports) and in the browser (global).
// Written fresh in-session, Tue 8 Dec 2026.
(function (root) {
  'use strict';
  var XI = (typeof window !== 'undefined' && window.UnderdogXI) ||
    (typeof require !== 'undefined' ? require('./sim.js') : null);

  var DEFAULT_CHOICES = { formation: '433', tactic: 'POSSESS', routine: 'NEAR', policy: 'balanced',
    subs: [{ minute: 60, kind: 'attacker', team: 'home' }, { minute: 75, kind: 'fresh', team: 'home' }] };

  function mandateFor(matchday) {
    // matchday is 0-based count of league matches played.
    if (matchday < 4) return { id: 'M1', target: 6, text: 'MANDAT: avoid the bottom 2 by MD4' };
    if (matchday < 8) return { id: 'M2', target: 4, text: 'MANDAT: top 4 by MD8' };
    return { id: 'M3', target: 2, text: 'MANDAT: title race by MD14' };
  }

  function newGame(seed) {
    var season = XI.newSeason(seed || 1);
    season.choices = JSON.parse(JSON.stringify(DEFAULT_CHOICES));
    season.trust = 62;
    season.prize = 0;           // cup points (spend layer currency)
    season.upgradesOwned = [];
    season.cupRound = null;     // 'QF' | 'SF' | 'F' | null
    season.cupOpponent = null;
    season.cupResults = [];
    season.matches = [];        // per-match records (KOTA matches only)
    season.rizkyGoals = 0;
    season.cleanSheets = 0;
    // FIX PASS 6 (SQUAD cumulative carry): the displayed SQUAD is a season
    // ledger number, NOT the engine rating. 62 base, +2 per win, +1 per clean
    // sheet, -2 per injury (permanent), -3 while a player is suspended (next
    // match only, restored once served). Cap 90, floor 50. The engine keeps
    // using squadRating() (the starters' average) — see kotaOpts.
    // SQUAD is the season ledger: 62 base, +2 per win, +1 per clean sheet, -2 per injury, -3 while a player is suspended (cap 90). Match strength is the starters' average rating; the ledger is the story of the season.
    season.carry = 62;
    season.carryInjuries = [];   // {name, match} in order — strip shows the latest
    season.carrySusp = null;     // {name, serveIndex} while a suspension is active
    season.sacked = false;
    season.over = false;
    season.ending = null;       // 'champions' | 'cup winners' | 'mid-table' | 'sacked'
    season.unbeatenRun = 0;
    season.mandate = mandateFor(0);
    return season;
  }

  function kotaFixture(season, matchday) {
    var round = season.fixtures[matchday];
    for (var i = 0; i < round.length; i++) {
      if (round[i].home === 'KOTA' || round[i].away === 'KOTA') return round[i];
    }
    return null;
  }

  function countScorerGoals(result, name) {
    var n = 0;
    for (var i = 0; i < result.events.length; i++) {
      if (result.events[i].type === 'goal' && result.events[i].scorer === name) n++;
    }
    return n;
  }

  function wasDownByTwo(result) {
    // Reconstruct the score timeline from goal events; true if KOTA (home or away)
    // trailed by 2 at any point and eventually won.
    var hg = 0, ag = 0, down2 = false;
    var evs = result.events.slice().sort(function (a, b) { return a.minute - b.minute; });
    var kotaIsHome = result._kotaHome;
    for (var i = 0; i < evs.length; i++) {
      if (evs[i].type !== 'goal') continue;
      if (evs[i].team === 'home') hg++; else ag++;
      var kg = kotaIsHome ? hg : ag, og = kotaIsHome ? ag : hg;
      if (og - kg >= 2) down2 = true;
    }
    var kGoals = kotaIsHome ? hg : ag, oGoals = kotaIsHome ? ag : hg;
    return down2 && kGoals > oGoals;
  }

  function checkFeats(season, rec) {
    var f = season.feats;
    function unlock(id) { if (!f[id]) { f[id] = true; season.featsUnlocked.push(id); } }
    if (wasDownByTwo(rec.result)) unlock('F01');
    if (rec.result.superSubGoal) unlock('F02');
    if (rec.isLeague && rec.kotaGoals === 1 && rec.oppGoals === 0) unlock('F04');
    if (rec.isLeague && rec.oppId === 'RAJAWALI' && rec.kotaGoals > rec.oppGoals) unlock('F05');
    if (season.cupRound === 'F' && rec.isCup) unlock('F06');
    if (XI.positionOf(season, 'KOTA') === 1) unlock('F07');
    if (season.unbeatenRun >= 5) unlock('F08');
    if (rec.result.lateWinner) unlock('F09');
    if (rec.result.setPieceGoals[rec.kotaHome ? 'home' : 'away'] >= 2) unlock('F10');
    if (season.cleanSheets >= 3) unlock('F11');
    if (season.leagueWon || season.cupWon) unlock('F12');
  }

  // Apply a finished KOTA match to the season. Returns the match record.
  function applyMatch(season, fixture, result, isCup) {
    var kotaHome = fixture.home === 'KOTA';
    result._kotaHome = kotaHome;
    var kg = kotaHome ? result.homeGoals : result.awayGoals;
    var og = kotaHome ? result.awayGoals : result.homeGoals;
    var oppId = kotaHome ? fixture.away : fixture.home;
    var outcome = kg > og ? 'W' : kg === og ? 'D' : 'L';

    if (isCup) {
      // Cup ties: a draw goes to penalties.
      var winner = null;
      if (outcome === 'D') {
        var pens = XI.shootout(season.seed * 100 + season.matches.length + 7, fixture.home, fixture.away);
        var kotaPens = kotaHome ? pens.homePens : pens.awayPens;
        var oppPens = kotaHome ? pens.awayPens : pens.homePens;
        winner = pens.winner === (kotaHome ? 'home' : 'away') ? 'KOTA' : oppId;
        result.penalties = { kota: kotaPens, opp: oppPens, winner: winner };
        outcome = winner === 'KOTA' ? 'W' : 'L';
      } else {
        winner = outcome === 'W' ? 'KOTA' : oppId;
      }
      result.cupWinner = winner;
    } else {
      XI.applyResult(season, fixture.home, fixture.away, result.homeGoals, result.awayGoals);
      season.matchday++;
    }

    season.form.push(outcome);
    if (season.form.length > 5) season.form.shift();
    season.goalsFor += kg;
    season.goalsAgainst += og;
    season.points = season.table.KOTA.pts;
    if (og === 0) season.cleanSheets++;
    if (outcome === 'W') season.unbeatenRun++; else if (outcome === 'L') season.unbeatenRun = 0; else season.unbeatenRun++;
    season.rizkyGoals += countScorerGoals(result, 'RIZKY');
    season.fatigue = kotaHome ? result.fatigueNextHome : result.fatigueNextAway;

    // Squad write-back: injuries (-2 rating) and red cards (-3 next match).
    if (result.injury && result.injury.team === (kotaHome ? 'home' : 'away')) {
      var pool = season.squad.filter(function (p) { return !p.sub && !p.injured; });
      if (pool.length) {
        var idx = (season.seed + season.matches.length) % pool.length;
        pool[idx].injured = true;
        pool[idx].rating = Math.max(50, pool[idx].rating - 2);
        result.injuredPlayer = pool[idx].name;
      }
    }
    if (result.redCard && result.redCard.team === (kotaHome ? 'home' : 'away')) {
      var pool2 = season.squad.filter(function (p) { return !p.sub && !p.suspended; });
      if (pool2.length) {
        var idx2 = (season.seed * 3 + season.matches.length) % pool2.length;
        pool2[idx2].suspended = true;
        result.suspendedPlayer = pool2[idx2].name;
      }
    }
    // Suspended players sit out the NEXT match (rating -3 while suspended, then cleared).
    season.squad.forEach(function (p) {
      if (p.suspended && p._suspendedFor !== season.matches.length) { p._suspendedFor = season.matches.length; }
    });

    // Trust + prize.
    if (isCup) {
      season.trust += outcome === 'W' ? 8 : -6;
      season.prize += outcome === 'W' ? 5 : 1;
    } else {
      season.trust += outcome === 'W' ? 6 : outcome === 'D' ? 1 : -8;
      season.prize += outcome === 'W' ? 3 : outcome === 'D' ? 1 : 0;
    }
    // Mandate checks.
    if (!isCup) {
      var md = season.matchday;
      if (md === 4 || md === 8 || md === 14) {
        var pos = XI.positionOf(season, 'KOTA');
        var target = md === 4 ? 6 : md === 8 ? 4 : 2;
        if (pos > target) season.trust -= 10;
        season.mandate = mandateFor(md);
      }
    }
    season.trust = Math.max(0, Math.min(100, season.trust));
    if (season.trust <= 0) { season.sacked = true; season.over = true; season.ending = 'sacked'; }

    // FIX PASS 6: update the cumulative SQUAD carry. Current match index is
    // season.matches.length (the rec is pushed below). A red card's -3 is
    // active for the next match only: serveIndex is the index of the match
    // that serves it; when that match is applied, +3 restores it first.
    // Injury -2 is permanent. Wins/clean sheets count league + cup alike.
    if (season.carrySusp && season.carrySusp.serveIndex === season.matches.length) {
      season.carry = Math.min(90, season.carry + 3);
      season.carrySusp = null;
    }
    if (outcome === 'W') season.carry += 2;
    if (og === 0) season.carry += 1;
    if (result.injuredPlayer) {
      season.carry -= 2;
      season.carryInjuries.push({ name: result.injuredPlayer, match: season.matches.length });
    }
    if (result.suspendedPlayer) {
      season.carry -= 3;
      season.carrySusp = { name: result.suspendedPlayer, serveIndex: season.matches.length + 1 };
    }
    season.carry = Math.max(50, Math.min(90, season.carry));

    if (isCup) season.cupResults.push({ round: season.cupRound, opp: oppId, score: kg + '-' + og, outcome: outcome });
    var rec = {
      matchday: season.matchday, isCup: !!isCup, isLeague: !isCup, cupRound: isCup ? season.cupRound : null,
      oppId: oppId, kotaHome: kotaHome, kotaGoals: kg, oppGoals: og, outcome: outcome,
      result: result, trust: season.trust, fatigue: season.fatigue,
      position: XI.positionOf(season, 'KOTA'), points: season.points,
      weakestLink: XI.weakestLink(season)
    };
    season.matches.push(rec);
    season.featsUnlocked = season.featsUnlocked || [];
    checkFeats(season, rec);
    season.ledger.push({
      md: rec.matchday, opp: oppId, score: kg + '-' + og, outcome: outcome,
      position: rec.position, points: rec.points, form: season.form.join('-'),
      topScorer: 'RIZKY ' + season.rizkyGoals + ' GOALS',
      matchesLeft: 14 - season.matchday + (season.cupRound === 'F' ? 0 : 0)
    });
    return rec;
  }

  // Simulate the other fixtures of a league matchday (aggregate, seeded).
  function playOtherFixtures(season, matchday) {
    var round = season.fixtures[matchday];
    for (var i = 0; i < round.length; i++) {
      var f = round[i];
      if (f.home === 'KOTA' || f.away === 'KOTA') continue;
      var r = XI.simulateAggregate(season.seed * 1000 + matchday * 10 + i, f.home, f.away);
      XI.applyResult(season, f.home, f.away, r.homeGoals, r.awayGoals);
    }
  }

  // Cup opponent draw: seeded pick from the other 7 teams.
  function cupOpponent(season, round) {
    var others = XI.TEAMS.filter(function (t) { return t.id !== 'KOTA'; });
    var idx = (season.seed * 7 + (round === 'QF' ? 1 : round === 'SF' ? 3 : 5)) % others.length;
    return others[idx].id;
  }

  // Full-season autopilot (batch): fixed choices, deterministic. Returns the season.
  // stopAfterLeague (optional, default 14): play only that many league matches
  // and stop — the returned season is the EXACT state the full run had at that
  // point (every RNG seed is a function of the matchday, never of later
  // matches), so a truncated season is a genuine prefix, never a mock-up.
  // Used by the shot staging to render real mid-season states (fix pass 5).
  function playSeasonAuto(seed, choices, stopAfterLeague) {
    var stopMd = (typeof stopAfterLeague === 'number') ? stopAfterLeague : 14;
    var season = newGame(seed);
    season.choices = choices || JSON.parse(JSON.stringify(DEFAULT_CHOICES));
    var ch = season.choices;
    function kotaOpts(fixture, md) {
      var kotaHome = fixture.home === 'KOTA';
      var oppId = kotaHome ? fixture.away : fixture.home;
      var opp = XI.teamById(oppId);
      return {
        seed: seed * 100 + md * 3 + (kotaHome ? 1 : 2),
        homeId: fixture.home, awayId: fixture.away,
        homeRating: kotaHome ? XI.squadRating(season.squad) : opp.rating,
        awayRating: kotaHome ? opp.rating : XI.squadRating(season.squad),
        homeFormation: kotaHome ? ch.formation : '442',
        awayFormation: kotaHome ? '442' : ch.formation,
        homeTactic: kotaHome ? ch.tactic : 'POSSESS',
        awayTactic: kotaHome ? 'POSSESS' : ch.tactic,
        routine: ch.routine, policy: ch.policy,
        subPlan: ch.subs.map(function (s) { return { minute: s.minute, kind: s.kind, team: kotaHome ? 'home' : 'away' }; }),
        homePlayers: kotaHome ? season.squad : null,
        awayPlayers: kotaHome ? null : season.squad,
        homeFatigue: kotaHome ? season.fatigue : 55,
        awayFatigue: kotaHome ? 55 : season.fatigue,
        upgrades: { home: kotaHome ? season.upgradesOwned : [], away: kotaHome ? [] : season.upgradesOwned }
      };
    }
    for (var md = 0; md < stopMd; md++) {
      if (season.sacked) break;
      var fixture = kotaFixture(season, md);
      playOtherFixtures(season, md);
      var result = XI.simulateMatch(kotaOpts(fixture, md));
      applyMatch(season, fixture, result, false);
      // Cup rounds interleaved: QF after MD4, SF after MD9 (only if still alive),
      // F after MD14 (only if still alive). A lost tie ends the cup run.
      if (md === 4 || (md === 9 && season.cupRound)) {
        var round = md === 4 ? 'QF' : 'SF';
        season.cupRound = round;
        var opp = cupOpponent(season, round);
        var cupFixture = { home: 'KOTA', away: opp };
        var cupResult = XI.simulateMatch(kotaOpts(cupFixture, 40 + md));
        applyMatch(season, cupFixture, cupResult, true);
        if (cupResult.cupWinner !== 'KOTA') { season.cupRound = null; }
      }
      if (season.sacked) break;
    }
    if (stopMd >= 14 && !season.sacked) {
      // Cup final after MD14 (only if still alive in the cup).
      if (season.cupRound) {
        season.cupRound = 'F';
        var oppF = cupOpponent(season, 'F');
        var finalFixture = { home: 'KOTA', away: oppF };
        var finalResult = XI.simulateMatch(kotaOpts(finalFixture, 99));
        applyMatch(season, finalFixture, finalResult, true);
        season.cupWon = finalResult.cupWinner === 'KOTA';
      }
      season.leagueWon = XI.positionOf(season, 'KOTA') === 1;
      season.over = true;
      if (season.leagueWon || season.cupWon) {
        season.ending = season.cupWon ? 'cup winners' : 'champions';
        if (!season.feats.F12) { season.feats.F12 = true; season.featsUnlocked.push('F12'); }
      } else {
        season.ending = 'mid-table';
      }
      // Golden Boot: RIZKY top scorer of the league? (KOTA-internal: most KOTA goals.)
      var top = 0;
      season.squad.forEach(function (p) { if ((p.goals || 0) > top) top = p.goals || 0; });
      if (season.rizkyGoals >= 8) { if (!season.feats.F03) { season.feats.F03 = true; season.featsUnlocked.push('F03'); } }
    }
    return season;
  }

  function ordinal(n) {
    if (n === 1) return '1ST';
    if (n === 2) return '2ND';
    if (n === 3) return '3RD';
    return n + 'TH';
  }
  function ledgerNumbers(season) {
    return {
      position: ordinal(XI.positionOf(season, 'KOTA')) + ' / 8',
      points: season.points + ' PTS',
      goals: season.goalsFor + '-' + season.goalsAgainst,
      squad: (typeof season.carry === 'number' ? season.carry : XI.squadRating(season.squad)) + '/90',
      form: season.form.join('-') || '-',
      topScorer: 'RIZKY ' + season.rizkyGoals + ' GOALS',
      matchesLeft: Math.max(0, 14 - season.matchday) + ' LEFT',
      trust: season.trust + '%',
      prize: season.prize + ' PTS'
    };
  }

  function countElements() {
    // Breadth count, verified from the tables (not hand-waved).
    return {
      teams: XI.TEAMS.length, players: XI.PLAYERS.length,
      formations: XI.FORMATIONS.length, tactics: XI.TACTICS.length,
      setPieces: XI.SET_PIECES.length, competitions: 2, feats: XI.FEATS.length,
      matchdays: 14, stadiums: XI.STADIUMS.length, matchEvents: XI.MATCH_EVENTS.length,
      trophies: XI.TROPHIES.length, cupRounds: XI.CUP_ROUNDS.length, roles: XI.ROLES.length,
      total: XI.TEAMS.length + XI.PLAYERS.length + XI.FORMATIONS.length + XI.TACTICS.length +
        XI.SET_PIECES.length + 2 + XI.FEATS.length + 14 + XI.STADIUMS.length +
        XI.MATCH_EVENTS.length + XI.TROPHIES.length + XI.CUP_ROUNDS.length + XI.ROLES.length
    };
  }

  var API = {
    DEFAULT_CHOICES: DEFAULT_CHOICES, mandateFor: mandateFor, newGame: newGame,
    kotaFixture: kotaFixture, applyMatch: applyMatch, playOtherFixtures: playOtherFixtures,
    cupOpponent: cupOpponent, playSeasonAuto: playSeasonAuto,
    ledgerNumbers: ledgerNumbers, countElements: countElements, checkFeats: checkFeats
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.UnderdogWorld = API;
})(typeof window !== 'undefined' ? window : globalThis);
