// UNDERDOG XI — game loop + state machine (no drawing, no sim math).
// Written fresh in-session, Tue 8 Dec 2026.
(function (root) {
  'use strict';
  var XI = window.UnderdogXI;
  var WORLD = window.UnderdogWorld;
  var CFG = window.UnderdogConfig;
  var RENDER = window.UnderdogRender;

  function params() {
    var q = {};
    var s = window.location.search.replace(/^\?/, '');
    s.split('&').forEach(function (kv) {
      var p = kv.split('=');
      if (p[0]) q[decodeURIComponent(p[0])] = decodeURIComponent(p[1] || '');
    });
    return q;
  }

  function newGameState(seed) {
    var season = WORLD.newGame(seed || 1);
    return {
      screen: 'title', season: season, fixture: null, choices: JSON.parse(JSON.stringify(season.choices)),
      match: null, kotaHome: true, matchAccum: 0, prompt: null, promptTimer: 0,
      subpanel: false, report: null, prevScreen: 'ledger',
      nextIsCup: false, cupRound: null, toast: '', toastTimer: 0,
      shotMode: null, auto: false, startedAt: 0
    };
  }

  var game = null;
  var canvas = null, ctx = null;

  function setToast(t) { game.toast = t; game.toastTimer = 2600; }

  // Decide the next fixture (league or cup) and go to the formation screen.
  function advanceToNextFixture() {
    var s = game.season;
    if (s.sacked) { game.screen = 'end'; return; }
    if (s.over) { game.screen = 'end'; return; }
    // Cup rounds: QF after MD4, SF after MD9 (if alive), F after MD14 (if alive).
    if (s.matchday === 4 && !s._cupQFPlayed) {
      s._cupQFPlayed = true;
      startCupRound('QF');
      return;
    }
    if (s.matchday === 9 && s.cupRound && !s._cupSFPlayed) {
      s._cupSFPlayed = true;
      startCupRound('SF');
      return;
    }
    if (s.matchday === 14 && s.cupRound) {
      startCupRound('F');
      return;
    }
    if (s.matchday >= 14) {
      finishSeason();
      return;
    }
    game.nextIsCup = false;
    game.cupRound = null;
    game.fixture = WORLD.kotaFixture(s, s.matchday);
    s.cupRound = null;
    game.screen = 'formation';
  }

  function startCupRound(round) {
    var s = game.season;
    game.nextIsCup = true;
    game.cupRound = round;
    s.cupRound = round;
    var opp = WORLD.cupOpponent(s, round);
    game.fixture = { home: 'KOTA', away: opp };
    game.screen = 'formation';
  }

  function finishSeason() {
    var s = game.season;
    s.over = true;
    s.leagueWon = XI.positionOf(s, 'KOTA') === 1;
    if (s.leagueWon || s.cupWon) {
      s.ending = s.cupWon ? 'cup winners' : 'champions';
      if (!s.feats.F12) { s.feats.F12 = true; }
    } else {
      s.ending = 'mid-table';
    }
    if (s.rizkyGoals >= 8 && !s.feats.F03) { s.feats.F03 = true; }
    game.screen = 'end';
  }

  function startLiveMatch() {
    var s = game.season, f = game.fixture, ch = game.choices;
    var kotaHome = f.home === 'KOTA';
    game.kotaHome = kotaHome;
    var oppId = kotaHome ? f.away : f.home;
    var opp = XI.teamById(oppId);
    var md = game.nextIsCup ? 40 + s.matchday : s.matchday;
    var opts = {
      seed: s.seed * 100 + md * 3 + (kotaHome ? 1 : 2),
      homeId: f.home, awayId: f.away,
      homeRating: kotaHome ? XI.squadRating(s.squad) : opp.rating,
      awayRating: kotaHome ? opp.rating : XI.squadRating(s.squad),
      homeFormation: kotaHome ? ch.formation : '442',
      awayFormation: kotaHome ? '442' : ch.formation,
      homeTactic: kotaHome ? ch.tactic : 'POSSESS',
      awayTactic: kotaHome ? 'POSSESS' : ch.tactic,
      routine: ch.routine, policy: ch.policy,
      subPlan: [],
      homePlayers: kotaHome ? s.squad : null,
      awayPlayers: kotaHome ? null : s.squad,
      homeFatigue: kotaHome ? s.fatigue : 55,
      awayFatigue: kotaHome ? 55 : s.fatigue,
      interactiveTeam: kotaHome ? 'home' : 'away',
      upgrades: { home: kotaHome ? s.upgradesOwned : [], away: kotaHome ? [] : s.upgradesOwned }
    };
    game.match = XI.createMatch(opts);
    game.matchAccum = 0;
    game.prompt = null;
    game.subpanel = false;
    game.screen = 'match';
  }

  function finishMatch() {
    var s = game.season, f = game.fixture;
    var result = game.match.finish();
    var rec = WORLD.applyMatch(s, f, result, game.nextIsCup);
    if (game.nextIsCup && result.cupWinner !== 'KOTA') {
      s.cupRound = null;
    }
    if (game.nextIsCup && result.cupWinner === 'KOTA' && game.cupRound === 'F') {
      s.cupWon = true;
    }
    game.report = rec;
    game.match = null;
    game.prompt = null;
    game.subpanel = false;
    game.screen = 'report';
  }

  // ---- input actions ----
  function onKey(key) {
    if (game.shotMode) return; // staged shot: static, no input
    var k = key.toLowerCase();
    if (game.screen === 'title') {
      if (k === 'enter') { game.season = WORLD.newGame(game.season.seed); game.choices = JSON.parse(JSON.stringify(game.season.choices)); advanceToNextFixture(); }
      return;
    }
    if (game.screen === 'formation') {
      var forms = XI.FORMATIONS, tacts = XI.TACTICS, sps = XI.SET_PIECES;
      var n = parseInt(k, 10);
      if (n >= 1 && n <= 6) game.choices.formation = forms[n - 1].id;
      if (k === 'q') game.choices.tactic = tacts[0].id;
      if (k === 'w') game.choices.tactic = tacts[1].id;
      if (k === 'e') game.choices.tactic = tacts[2].id;
      if (k === 'r') game.choices.tactic = tacts[3].id;
      if (k === 'enter') startLiveMatch();
      return;
    }
    if (game.screen === 'match') {
      if (game.subpanel) {
        if (k === 'escape') { game.subpanel = false; return; }
        var kinds = { '1': 'attacker', '2': 'defender', '3': 'fresh' };
        if (kinds[k]) {
          var m = game.match;
          var used = m.subsUsed[game.kotaHome ? 'home' : 'away'];
          if (used < 3) {
            m.addSub({ minute: m.minute + 1, kind: kinds[k], team: game.kotaHome ? 'home' : 'away' });
            setToast('SUB scheduled for ' + (m.minute + 1) + "' — " + kinds[k]);
          } else {
            setToast('No subs left.');
          }
          game.subpanel = false;
        }
        return;
      }
      if (game.prompt) {
        resolvePrompt(k);
        return;
      }
      if (k === 's') { game.subpanel = true; return; }
      return;
    }
    if (game.screen === 'report') {
      if (k === 'enter') { game.screen = 'ledger'; }
      return;
    }
    if (game.screen === 'ledger') {
      if (k === 'enter') {
        if (game.season.sacked || game.season.over) { game.screen = 'end'; }
        else advanceToNextFixture();
        return;
      }
      if (k === 't') { game.prevScreen = 'ledger'; game.screen = 'table'; return; }
      if (k === 'p') { game.prevScreen = 'ledger'; game.screen = 'squad'; return; }
      var ups = XI.UPGRADES;
      var n2 = parseInt(k, 10);
      if (n2 >= 1 && n2 <= 3) buyUpgrade(ups[n2 - 1]);
      return;
    }
    if (game.screen === 'table' || game.screen === 'squad') {
      if (k === 'enter') { game.screen = game.prevScreen || 'ledger'; }
      return;
    }
    if (game.screen === 'end') {
      if (k === 'enter') {
        game.season = WORLD.newGame(game.season.seed);
        game.choices = JSON.parse(JSON.stringify(game.season.choices));
        game.screen = 'title';
      }
      return;
    }
  }

  function buyUpgrade(up) {
    var s = game.season;
    if (s.upgradesOwned.indexOf(up.id) >= 0) { setToast(up.name + ' already owned.'); return; }
    if (s.prize < up.cost) { setToast('Not enough prize points (' + s.prize + '/' + up.cost + ').'); return; }
    s.prize -= up.cost;
    s.upgradesOwned.push(up.id);
    setToast(up.name + ' bought — ' + up.effect + '.');
  }

  function resolvePrompt(k) {
    var p = game.prompt;
    if (!p) return;
    var choice = null;
    if (p.pending.isSetPiece) {
      var n = parseInt(k, 10);
      if (n >= 1 && n <= 5) choice = { routine: XI.SET_PIECES[n - 1].id, policy: 'balanced' };
    } else {
      if (k === 'z') choice = { policy: 'early' };
      else if (k === 'x') choice = { policy: 'patient' };
      else if (k === 'c') choice = { policy: 'dribble' };
    }
    if (!choice) return; // ignore other keys while prompting
    var res = game.match.resolvePending(choice);
    game.prompt = null;
    game.promptTimer = 0;
    if (res && res.pending) {
      game.prompt = { pending: res.pending };
      game.promptTimer = CFG.promptTimeoutMs;
    }
  }

  // Mouse: formation cards, kick-off, sub button, sub cards, ledger upgrades, next.
  function onClick(x, y) {
    if (game.shotMode) return; // staged shot: static, no input
    var W = CFG.W;
    if (game.screen === 'formation') {
      for (var i = 0; i < 6; i++) {
        var fx = 24 + (i % 3) * 244, fy = 176 + Math.floor(i / 3) * 62;
        if (x >= fx && x < fx + 232 && y >= fy && y < fy + 52) { game.choices.formation = XI.FORMATIONS[i].id; return; }
      }
      for (var j = 0; j < 4; j++) {
        var tx = 24 + j * 182;
        if (x >= tx && x < tx + 170 && y >= 332 && y < 376) { game.choices.tactic = XI.TACTICS[j].id; return; }
      }
      for (var k = 0; k < 5; k++) {
        var sx = 24 + k * 144;
        if (x >= sx && x < sx + 132 && y >= 408 && y < 444) { game.choices.routine = XI.SET_PIECES[k].id; return; }
      }
      if (x >= W - 224 && x < W - 24 && y >= 448 && y < 476) { startLiveMatch(); return; }
      return;
    }
    if (game.screen === 'match') {
      if (game.subpanel) {
        for (var c = 0; c < 3; c++) {
          var cy = 186 + c * 48;
          if (x >= 104 && x < W - 104 && y >= cy && y < cy + 40) { onKey(String(c + 1)); return; }
        }
        return;
      }
      if (game.prompt) {
        // Click a prompt card.
        if (game.prompt.pending.isSetPiece) {
          for (var s2 = 0; s2 < 5; s2++) {
            var px = 104 + s2 * 118;
            if (x >= px && x < px + 108 && y >= 220 && y < 264) { resolvePrompt(String(s2 + 1)); return; }
          }
        } else {
          if (x >= 104 && x < 280 && y >= 220 && y < 264) { resolvePrompt('z'); return; }
          if (x >= 292 && x < 468 && y >= 220 && y < 264) { resolvePrompt('x'); return; }
          if (x >= 480 && x < 656 && y >= 220 && y < 264) { resolvePrompt('c'); return; }
        }
        return;
      }
      if (x >= W - 224 && x < W - 24 && y >= 428 && y < 464) { game.subpanel = true; return; }
      return;
    }
    if (game.screen === 'ledger') {
      for (var u = 0; u < 3; u++) {
        var ux = 24 + u * 240;
        if (x >= ux && x < ux + 228 && y >= 392 && y < 436) { buyUpgrade(XI.UPGRADES[u]); return; }
      }
      if (x >= W - 224 && x < W - 24 && y >= 448 && y < 476) { onKey('enter'); return; }
      return;
    }
    if (game.screen === 'report') {
      if (x >= W - 224 && x < W - 24 && y >= 428 && y < 464) { onKey('enter'); return; }
      return;
    }
  }

  // ---- loop ----
  var lastTs = 0;
  function frame(ts) {
    var dt = lastTs ? ts - lastTs : 16;
    lastTs = ts;
    if (game.toastTimer > 0) game.toastTimer -= dt;
    if (game.screen === 'match' && game.match && !game.shotMode) {
      if (game.prompt) {
        game.promptTimer -= dt;
        if (game.promptTimer <= 0) {
          // Auto-resolve with the base policy (balanced).
          var res = game.match.resolvePending(null);
          game.prompt = null;
          if (res && res.pending) { game.prompt = { pending: res.pending }; game.promptTimer = CFG.promptTimeoutMs; }
        }
      } else if (!game.subpanel) {
        var stepMs = game.auto ? 100 : CFG.msPerMinute;
        game.matchAccum += dt;
        while (game.matchAccum >= stepMs) {
          game.matchAccum -= stepMs;
          var r = game.match.stepInteractive();
          if (!r) break;
          if (r.pending) {
            game.prompt = { pending: r.pending };
            game.promptTimer = CFG.promptTimeoutMs;
            game.matchAccum = 0;
            break;
          }
          if (game.match.minute >= 90) { finishMatch(); break; }
        }
        if (game.screen === 'match' && game.match && game.match.minute >= 90) finishMatch();
      }
    }
    ctx.clearRect(0, 0, CFG.W, CFG.H);
    RENDER.draw(ctx, game);
    if (game.toast && game.toastTimer > 0) {
      ctx.fillStyle = 'rgba(6,35,43,0.9)';
      ctx.fillRect(184, 440, 400, 26);
      ctx.fillStyle = '#ffd166';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(game.toast, 384, 458);
    }
    window.requestAnimationFrame(frame);
  }

  function boot() {
    canvas = document.getElementById('game');
    ctx = canvas.getContext('2d');
    var q = params();
    var seed = q.seed ? parseInt(q.seed, 10) : 1;
    game = newGameState(seed);
    if (q.auto === '1') game.auto = true;
    if (q.shot) {
      window.UnderdogShots.stage(game, q.shot);
    }
    window.UnderdogInput.attach(game, onKey, onClick);
    window.requestAnimationFrame(frame);
  }

  root.UnderdogMain = { boot: boot, getGame: function () { return game; }, onKey: onKey, onClick: onClick,
    advanceToNextFixture: advanceToNextFixture, startLiveMatch: startLiveMatch };
})(typeof window !== 'undefined' ? window : globalThis);
