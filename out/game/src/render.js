// UNDERDOG XI — canvas drawing only (no logic, no input).
// Written fresh in-session, Tue 8 Dec 2026. 768x480, teal night palette.
(function (root) {
  'use strict';

  function C() { return window.UnderdogConfig; }
  function XI() { return window.UnderdogXI; }

  function text(ctx, s, x, y, size, color, align, weight) {
    ctx.fillStyle = color || '#eafcff';
    ctx.font = (weight || 'bold') + ' ' + size + 'px system-ui, sans-serif';
    ctx.textAlign = align || 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillText(s, x, y);
  }
  function panel(ctx, x, y, w, h, fill) {
    ctx.fillStyle = fill || '#0a3238';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = 'rgba(15,214,194,0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
  }
  function button(ctx, x, y, w, h, label, active) {
    ctx.fillStyle = active ? '#0fd6c2' : '#0d4048';
    ctx.fillRect(x, y, w, h);
    ctx.strokeStyle = '#0fd6c2';
    ctx.lineWidth = 1;
    ctx.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1);
    text(ctx, label, x + w / 2, y + h / 2 + 5, 14, active ? '#06232b' : '#eafcff', 'center');
  }

  function ordinal(n) { return n === 1 ? '1ST' : n === 2 ? '2ND' : n === 3 ? '3RD' : n + 'TH'; }

  // ---- shared strips ----
  function drawStrips(ctx, game) {
    var cfg = C(), s = game.season;
    var W = cfg.W;
    // Scoreboard bar.
    ctx.fillStyle = '#06232b';
    ctx.fillRect(0, 0, W, 44);
    var m = game.match;
    var home = 'KOTA', away = '---', hg = 0, ag = 0, clock = '00:00';
    var noMatch = !m && !game.fixture;
    if (noMatch) {
      text(ctx, 'UNDERDOG XI', W / 2, 31, 26, '#0fd6c2', 'center');
      text(ctx, 'END', W - 14, 31, 26, '#ffd166', 'right');
      var mdLabel0 = game.season && game.season.cupRound ? 'CUP ' + game.season.cupRound : 'MD' + (s.matchday + 1);
      text(ctx, mdLabel0, 14, 31, 20, '#8fc4bb', 'left');
    } else if (m) {
      var f = game.fixture;
      home = f.home === 'KOTA' ? 'KOTA' : XI().teamById(f.home).short;
      away = f.away === 'KOTA' ? 'KOTA' : XI().teamById(f.away).short;
      hg = m.homeGoals; ag = m.awayGoals;
      clock = String(Math.floor(m.minute)).padStart(2, '0') + ':00';
      if (m.minute >= 90) clock = '90:00';
    } else if (game.fixture) {
      var f2 = game.fixture;
      home = f2.home === 'KOTA' ? 'KOTA' : XI().teamById(f2.home).short;
      away = f2.away === 'KOTA' ? 'KOTA' : XI().teamById(f2.away).short;
      clock = 'VS';
    }
    if (!noMatch) {
      text(ctx, home + '  ' + hg + ' - ' + ag + '  ' + away, W / 2, 31, 30, '#eafcff', 'center');
      text(ctx, clock, W - 14, 31, 26, '#ffd166', 'right');
      var mdLabel = game.season && game.season.cupRound ? 'CUP ' + game.season.cupRound : 'MD' + (s.matchday + 1);
      text(ctx, mdLabel, 14, 31, 20, '#8fc4bb', 'left');
    }
    // Squad strip.
    ctx.fillStyle = '#0a3238';
    ctx.fillRect(0, 44, W, 20);
    var form = s.form.length ? s.form.join('-') : '-----';
    var squad = 'SQUAD ' + XI().squadRating(s.squad) + '/90  ·  16 PLAYERS  ·  FORM ' + form +
      '  ·  FATIGUE ' + Math.round(s.fatigue) + '%  ·  PRIZE ' + s.prize + ' PTS';
    text(ctx, squad, 14, 58, 13, '#0fd6c2', 'left');
    text(ctx, 'TRUST ' + s.trust + '%', W - 14, 58, 13, s.trust <= 20 ? '#ff5d5d' : '#ffd166', 'right');
    // Mandate strip.
    ctx.fillStyle = '#0d4048';
    ctx.fillRect(0, 64, W, 18);
    var mandate = s.mandate ? s.mandate.text : 'MANDAT: top 4 by MD8';
    text(ctx, mandate + '  —  TRUST ' + s.trust + '%', 14, 77, 12, '#ffd166', 'left');
  }

  // ---- pitch ----
  var FORM_POS = {
    '433': [[5, 50], [20, 15], [20, 38], [20, 62], [20, 85], [40, 25], [40, 50], [40, 75], [65, 20], [65, 50], [65, 80]],
    '442': [[5, 50], [20, 15], [20, 38], [20, 62], [20, 85], [45, 15], [45, 38], [45, 62], [45, 85], [68, 35], [68, 65]],
    '532': [[5, 50], [18, 10], [18, 30], [18, 50], [18, 70], [18, 90], [42, 25], [42, 50], [42, 75], [68, 35], [68, 65]],
    '352': [[5, 50], [20, 20], [20, 50], [20, 80], [42, 12], [42, 36], [42, 50], [42, 64], [42, 88], [68, 30], [68, 70]],
    '4231': [[5, 50], [20, 15], [20, 38], [20, 62], [20, 85], [38, 35], [38, 65], [55, 20], [55, 50], [55, 80], [70, 50]],
    '343': [[5, 50], [20, 20], [20, 50], [20, 80], [42, 12], [42, 38], [42, 62], [42, 88], [65, 25], [65, 50], [65, 75]]
  };
  function drawPitch(ctx, game, px, py, pw, ph) {
    var cfg = C(), cols = cfg.colors;
    // Teal night pitch with mowing stripes.
    ctx.fillStyle = cols.pitch;
    ctx.fillRect(px, py, pw, ph);
    for (var i = 0; i < 8; i++) {
      if (i % 2 === 0) { ctx.fillStyle = cols.pitchDark; ctx.fillRect(px + i * pw / 8, py, pw / 8, ph); }
    }
    ctx.strokeStyle = cols.pitchLine;
    ctx.lineWidth = 2;
    ctx.strokeRect(px + 2, py + 2, pw - 4, ph - 4);
    ctx.beginPath(); ctx.moveTo(px + pw / 2, py + 2); ctx.lineTo(px + pw / 2, py + ph - 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(px + pw / 2, py + ph / 2, 42, 0, Math.PI * 2); ctx.stroke();
    // Goals (left = opponent's, right = KOTA attacks right).
    ctx.fillStyle = '#eafcff';
    ctx.fillRect(px - 6, py + ph / 2 - 34, 8, 68);
    ctx.fillRect(px + pw - 2, py + ph / 2 - 34, 8, 68);
    // Penalty boxes.
    ctx.strokeRect(px + 2, py + ph / 2 - 62, 74, 124);
    ctx.strokeRect(px + pw - 76, py + ph / 2 - 62, 74, 124);
    // Players.
    var m = game.match;
    var minute = m ? m.minute : 0;
    var formation = (game.choices && game.choices.formation) || '433';
    var pos = FORM_POS[formation] || FORM_POS['433'];
    var oppPos = FORM_POS['442'];
    function dot(x, y, color, r, label) {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1; ctx.stroke();
      if (label) text(ctx, label, x, y - r - 3, 9, '#eafcff', 'center');
    }
    for (var k = 0; k < 11; k++) {
      var wob = Math.sin(minute * 0.35 + k * 1.7) * 7;
      var wob2 = Math.cos(minute * 0.23 + k) * 5;
      dot(px + (pos[k][0] / 100) * pw + wob, py + (pos[k][1] / 100) * ph + wob2, cols.kota, 8);
      dot(px + ((100 - oppPos[k][0]) / 100) * pw - wob, py + (oppPos[k][1] / 100) * ph - wob2, cols.opp, 8);
    }
    // RIZKY (top scorer) labelled.
    dot(px + (65 / 100) * pw + Math.sin(minute * 0.35 + 8 * 1.7) * 7, py + (50 / 100) * ph + Math.cos(minute * 0.23 + 8) * 5, cols.kota, 8, 'RIZKY');
    // Ball: drifts with the minute; snaps to the goal mouth on a goal minute.
    var bx, by;
    var goalNow = null;
    if (m) {
      for (var g = 0; g < m.events.length; g++) {
        if (m.events[g].type === 'goal' && m.events[g].minute === minute) goalNow = m.events[g];
      }
    }
    if (goalNow) {
      bx = goalNow.team === 'home' ? px + pw - 4 : px + 4;
      by = py + ph / 2;
    } else {
      bx = px + pw * (0.5 + 0.3 * Math.sin(minute * 0.35 + 1));
      by = py + ph * (0.5 + 0.28 * Math.sin(minute * 0.23 + 2));
    }
    ctx.fillStyle = cols.ball;
    ctx.beginPath(); ctx.arc(bx, by, 6, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#06232b'; ctx.lineWidth = 1.5; ctx.stroke();
  }

  // ---- screens ----
  function drawTitle(ctx, game) {
    var cfg = C(), W = cfg.W;
    ctx.fillStyle = cfg.colors.bg;
    ctx.fillRect(0, 0, W, cfg.H);
    drawPitch(ctx, game, 64, 120, W - 128, 220);
    text(ctx, 'UNDERDOG XI', W / 2, 96, 52, '#0fd6c2', 'center');
    text(ctx, 'Take KOTA FC - the smallest club in the league - to the title.', W / 2, 122, 15, '#eafcff', 'center');
    text(ctx, '14 matchdays  ·  the cup  ·  16 players  ·  one table that never forgets', W / 2, 372, 14, '#8fc4bb', 'center');
    text(ctx, 'Press ENTER to start the season.  T = table   P = squad', W / 2, 402, 14, '#ffd166', 'center');
    text(ctx, 'Keyboard: move with the moment - Z shoot, X pass, C dribble.  Mouse: tactics, subs, set pieces.', W / 2, 428, 12, '#8fc4bb', 'center');
    drawStrips(ctx, game);
  }

  function drawFormation(ctx, game) {
    var cfg = C(), W = cfg.W;
    ctx.fillStyle = cfg.colors.bg;
    ctx.fillRect(0, 0, W, cfg.H);
    drawStrips(ctx, game);
    var f = game.fixture;
    var oppName = f ? XI().teamById(f.home === 'KOTA' ? f.away : f.home).name : '---';
    var venue = f ? XI().teamById(f.home).stadium : '';
    text(ctx, 'NEXT FIXTURE  —  KOTA FC vs ' + oppName.toUpperCase(), 24, 116, 18, '#eafcff', 'left');
    text(ctx, venue + '  ·  ' + (game.season.cupRound ? 'CUP ' + game.season.cupRound : 'MD' + (game.season.matchday + 1)), 24, 138, 13, '#8fc4bb', 'left');
    text(ctx, 'Pick your formation - each shape has a printed trade-off.', 24, 162, 13, '#ffd166', 'left');
    var forms = XI().FORMATIONS;
    for (var i = 0; i < forms.length; i++) {
      var x = 24 + (i % 3) * 244, y = 176 + Math.floor(i / 3) * 62;
      var sel = game.choices.formation === forms[i].id;
      panel(ctx, x, y, 232, 52, sel ? '#0d4a44' : '#0a3238');
      if (sel) { ctx.strokeStyle = '#0fd6c2'; ctx.lineWidth = 2; ctx.strokeRect(x + 1, y + 1, 230, 50); }
      text(ctx, forms[i].name + '  [' + (i + 1) + ']', x + 12, y + 21, 16, sel ? '#0fd6c2' : '#eafcff', 'left');
      text(ctx, forms[i].blurb, x + 12, y + 40, 12, '#8fc4bb', 'left');
    }
    text(ctx, 'Tactic  (Q/W/E/R):', 24, 322, 13, '#ffd166', 'left');
    var tacts = XI().TACTICS;
    for (var j = 0; j < tacts.length; j++) {
      var tx = 24 + j * 182;
      var tsel = game.choices.tactic === tacts[j].id;
      panel(ctx, tx, 332, 170, 44, tsel ? '#0d4a44' : '#0a3238');
      if (tsel) { ctx.strokeStyle = '#0fd6c2'; ctx.lineWidth = 2; ctx.strokeRect(tx + 1, 333, 168, 42); }
      text(ctx, tacts[j].name, tx + 10, 350, 13, tsel ? '#0fd6c2' : '#eafcff', 'left');
      text(ctx, tacts[j].blurb, tx + 10, 367, 11, '#8fc4bb', 'left');
    }
    text(ctx, 'Set-piece routine  (click to pick):', 24, 398, 13, '#ffd166', 'left');
    var sps = XI().SET_PIECES;
    for (var k = 0; k < sps.length; k++) {
      var sx = 24 + k * 144;
      var ssel = game.choices.routine === sps[k].id;
      panel(ctx, sx, 408, 132, 36, ssel ? '#0d4a44' : '#0a3238');
      if (ssel) { ctx.strokeStyle = '#0fd6c2'; ctx.lineWidth = 2; ctx.strokeRect(sx + 1, 409, 130, 34); }
      text(ctx, (k + 1) + ' ' + sps[k].name, sx + 8, 431, 12, ssel ? '#0fd6c2' : '#eafcff', 'left');
    }
    button(ctx, W - 224, 448, 200, 28, 'KICK OFF  (Enter)', true);
  }

  function drawMatch(ctx, game) {
    var cfg = C();
    ctx.fillStyle = cfg.colors.bg;
    ctx.fillRect(0, 0, cfg.W, cfg.H);
    drawStrips(ctx, game);
    drawPitch(ctx, game, 24, 92, cfg.W - 48, 300);
    var m = game.match;
    // Event feed (last 3).
    var evs = m ? m.events.slice(-3) : [];
    text(ctx, 'MATCH EVENTS', 24, 414, 12, '#8fc4bb', 'left');
    for (var i = 0; i < evs.length; i++) {
      text(ctx, evs[i].text, 24, 432 + i * 15, 12, '#eafcff', 'left');
    }
    // Controls hint + sub button.
    var subsLeft = 3 - (m ? m.subsUsed[game.kotaHome ? 'home' : 'away'] : 0);
    text(ctx, 'Z shoot   X pass   C dribble   S substitutions (' + subsLeft + ' left)', cfg.W - 24, 414, 12, '#8fc4bb', 'right');
    button(ctx, cfg.W - 224, 428, 200, 36, 'SUBSTITUTIONS  (S)', false);
    // Decision prompt overlay.
    if (game.prompt) drawPrompt(ctx, game);
    if (game.subpanel) drawSubPanel(ctx, game);
  }

  function drawPrompt(ctx, game) {
    var cfg = C(), W = cfg.W, p = game.prompt;
    panel(ctx, 84, 150, W - 168, 132, '#0a3238');
    ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2; ctx.strokeRect(85, 151, W - 170, 130);
    var minute = game.match ? game.match.minute : 0;
    var tired = game.match ? Math.round(game.kotaHome ? game.match.homeFatigue : game.match.awayFatigue) : 0;
    if (p.pending.isSetPiece) {
      text(ctx, 'SET PIECE  —  ' + minute + "'  ·  pick a routine", 104, 182, 17, '#ffd166', 'left');
      text(ctx, 'Forecast: ' + (90 - minute) + ' min left  ·  tired legs ' + tired + '%  ·  a failed routine can be countered.', 104, 206, 12, '#8fc4bb', 'left');
      var sps = XI().SET_PIECES;
      for (var i = 0; i < sps.length; i++) {
        var x = 104 + i * 118;
        panel(ctx, x, 220, 108, 44, '#0d4048');
        text(ctx, (i + 1) + ' ' + sps[i].name, x + 8, 240, 13, '#eafcff', 'left');
        text(ctx, sps[i].blurb, x + 8, 256, 10, '#8fc4bb', 'left');
      }
    } else {
      text(ctx, 'YOUR BALL  —  ' + minute + "'  ·  what do you do?", 104, 182, 17, '#ffd166', 'left');
      text(ctx, 'Forecast: ' + (90 - minute) + ' min left  ·  tired legs ' + tired + '%  ·  a tired taker misses more.', 104, 206, 12, '#8fc4bb', 'left');
      panel(ctx, 104, 220, 176, 44, '#0d4048');
      text(ctx, 'Z  SHOOT — early shot', 114, 240, 13, '#eafcff', 'left');
      text(ctx, 'shoot now, lower chance', 114, 256, 10, '#8fc4bb', 'left');
      panel(ctx, 292, 220, 176, 44, '#0d4048');
      text(ctx, 'X  PASS — patient', 302, 240, 13, '#eafcff', 'left');
      text(ctx, 'work it, better chance', 302, 256, 10, '#8fc4bb', 'left');
      panel(ctx, 480, 220, 176, 44, '#0d4048');
      text(ctx, 'C  DRIBBLE — keep it', 490, 240, 13, '#eafcff', 'left');
      text(ctx, 'better opening next minute', 490, 256, 10, '#8fc4bb', 'left');
    }
  }

  function drawSubPanel(ctx, game) {
    var cfg = C(), W = cfg.W, m = game.match;
    panel(ctx, 84, 120, W - 168, 236, '#0a3238');
    ctx.strokeStyle = '#0fd6c2'; ctx.lineWidth = 2; ctx.strokeRect(85, 121, W - 170, 234);
    var used = m ? m.subsUsed[game.kotaHome ? 'home' : 'away'] : 0;
    var minute = m ? m.minute : 0;
    var tired = m ? Math.round(game.kotaHome ? m.homeFatigue : m.awayFatigue) : 0;
    text(ctx, 'SUBSTITUTIONS  —  SUB ' + used + '/3  ·  ' + minute + "'", 104, 150, 17, '#0fd6c2', 'left');
    text(ctx, 'Forecast: ' + (90 - minute) + ' min left  ·  tired legs ' + tired + '%  ·  a sub resets one player and aids recovery.', 104, 172, 12, '#8fc4bb', 'left');
    var cards = [
      { key: '1', kind: 'attacker', name: 'BAYU — super-sub', benefit: '+attack, fresh legs', cost: 'costs a sub slot; thin bench late' },
      { key: '2', kind: 'defender', name: 'PUTRA — cover the defence', benefit: '+defence, steadies the back line', cost: 'costs a sub slot; less threat forward' },
      { key: '3', kind: 'fresh', name: 'NANDA — fresh legs in midfield', benefit: 'resets tired legs, keeps the shape', cost: 'costs a sub slot; no shape change' }
    ];
    for (var i = 0; i < cards.length; i++) {
      var y = 182 + i * 46;
      panel(ctx, 104, y, W - 208, 40, '#0d4048');
      text(ctx, cards[i].key + '  ' + cards[i].name, 114, y + 16, 13, '#eafcff', 'left');
      text(ctx, cards[i].benefit + '  ·  ' + cards[i].cost, 114, y + 32, 11, '#8fc4bb', 'left');
    }
    text(ctx, 'The FINAL sub refreshes one tired player - fresh legs for the run-in.', 104, 332, 11, '#ffd166', 'left');
    text(ctx, 'ESC to close — the clock is paused while you decide.', 104, 350, 11, '#8fc4bb', 'left');
  }

  function drawReport(ctx, game) {
    var cfg = C(), W = cfg.W, r = game.report;
    ctx.fillStyle = cfg.colors.bg;
    ctx.fillRect(0, 0, W, cfg.H);
    drawStrips(ctx, game);
    text(ctx, 'FULL TIME', 24, 116, 26, '#0fd6c2', 'left');
    var score = r ? r.kotaGoals + ' - ' + r.oppGoals : '0 - 0';
    var oppName = r ? XI().teamById(r.oppId).name : '---';
    text(ctx, 'KOTA FC ' + score + ' ' + oppName.toUpperCase(), 24, 150, 22, '#eafcff', 'left');
    text(ctx, (r ? r.outcome : '-') + '  ·  ' + (r && r.isCup ? 'CUP ' + r.cupRound : 'MD' + (r ? r.matchday : 0)), 24, 172, 13, '#8fc4bb', 'left');
    // Scorers.
    text(ctx, 'SCORERS', 24, 200, 13, '#ffd166', 'left');
    var goals = r ? r.result.events.filter(function (e) { return e.type === 'goal'; }) : [];
    if (!goals.length) text(ctx, 'No goals - a tight match decided by one moment.', 24, 220, 13, '#eafcff', 'left');
    for (var i = 0; i < goals.length && i < 5; i++) {
      text(ctx, goals[i].minute + "'  " + goals[i].scorer + '  (' + goals[i].kind + ')', 24, 220 + i * 18, 13, '#eafcff', 'left');
    }
    // What won / lost it (B2 causality: >=1 named cause).
    var cause = r && r.result.causes.length ? r.result.causes[0] : 'a tight match decided by one moment';
    text(ctx, 'WHAT WON / LOST IT', 24, 322, 13, '#ffd166', 'left');
    text(ctx, cause, 24, 342, 14, '#eafcff', 'left');
    text(ctx, 'WEAKEST LINK: ' + (r ? r.weakestLink : '-'), 24, 364, 13, '#ff9f43', 'left');
    var poss = r ? r.result.possessionHome : 50;
    var kp = r ? (r.kotaHome ? poss : 100 - poss) : 50;
    text(ctx, 'POSSESSION ' + kp + '%  ·  SHOTS ' + (r ? (r.kotaHome ? r.result.homeShots : r.result.awayShots) : 0) +
      '  ·  TRUST ' + (r ? r.trust : 0) + '%', 24, 392, 13, '#8fc4bb', 'left');
    if (r && r.result.penalties) {
      text(ctx, 'PENALTIES ' + r.result.penalties.kota + ' - ' + r.result.penalties.opp + '  ·  ' + r.result.penalties.winner + ' advance', 24, 414, 13, '#ffd166', 'left');
    }
    button(ctx, W - 224, 428, 200, 36, 'SEASON LEDGER  (Enter)', true);
  }

  function drawLedger(ctx, game) {
    var cfg = C(), W = cfg.W, s = game.season;
    ctx.fillStyle = cfg.colors.bg;
    ctx.fillRect(0, 0, W, cfg.H);
    drawStrips(ctx, game);
    text(ctx, 'SEASON LEDGER', 24, 116, 24, '#0fd6c2', 'left');
    var W2 = window.UnderdogWorld;
    var ln = W2.ledgerNumbers(s);
    var rows = [
      ['POSITION', ln.position], ['POINTS', ln.points], ['GOALS', ln.goals],
      ['SQUAD', ln.squad], ['FORM', ln.form], ['TOP SCORER', ln.topScorer], ['MATCHES LEFT', ln.matchesLeft]
    ];
    for (var i = 0; i < rows.length; i++) {
      var y = 140 + i * 26;
      text(ctx, rows[i][0], 24, y, 14, '#8fc4bb', 'left');
      text(ctx, rows[i][1], 300, y, 16, '#eafcff', 'left');
    }
    text(ctx, 'TRUST ' + s.trust + '%  ·  ' + (s.mandate ? s.mandate.text : ''), 24, 330, 13, s.trust <= 20 ? '#ff5d5d' : '#ffd166', 'left');
    var feats = Object.keys(s.feats).filter(function (k) { return s.feats[k]; }).length;
    text(ctx, 'FEATS ' + feats + '/12  ·  PRIZE ' + s.prize + ' PTS', 24, 352, 13, '#8fc4bb', 'left');
    // Treasury (P5 spend layer): 3 training upgrades, 3 PTS each.
    text(ctx, 'TRAINING — spend prize points (P5: buying changes the optimal season plan)', 24, 380, 12, '#ffd166', 'left');
    var ups = XI().UPGRADES;
    for (var j = 0; j < ups.length; j++) {
      var x = 24 + j * 240;
      var owned = s.upgradesOwned.indexOf(ups[j].id) >= 0;
      var afford = s.prize >= ups[j].cost && !owned;
      panel(ctx, x, 392, 228, 44, owned ? '#0d4a44' : '#0a3238');
      text(ctx, (owned ? 'OWNED  ' : '[' + (j + 1) + ']  ') + ups[j].name + '  —  ' + ups[j].cost + ' PTS', x + 10, 410, 12, owned ? '#0fd6c2' : (afford ? '#eafcff' : '#8fc4bb'), 'left');
      text(ctx, ups[j].effect, x + 10, 426, 11, '#8fc4bb', 'left');
    }
    var next = s.over ? 'SEASON OVER  (Enter)' : 'NEXT FIXTURE  (Enter)';
    button(ctx, W - 224, 448, 200, 28, next, true);
  }

  function drawTable(ctx, game) {
    var cfg = C(), W = cfg.W, s = game.season;
    ctx.fillStyle = cfg.colors.bg;
    ctx.fillRect(0, 0, W, cfg.H);
    drawStrips(ctx, game);
    text(ctx, 'LEAGUE TABLE  —  8 TEAMS, 14 MATCHDAYS', 24, 116, 18, '#0fd6c2', 'left');
    var rows = XI().tableSorted(s);
    var cols = [420, 460, 500, 540, 580, 640];
    var heads = ['P', 'W', 'D', 'L', 'GD', 'PTS'];
    for (var h = 0; h < heads.length; h++) text(ctx, heads[h], cols[h], 142, 12, '#8fc4bb', 'left');
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var y = 162 + i * 20;
      var kota = r.id === 'KOTA';
      if (kota) { ctx.fillStyle = '#0d4a44'; ctx.fillRect(20, y - 14, W - 40, 20); }
      text(ctx, (i + 1) + '    ' + r.name, 24, y, 13, kota ? '#0fd6c2' : '#eafcff', 'left');
      var vals = [r.p, r.w, r.d, r.l, (r.gf - r.ga), r.pts];
      for (var c = 0; c < vals.length; c++) text(ctx, String(vals[c]), cols[c], y, 13, kota ? '#0fd6c2' : '#eafcff', 'left');
    }
    text(ctx, 'CUP BRACKET  —  QF / SF / F', 24, 340, 13, '#ffd166', 'left');
    var cup = s.cupResults.length ? s.cupResults.map(function (c) { return c.round + ' ' + c.score + c.outcome; }).join('   ·   ') : 'QF not played yet';
    text(ctx, cup, 24, 362, 13, '#eafcff', 'left');
    text(ctx, 'SQUAD ' + XI().squadRating(s.squad) + '/90  ·  16 PLAYERS  ·  FORM ' + (s.form.join('-') || '-----') + '  ·  ' + (s.mandate ? s.mandate.text : '') + ' — TRUST ' + s.trust + '%', 24, 392, 13, '#0fd6c2', 'left');
    text(ctx, 'Press ENTER to continue.  T = table   P = squad', 24, 420, 12, '#8fc4bb', 'left');
  }

  function drawSquad(ctx, game) {
    var cfg = C(), W = cfg.W, s = game.season;
    ctx.fillStyle = cfg.colors.bg;
    ctx.fillRect(0, 0, W, cfg.H);
    drawStrips(ctx, game);
    text(ctx, 'THE SQUAD  —  16 PLAYERS, RATING ' + XI().squadRating(s.squad) + '/90', 24, 116, 18, '#0fd6c2', 'left');
    var starters = s.squad.filter(function (p) { return !p.sub; });
    var bench = s.squad.filter(function (p) { return p.sub; });
    text(ctx, 'STARTING XI', 24, 142, 13, '#ffd166', 'left');
    for (var i = 0; i < starters.length; i++) {
      var p = starters[i];
      var y = 162 + i * 20;
      var tag = p.injured ? ' INJURED -2' : p.suspended ? ' SUSPENDED' : '';
      text(ctx, p.pos + '  ' + p.name + '  ' + p.rating + tag, 24, y, 13, p.injured || p.suspended ? '#ff5d5d' : '#eafcff', 'left');
    }
    text(ctx, 'BENCH', 400, 142, 13, '#ffd166', 'left');
    for (var j = 0; j < bench.length; j++) {
      var b = bench[j];
      text(ctx, b.pos + '  ' + b.name + '  ' + b.rating + (b.superSub ? '  SUPER-SUB' : ''), 400, 162 + j * 20, 13, '#eafcff', 'left');
    }
    text(ctx, 'Matches write back: injuries -2 rating, red cards suspend for the next match.', 24, 400, 12, '#8fc4bb', 'left');
    text(ctx, 'Press ENTER to continue.', 24, 424, 12, '#8fc4bb', 'left');
  }

  function drawEnd(ctx, game) {
    var cfg = C(), W = cfg.W, s = game.season;
    ctx.fillStyle = cfg.colors.bg;
    ctx.fillRect(0, 0, W, cfg.H);
    drawStrips(ctx, game);
    var title = s.ending === 'sacked' ? 'SACKED' : s.ending === 'cup winners' ? 'CUP WINNERS' : s.ending === 'champions' ? 'CHAMPIONS' : 'MID-TABLE';
    var color = s.ending === 'sacked' ? '#ff5d5d' : '#ffd166';
    text(ctx, title, W / 2, 150, 44, color, 'center');
    var sub = s.ending === 'sacked' ? 'TRUST hit 0% — the board lost patience. The table never forgets.'
      : s.ending === 'cup winners' ? '7th in the league — but the cup is yours. The table never forgets.'
      : s.ending === 'champions' ? 'KOTA FC are champions of the league.'
      : 'The season ends mid-table. The table never forgets — retry.';
    text(ctx, sub, W / 2, 182, 14, '#eafcff', 'center');
    var W2 = window.UnderdogWorld;
    var ln = W2.ledgerNumbers(s);
    text(ctx, 'FINAL LEDGER:  ' + ln.position + '  ·  ' + ln.points + '  ·  ' + ln.goals + '  ·  ' + ln.squad +
      '  ·  ' + ln.form + '  ·  ' + ln.topScorer, W / 2, 216, 13, '#0fd6c2', 'center');
    var feats = Object.keys(s.feats).filter(function (k) { return s.feats[k]; });
    text(ctx, 'FEATS ' + feats.length + '/12:  ' + feats.join(', '), W / 2, 244, 12, '#8fc4bb', 'center');
    text(ctx, 'Press ENTER to start a new season.', W / 2, 300, 14, '#ffd166', 'center');
  }

  function draw(ctx, game) {
    var screen = game.screen;
    if (screen === 'title') drawTitle(ctx, game);
    else if (screen === 'formation') drawFormation(ctx, game);
    else if (screen === 'match') drawMatch(ctx, game);
    else if (screen === 'report') drawReport(ctx, game);
    else if (screen === 'ledger') drawLedger(ctx, game);
    else if (screen === 'table') drawTable(ctx, game);
    else if (screen === 'squad') drawSquad(ctx, game);
    else if (screen === 'end') drawEnd(ctx, game);
    else drawTitle(ctx, game);
  }

  var API = { draw: draw, drawStrips: drawStrips, panel: panel, button: button, text: text, ordinal: ordinal };
  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else root.UnderdogRender = API;
})(typeof window !== 'undefined' ? window : globalThis);
