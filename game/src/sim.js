// UNDERDOG XI — deterministic match + season simulation core.
// Pure logic, no DOM. Seeded RNG only (mulberry32). Zero Math.random / Date.now.
// Written fresh in-session, Tue 8 Dec 2026, for the make.fun soccer bounty.
// Loaded by the game in the browser (classic script) and by the Node probes.
(function (root) {
  'use strict';

  // ---------- Seeded RNG ----------
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hashSeed(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }

  // ---------- Data tables (parametric breadth) ----------
  var TEAMS = [
    { id: 'KOTA',    name: 'KOTA FC',        short: 'KOTA', rating: 62, color: '#0fd6c2', stadium: 'Stadion Kota' },
    { id: 'RAJAWALI',name: 'Rajawali United',short: 'RJW',  rating: 78, color: '#e5484d', stadium: 'Stadion Rajawali' },
    { id: 'PELITA',  name: 'Pelita Jaya',    short: 'PLT',  rating: 76, color: '#f5a524', stadium: 'Stadion Pelita' },
    { id: 'BAYU',    name: 'Bayu Putra',     short: 'BYP',  rating: 74, color: '#4c9aff', stadium: 'Stadion Bayu' },
    { id: 'SINAR',   name: 'Sinar Timur',    short: 'SNT',  rating: 71, color: '#7c5cff', stadium: 'Stadion Sinar' },
    { id: 'GARUDA',  name: 'Garuda Muda',    short: 'GRD',  rating: 69, color: '#22c55e', stadium: 'Stadion Garuda' },
    { id: 'OMBak',   name: 'Ombak Selatan',  short: 'OMB',  rating: 67, color: '#38bdf8', stadium: 'Stadion Ombak' },
    { id: 'TELUK',   name: 'Teluk Biru',     short: 'TLK',  rating: 65, color: '#f472b6', stadium: 'Stadion Teluk' }
  ];
  // Fix the mixed-case id above (kept readable in source, normalized at load).
  TEAMS[6].id = 'OMBAK';

  // THE SQUAD — 16 players, 11 starters + 5 subs. Team rating 62/90.
  var PLAYERS = [
    { id: 'GK1',  name: 'ARIF',   pos: 'GK', rating: 65, form: 0, sub: false },
    { id: 'DF1',  name: 'DEDI',   pos: 'DF', rating: 62, form: 0, sub: false },
    { id: 'DF2',  name: 'FAJAR',  pos: 'DF', rating: 61, form: 0, sub: false },
    { id: 'DF3',  name: 'GILANG', pos: 'DF', rating: 61, form: 0, sub: false },
    { id: 'DF4',  name: 'HADI',   pos: 'DF', rating: 60, form: 0, sub: false },
    { id: 'MF1',  name: 'ILHAM',  pos: 'MF', rating: 63, form: 0, sub: false },
    { id: 'MF2',  name: 'JOKO',   pos: 'MF', rating: 62, form: 0, sub: false },
    { id: 'MF3',  name: 'KARIM',  pos: 'MF', rating: 60, form: 0, sub: false },
    { id: 'FW1',  name: 'RIZKY',  pos: 'FW', rating: 69, form: 0, sub: false, topScorer: true },
    { id: 'FW2',  name: 'LUKMAN', pos: 'FW', rating: 63, form: 0, sub: false },
    { id: 'FW3',  name: 'MADE',   pos: 'FW', rating: 61, form: 0, sub: false },
    { id: 'SUB1', name: 'BAYU',   pos: 'FW', rating: 66, form: 0, sub: true, superSub: true },
    { id: 'SUB2', name: 'NANDA',  pos: 'MF', rating: 62, form: 0, sub: true },
    { id: 'SUB3', name: 'PUTRA',  pos: 'DF', rating: 63, form: 0, sub: true },
    { id: 'SUB4', name: 'SATRIA', pos: 'FW', rating: 60, form: 0, sub: true },
    { id: 'SUB5', name: 'YUDI',   pos: 'GK', rating: 58, form: 0, sub: true }
  ];

  var FORMATIONS = [
    { id: '433',  name: '4-3-3', atk: 1.12, def: 0.92, drain: 1.15, blurb: '+attack, -defence' },
    { id: '442',  name: '4-4-2', atk: 1.00, def: 1.00, drain: 1.00, blurb: 'balanced shape' },
    { id: '532',  name: '5-3-2', atk: 0.92, def: 1.14, drain: 0.90, blurb: '+defence, -attack' },
    { id: '352',  name: '3-5-2', atk: 1.08, def: 0.96, drain: 1.05, blurb: 'midfield overload' },
    { id: '4231', name: '4-2-3-1', atk: 1.06, def: 1.02, drain: 1.00, blurb: 'one creator behind the striker' },
    { id: '343',  name: '3-4-3', atk: 1.16, def: 0.88, drain: 1.20, blurb: 'all-out attack, exposed at the back' }
  ];

  var TACTICS = [
    { id: 'PRESS', name: 'High Press', chance: 1.15, conv: 0.95, drain: 1.20, blurb: 'win it high, burn energy' },
    { id: 'COUNTER', name: 'Counter Attack', chance: 0.90, conv: 1.12, drain: 0.95, blurb: 'fewer chances, sharper ones' },
    { id: 'POSSESS', name: 'Possession', chance: 0.95, conv: 1.05, drain: 0.90, blurb: 'keep the ball, pick the moment' },
    { id: 'BUS',   name: 'Park the Bus', chance: 0.80, conv: 0.90, drain: 0.85, blurb: 'defend deep, frustrate them' }
  ];

  // Set pieces: conversion chance + counter-attack risk conceded on a failed routine.
  var SET_PIECES = [
    { id: 'NEAR',  name: 'Near Post',  conv: 0.34, counter: 0.10, blurb: 'high chance, counter risk' },
    { id: 'FAR',   name: 'Far Post',   conv: 0.28, counter: 0.05, blurb: 'second ball, safer' },
    { id: 'DIRECT',name: 'Direct',     conv: 0.24, counter: 0.02, blurb: 'shoot on sight' },
    { id: 'CROSS', name: 'Cross',      conv: 0.16, counter: 0.03, blurb: 'whip it in, low risk' },
    { id: 'PEN',   name: 'Penalty',    conv: 0.75, counter: 0.00, blurb: 'twelve yards, one taker' }
  ];

  var FEATS = [
    { id: 'F01', name: 'COMEBACK KINGS', desc: 'Win from 0-2 down' },
    { id: 'F02', name: 'SUPER-SUB', desc: 'A substitute scores' },
    { id: 'F03', name: 'GOLDEN BOOT', desc: 'RIZKY finishes top scorer' },
    { id: 'F04', name: 'CLEAN SHEET', desc: 'Win 1-0 without conceding' },
    { id: 'F05', name: 'DERBY DAY', desc: 'Beat Rajawali United' },
    { id: 'F06', name: 'CUP RUN', desc: 'Reach the cup final' },
    { id: 'F07', name: 'TOP OF THE TABLE', desc: 'Lead the league after any matchday' },
    { id: 'F08', name: 'UNBEATEN FIVE', desc: 'Five matches without defeat' },
    { id: 'F09', name: 'LATE WINNER', desc: 'Score the winner after 80:00' },
    { id: 'F10', name: 'SET-PIECE KINGS', desc: 'Score twice from set pieces in one match' },
    { id: 'F11', name: 'IRON DEFENCE', desc: 'Three clean sheets in a season' },
    { id: 'F12', name: 'CHAMPIONS', desc: 'Win the league or lift the cup' }
  ];

  var STADIUMS = TEAMS.map(function (t) { return t.stadium; });
  var MATCH_EVENTS = ['goal', 'penalty', 'red card', 'injury', 'save of the match'];
  var TROPHIES = ['League Title', 'Cup', 'Golden Boot'];
  var CUP_ROUNDS = ['QF', 'SF', 'F'];
  var ROLES = ['GK', 'DF', 'MF', 'FW'];

  var MANDATES = [
    { phase: 'MD1-4',  text: 'MANDAT: avoid the bottom 2 by MD4' },
    { phase: 'MD5-8',  text: 'MANDAT: top 4 by MD8' },
    { phase: 'MD9-14', text: 'MANDAT: title race by MD14' }
  ];

  // Training upgrades (spend layer, P5-gated): 3 upgrades, funded by prize money.
  var UPGRADES = [
    { id: 'FIN', name: 'Finishing School', cost: 3, effect: 'shooting +3', atk: 1.10, def: 1.00, drain: 1.00 },
    { id: 'FIT', name: 'Fitness Camp', cost: 3, effect: 'stamina +3', atk: 1.00, def: 1.00, drain: 0.75 },
    { id: 'DEF', name: 'Defensive Drill', cost: 3, effect: 'defence +3', atk: 1.00, def: 1.10, drain: 1.00 }
  ];

  // ---------- Helpers ----------
  function teamById(id) {
    for (var i = 0; i < TEAMS.length; i++) if (TEAMS[i].id === id) return TEAMS[i];
    return TEAMS[0];
  }
  function formationById(id) {
    for (var i = 0; i < FORMATIONS.length; i++) if (FORMATIONS[i].id === id) return FORMATIONS[i];
    return FORMATIONS[1];
  }
  function tacticById(id) {
    for (var i = 0; i < TACTICS.length; i++) if (TACTICS[i].id === id) return TACTICS[i];
    return TACTICS[2];
  }
  function setPieceById(id) {
    for (var i = 0; i < SET_PIECES.length; i++) if (SET_PIECES[i].id === id) return SET_PIECES[i];
    return SET_PIECES[0];
  }
  function squadRating(players) {
    var s = 0, n = 0;
    for (var i = 0; i < players.length; i++) { if (!players[i].sub) { s += players[i].rating; n++; } }
    return Math.round(s / Math.max(1, n));
  }
  function clonePlayers(players) {
    return players.map(function (p) {
      return { id: p.id, name: p.name, pos: p.pos, rating: p.rating, form: p.form || 0,
        sub: !!p.sub, superSub: !!p.superSub, topScorer: !!p.topScorer,
        injured: !!p.injured, suspended: !!p.suspended, goals: p.goals || 0 };
    });
  }
  function pickScorer(rng, players, isSetPiece) {
    // Weighted by position (FW most likely) and rating.
    var pool = players.filter(function (p) { return !p.sub && !p.injured && !p.suspended; });
    var weights = pool.map(function (p) {
      var w = p.pos === 'FW' ? 3.0 : p.pos === 'MF' ? 1.4 : p.pos === 'DF' ? 0.5 : 0.08;
      if (isSetPiece && p.pos === 'DF') w *= 2.0;
      return w * (0.7 + p.rating / 100);
    });
    var total = 0; for (var i = 0; i < weights.length; i++) total += weights[i];
    var r = rng() * total;
    for (var j = 0; j < pool.length; j++) { r -= weights[j]; if (r <= 0) return pool[j]; }
    return pool[pool.length - 1];
  }

  // ---------- Fixtures: 8-team home-and-away round robin, 14 matchdays ----------
  function buildFixtures(seed) {
    var rng = mulberry32(hashSeed('fixtures-' + seed));
    var ids = TEAMS.map(function (t) { return t.id; });
    var rounds = [];
    // Circle method for 7 rounds, then reverse fixtures for 7 more.
    var arr = ids.slice();
    for (var r = 0; r < 7; r++) {
      var round = [];
      for (var i = 0; i < 4; i++) {
        var h = arr[i], a = arr[7 - i];
        if (r % 2 === 0) round.push({ home: h, away: a });
        else round.push({ home: a, away: h });
      }
      rounds.push(round);
      arr.splice(1, 0, arr.pop());
    }
    var out = [];
    for (var k = 0; k < 7; k++) {
      out.push(rounds[k]);
      var rev = rounds[k].map(function (f) { return { home: f.away, away: f.home }; });
      out.push(rev);
    }
    // Shuffle matchday order deterministically (keep MD count 14).
    for (var s = out.length - 1; s > 0; s--) {
      var j = Math.floor(rng() * (s + 1));
      var tmp = out[s]; out[s] = out[j]; out[j] = tmp;
    }
    return out; // 14 matchdays x 4 fixtures
  }

  // ---------- Match simulation (per-minute, 90 minutes) ----------
  // Stepwise engine: createMatch(opts) returns a live match object.
  //   m.step()            — advance one minute, auto-resolving chances (batch path).
  //   m.stepInteractive() — advance one minute, but STOP before resolving an
  //                         interactive-team chance and return {pending} so the
  //                         game can ask the player (shoot/pass/dribble, routine).
  //   m.resolvePending(choice) — resolve the pending chance with the player's
  //                         choice, then finish the minute. RNG draw order is
  //                         identical to the batch path, so autopilot == batch.
  // opts: {seed, homeId, awayId, homeRating, awayRating, homeFormation, awayFormation,
  //  homeTactic, awayTactic, routine, policy ('early'|'patient'|'balanced'),
  //  subPlan: [{minute, kind: 'attacker'|'defender'|'fresh', team: 'home'|'away'}],
  //  startMinute, startHome, startAway, homeFatigue, awayFatigue, interactiveTeam,
  //  homePlayers, awayPlayers, upgrades: {home: [ids], away: [ids]}}
  function createMatch(opts) {
    var seed = opts.seed || 1;
    var rng = mulberry32(hashSeed('match-' + seed + '-' + (opts.homeId || 'H') + '-' + (opts.awayId || 'A') + '-' + (opts.startMinute || 0)));
    var hf = formationById(opts.homeFormation || '442');
    var af = formationById(opts.awayFormation || '442');
    var ht = tacticById(opts.homeTactic || 'POSSESS');
    var at = tacticById(opts.awayTactic || 'POSSESS');
    var baseRoutine = setPieceById(opts.routine || 'NEAR');
    var policy = opts.policy || 'balanced';
    var interactiveTeam = opts.interactiveTeam || 'home';
    var homeRating = opts.homeRating != null ? opts.homeRating : teamById(opts.homeId || 'KOTA').rating;
    var awayRating = opts.awayRating != null ? opts.awayRating : teamById(opts.awayId || 'RAJAWALI').rating;

    var upH = (opts.upgrades && opts.upgrades.home) || [];
    var upA = (opts.upgrades && opts.upgrades.away) || [];
    function upMod(list, key) {
      var m = 1;
      for (var i = 0; i < list.length; i++) {
        for (var j = 0; j < UPGRADES.length; j++) if (UPGRADES[j].id === list[i]) m *= UPGRADES[j][key];
      }
      return m;
    }
    var homeAtk = homeRating * hf.atk * upMod(upH, 'atk');
    var homeDef = homeRating * hf.def * upMod(upH, 'def');
    var awayAtk = awayRating * af.atk * upMod(upA, 'atk');
    var awayDef = awayRating * af.def * upMod(upA, 'def');

    // Season fatigue (opts) is the START of match tiredness; it rises ~8% per match.
    var homeFatigue = opts.homeFatigue != null ? opts.homeFatigue : 55;
    var awayFatigue = opts.awayFatigue != null ? opts.awayFatigue : 55;
    var homeSeasonFatigue = homeFatigue, awaySeasonFatigue = awayFatigue;
    var homeDrain = hf.drain * ht.drain * upMod(upH, 'drain');
    var awayDrain = af.drain * at.drain * upMod(upA, 'drain');

    var m = {
      minute: opts.startMinute || 0,
      homeGoals: opts.startHome || 0,
      awayGoals: opts.startAway || 0,
      events: [],
      homeShots: 0, awayShots: 0,
      subsUsed: { home: 0, away: 0 },
      causes: [],
      setPieceGoals: { home: 0, away: 0 },
      setPieceChances: { home: 0, away: 0 },
      counterGoals: { home: 0, away: 0 },
      redCard: null, injury: null, lateWinner: false, superSubGoal: false,
      pending: null, dribbleBonus: { home: 0, away: 0 },
      homeFatigue: homeFatigue, awayFatigue: awayFatigue
    };
    var subPlan = opts.subPlan || [];
    var freshBoost = { home: 0, away: 0 };
    var subAtk = { home: 1, away: 1 };
    var subDef = { home: 1, away: 1 };
    // A team without a passed squad gets NO squad (scorer falls back to 'XXX 9').
    // Defaulting to KOTA's PLAYERS mis-attributes opponent goals to KOTA players.
    var homePlayers = opts.homePlayers ? clonePlayers(opts.homePlayers) : null;
    var awayPlayers = opts.awayPlayers ? clonePlayers(opts.awayPlayers) : null;

    function fatigueFactor(f) { return f >= 80 ? 0.65 : f >= 70 ? 0.82 : 1.0; }
    // Policy interacts with shape: an attacking shape creates the space that makes
    // shooting early pay; a solid shape sustains the patient build-up. This is what
    // makes the formation choice change the OPTIMAL policy (P1), not just the score.
    function policyMod(pol, formation) {
      if (pol === 'early') {
        var ch = 1.30 + (formation.atk >= 1.10 ? 0.15 : 0);
        return { chance: ch, conv: 0.78 };
      }
      if (pol === 'patient') {
        var cv = 1.20 + (formation.def >= 1.10 ? 0.15 : 0);
        return { chance: 0.85, conv: cv };
      }
      return { chance: 1.0, conv: 1.0 };
    }
    var pmHome = policyMod(policy, hf);
    var pmAway = { chance: 1.0, conv: 1.0 }; // opponents play balanced

    function sideState(team) {
      if (team === 'home') {
        return { team: 'home', atk: homeAtk * subAtk.home, oppDef: awayDef * subDef.away,
          tactic: ht, fatigue: m.homeFatigue, boost: freshBoost.home,
          pm: pmHome, rating: homeRating, formation: hf };
      }
      return { team: 'away', atk: awayAtk * subAtk.away, oppDef: homeDef * subDef.home,
        tactic: at, fatigue: m.awayFatigue, boost: freshBoost.away,
        pm: pmAway, rating: awayRating, formation: af };
    }

    function applySubs() {
      var minute = m.minute;
      for (var s = 0; s < subPlan.length; s++) {
        var sp = subPlan[s];
        if (sp.minute === minute && m.subsUsed[sp.team] < 3) {
          m.subsUsed[sp.team]++;
          if (sp.team === 'home') { m.homeFatigue = Math.max(30, m.homeFatigue - 15); freshBoost.home = 20; }
          else { m.awayFatigue = Math.max(30, m.awayFatigue - 15); freshBoost.away = 20; }
          if (sp.kind === 'attacker') subAtk[sp.team] *= 1.12;
          else if (sp.kind === 'defender') subDef[sp.team] *= 1.12;
          else if (sp.kind === 'fresh') {
            if (sp.team === 'home') m.homeFatigue = Math.max(30, m.homeFatigue - 6);
            else m.awayFatigue = Math.max(30, m.awayFatigue - 6);
          }
          m.events.push({ minute: minute, type: 'sub', team: sp.team, text: 'SUB ' + m.subsUsed[sp.team] + '/3 - ' + sp.kind });
        }
      }
      if (freshBoost.home > 0) freshBoost.home--;
      if (freshBoost.away > 0) freshBoost.away--;
      // Match tiredness rises per minute.
      m.homeFatigue = Math.min(96, m.homeFatigue + 0.42 * homeDrain);
      m.awayFatigue = Math.min(96, m.awayFatigue + 0.42 * awayDrain);
    }

    // Roll whether a side gets a chance this minute; if yes, roll set-piece or open
    // play. Returns null (no chance) or a pending chance {team, isSetPiece}.
    function rollChance(team) {
      var sd = sideState(team);
      var chanceP = 0.028 * (sd.atk / sd.oppDef) * sd.tactic.chance * sd.pm.chance *
        fatigueFactor(sd.fatigue) * (sd.boost > 0 ? 1.12 : 1.0) * (1 + (m.dribbleBonus[team] || 0));
      if (rng() >= chanceP) return null;
      var isSetPiece = rng() < 0.22;
      if (isSetPiece) { if (team === 'home') m.setPieceChances.home++; else m.setPieceChances.away++; }
      return { team: team, isSetPiece: isSetPiece };
    }

    // Resolve a pending chance. choice: {policy: 'early'|'patient'|'balanced'|'dribble',
    // routine: routine id (set pieces only)}. Dribble declines an open-play chance
    // and buys a better chance next minute.
    function resolveChance(pending, choice) {
      var team = pending.team;
      var sd = sideState(team);
      var minute = m.minute;
      if (choice && choice.policy === 'dribble' && !pending.isSetPiece) {
        m.dribbleBonus[team] = 0.15;
        m.events.push({ minute: minute, type: 'dribble', team: team, text: 'DRIBBLE ' + minute + "' - kept the ball, worked a better opening" });
        return;
      }
      m.dribbleBonus[team] = 0;
      var routine = (choice && choice.routine) ? setPieceById(choice.routine) : baseRoutine;
      var pm = (choice && choice.policy) ? policyMod(choice.policy, sd.formation) : sd.pm;
      var conv;
      if (pending.isSetPiece) {
        conv = routine.conv * (sd.rating / 68) * fatigueFactor(sd.fatigue) * pm.conv;
        if (sd.boost > 0) conv *= 1.15;
      } else {
        conv = 0.26 * (sd.rating / 68) * sd.tactic.conv * pm.conv * fatigueFactor(sd.fatigue);
        if (sd.boost > 0) conv *= 1.15;
      }
      if (team === 'home') m.homeShots++; else m.awayShots++;
      if (rng() < conv) {
        var scorer = team === 'home'
          ? (homePlayers ? pickScorer(rng, homePlayers, pending.isSetPiece) : { name: teamById(opts.homeId || 'KOTA').short + ' 9', id: 'OPP' })
          : (awayPlayers ? pickScorer(rng, awayPlayers, pending.isSetPiece) : { name: teamById(opts.awayId || 'RAJAWALI').short + ' 9', id: 'OPP' });
        var kind = pending.isSetPiece ? 'set piece (' + routine.name + ')' : 'open play';
        if (team === 'home') {
          m.homeGoals++;
          if (pending.isSetPiece) m.setPieceGoals.home++;
          if (minute >= 80 && m.homeGoals > m.awayGoals) m.lateWinner = true;
          if (m.subsUsed.home > 0 && scorer.sub) m.superSubGoal = true;
        } else {
          m.awayGoals++;
          if (pending.isSetPiece) m.setPieceGoals.away++;
          if (minute >= 80 && m.awayGoals > m.homeGoals) m.lateWinner = true;
        }
        m.events.push({ minute: minute, type: 'goal', team: team, scorer: scorer.name, kind: kind,
          text: 'GOAL ' + minute + "' - " + scorer.name + ' (' + kind + ')' });
        if (pending.isSetPiece) m.causes.push('goal from the ' + routine.name.toLowerCase() + ' routine');
        else m.causes.push('goal from open play');
        if (minute >= 80) m.causes.push('late goal at ' + minute + "'");
      } else if (pending.isSetPiece && rng() < routine.counter) {
        if (team === 'home') {
          m.awayGoals++; m.counterGoals.away++;
          m.events.push({ minute: minute, type: 'goal', team: 'away', scorer: 'COUNTER', kind: 'counter attack',
            text: 'GOAL ' + minute + ' - counter attack after a failed set piece' });
        } else {
          m.homeGoals++; m.counterGoals.home++;
          m.events.push({ minute: minute, type: 'goal', team: 'home', scorer: 'COUNTER', kind: 'counter attack',
            text: 'GOAL ' + minute + ' - counter attack after a failed set piece' });
        }
        m.causes.push('conceded on the counter after a set piece');
      }
    }

    function finish() {
      var possHome = Math.round(50 + (homeRating - awayRating) * 0.4 + (ht.id === 'POSSESS' ? 6 : ht.id === 'BUS' ? -6 : 0));
      possHome = Math.max(32, Math.min(68, possHome));
      if (rng() < 0.06) {
        var side = rng() < 0.5 ? 'home' : 'away';
        m.redCard = { team: side, minute: 20 + Math.floor(rng() * 65) };
        m.events.push({ minute: m.redCard.minute, type: 'red', team: side, text: 'RED CARD ' + m.redCard.minute + "' - " + side + ' down to 10' });
        m.causes.push('red card at ' + m.redCard.minute + "'");
      }
      var fatigueNextHome = Math.min(96, homeSeasonFatigue + 8 - 2 * m.subsUsed.home);
      var fatigueNextAway = Math.min(96, awaySeasonFatigue + 8 - 2 * m.subsUsed.away);
      var endFatigue = Math.max(fatigueNextHome, fatigueNextAway);
      if (endFatigue >= 80 && rng() < 0.30) {
        m.injury = { team: fatigueNextHome >= fatigueNextAway ? 'home' : 'away', severity: 2 };
        m.events.push({ minute: 90, type: 'injury', team: m.injury.team, text: 'INJURY - a tired player pulls up (-2 rating)' });
        m.causes.push('injury to a tired player (-2 rating)');
      }
      if (m.causes.length === 0) m.causes.push('a tight match decided by one moment');
      var result = m.homeGoals > m.awayGoals ? 'home' : m.homeGoals < m.awayGoals ? 'away' : 'draw';
      return {
        homeGoals: m.homeGoals, awayGoals: m.awayGoals, result: result,
        events: m.events, homeShots: m.homeShots, awayShots: m.awayShots,
        possessionHome: possHome, causes: m.causes,
        setPieceGoals: m.setPieceGoals, setPieceChances: m.setPieceChances, counterGoals: m.counterGoals,
        redCard: m.redCard, injury: m.injury, lateWinner: m.lateWinner, superSubGoal: m.superSubGoal,
        subsUsed: m.subsUsed, endFatigueHome: Math.round(m.homeFatigue), endFatigueAway: Math.round(m.awayFatigue),
        fatigueNextHome: fatigueNextHome, fatigueNextAway: fatigueNextAway,
        scorers: m.events.filter(function (e) { return e.type === 'goal'; }).map(function (e) { return e.scorer; })
      };
    }

    // Advance one minute, auto-resolving chances with the base policy/routine.
    function step() {
      if (m.minute >= 90) return null;
      m.minute++;
      applySubs();
      var cH = rollChance('home');
      if (cH) resolveChance(cH, null);
      var cA = rollChance('away');
      if (cA) resolveChance(cA, null);
      return m.minute;
    }

    // Advance one minute for interactive play: stop before resolving an
    // interactive-team chance; the caller resolves it via resolvePending().
    function stepInteractive() {
      if (m.minute >= 90) return null;
      m.minute++;
      applySubs();
      var first = interactiveTeam === 'home' ? 'home' : 'away';
      var second = first === 'home' ? 'away' : 'home';
      var cFirst = rollChance(first);
      if (first === interactiveTeam && cFirst) {
        m.pending = cFirst;
        m._secondPending = second;
        return { minute: m.minute, pending: cFirst };
      }
      if (cFirst) resolveChance(cFirst, null);
      var cSecond = rollChance(second);
      if (second === interactiveTeam && cSecond) {
        m.pending = cSecond;
        return { minute: m.minute, pending: cSecond };
      }
      if (cSecond) resolveChance(cSecond, null);
      return { minute: m.minute, pending: null };
    }

    function resolvePending(choice) {
      if (!m.pending) return { minute: m.minute, pending: null };
      var p = m.pending;
      m.pending = null;
      resolveChance(p, choice);
      // If the pending chance was the FIRST side, the second side still rolls.
      if (m._secondPending) {
        var second = m._secondPending;
        m._secondPending = null;
        var cSecond = rollChance(second);
        if (second === interactiveTeam && cSecond) {
          m.pending = cSecond;
          return { minute: m.minute, pending: cSecond };
        }
        if (cSecond) resolveChance(cSecond, null);
      }
      return { minute: m.minute, pending: null };
    }

    m.step = step;
    m.stepInteractive = stepInteractive;
    m.resolvePending = resolvePending;
    // Live substitution (interactive play): schedule a sub for a future minute.
    // The engine applies it when that minute starts (applySubs reads subPlan live).
    m.addSub = function (sp) { subPlan.push({ minute: sp.minute, kind: sp.kind, team: sp.team }); };
    m.finish = finish;
    m.formationHome = hf; m.formationAway = af;
    m.tacticHome = ht; m.tacticAway = at;
    m.baseRoutine = baseRoutine;
    return m;
  }

  // Batch path: the whole 90 minutes at once (probes, autopilot, shots).
  function simulateMatch(opts) {
    var m = createMatch(opts);
    while (m.minute < 90) m.step();
    return m.finish();
  }


  // Fast aggregate fixture (non-KOTA games): expected goals from ratings.
  function simulateAggregate(seed, homeId, awayId) {
    var rng = mulberry32(hashSeed('agg-' + seed + '-' + homeId + '-' + awayId));
    var h = teamById(homeId), a = teamById(awayId);
    function goals(rating, oppRating, isHome) {
      var lam = 1.35 * Math.pow(rating / oppRating, 2.2) * (isHome ? 1.12 : 1.0);
      var g = 0, l = Math.exp(-lam), p = 1, k = 0;
      var u = rng();
      while (u > l && k < 7) { u -= l; p *= lam / (k + 1); l = Math.exp(-lam) * p; k++; }
      return k;
    }
    return { homeGoals: goals(h.rating, a.rating, true), awayGoals: goals(a.rating, h.rating, false) };
  }

  // Cup penalty shootout (drawn tie): 5 kicks each.
  function shootout(seed, homeId, awayId) {
    var rng = mulberry32(hashSeed('pens-' + seed + '-' + homeId + '-' + awayId));
    var h = 0, a = 0;
    for (var i = 0; i < 5; i++) {
      if (rng() < 0.72) h++;
      if (rng() < 0.72) a++;
    }
    var k = 5;
    while (h === a && k < 12) {
      if (rng() < 0.72) h++;
      if (rng() < 0.72) a++;
      k++;
    }
    return { homePens: h, awayPens: a, winner: h > a ? 'home' : 'away' };
  }

  // ---------- Season state ----------
  function newSeason(seed) {
    var table = {};
    TEAMS.forEach(function (t) { table[t.id] = { id: t.id, name: t.name, p: 0, w: 0, d: 0, l: 0, gf: 0, ga: 0, pts: 0 }; });
    return {
      seed: seed, matchday: 0, fixtures: buildFixtures(seed),
      table: table, squad: clonePlayers(PLAYERS),
      fatigue: 55, trust: 62, form: [], feats: {}, goalsFor: 0, goalsAgainst: 0,
      points: 0, cleanSheets: 0, unbeatenRun: 0, topScorerGoals: 0,
      cupRound: null, cupWon: false, leagueWon: false, sacked: false,
      ledger: [], prize: 0, upgradesOwned: []
    };
  }
  function applyResult(season, homeId, awayId, hg, ag) {
    var ht = season.table[homeId], at = season.table[awayId];
    ht.p++; at.p++; ht.gf += hg; ht.ga += ag; at.gf += ag; at.ga += hg;
    if (hg > ag) { ht.w++; at.l++; ht.pts += 3; }
    else if (hg < ag) { at.w++; ht.l++; at.pts += 3; }
    else { ht.d++; at.d++; ht.pts += 1; at.pts += 1; }
  }
  function tableSorted(season) {
    var rows = Object.keys(season.table).map(function (k) { return season.table[k]; });
    rows.sort(function (a, b) {
      return (b.pts - a.pts) || ((b.gf - b.ga) - (a.gf - a.ga)) || (b.gf - a.gf) || (a.name < b.name ? -1 : 1);
    });
    return rows;
  }
  function positionOf(season, teamId) {
    var rows = tableSorted(season);
    for (var i = 0; i < rows.length; i++) if (rows[i].id === teamId) return i + 1;
    return 8;
  }
  function weakestLink(season) {
    var s = season.squad;
    var worst = null;
    for (var i = 0; i < s.length; i++) {
      if (s[i].sub || s[i].injured) continue;
      if (!worst || s[i].rating < worst.rating) worst = s[i];
    }
    if (season.fatigue >= 80) return 'fatigue ' + Math.round(season.fatigue) + '% — rest the squad or lose players';
    if (worst) return worst.name + ' (' + worst.pos + ' ' + worst.rating + ') is the weakest link';
    return 'the bench is thin — protect the starters';
  }

  var API = {
    mulberry32: mulberry32, hashSeed: hashSeed,
    TEAMS: TEAMS, PLAYERS: PLAYERS, FORMATIONS: FORMATIONS, TACTICS: TACTICS,
    SET_PIECES: SET_PIECES, FEATS: FEATS, STADIUMS: STADIUMS,
    MATCH_EVENTS: MATCH_EVENTS, TROPHIES: TROPHIES, CUP_ROUNDS: CUP_ROUNDS,
    ROLES: ROLES, MANDATES: MANDATES, UPGRADES: UPGRADES,
    teamById: teamById, formationById: formationById, tacticById: tacticById,
    setPieceById: setPieceById, squadRating: squadRating, clonePlayers: clonePlayers,
    buildFixtures: buildFixtures, simulateMatch: simulateMatch, createMatch: createMatch,
    simulateAggregate: simulateAggregate, shootout: shootout,
    newSeason: newSeason, applyResult: applyResult, tableSorted: tableSorted,
    positionOf: positionOf, weakestLink: weakestLink
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.UnderdogXI = API;
})(typeof window !== 'undefined' ? window : globalThis);
