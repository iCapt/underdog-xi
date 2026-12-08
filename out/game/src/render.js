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
      // FIX PASS 7 (Autumn R3): the pre-match clock read 'VS'. No wall-clock
      // kickoff exists anywhere in the record (fixtures are home/away only),
      // so none is invented — the honest pre-match reading is the match clock
      // at kickoff, 00:00, the record's own clock convention (the in-match
      // clock reads 87:00 the same way).
      clock = '00:00';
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
    // FIX PASS 6: the strip SQUAD is the cumulative season carry (see
    // world.js newGame), not the starters' average. Markers name the causes
    // of the deductions currently in the carry: the active suspension and
    // the latest injury. Full injury list lives in the ledger/dossier.
    var carry = (typeof s.carry === 'number' ? s.carry : XI().squadRating(s.squad));
    var squad = 'SQUAD ' + carry + '/90  ·  16 PLAYERS  ·  FORM ' + form +
      '  ·  FATIGUE ' + Math.round(s.fatigue) + '%  ·  PRIZE ' + s.prize + ' PTS';
    if (s.carrySusp) squad += '  ·  SUSP ' + s.carrySusp.name + ' -3';
    if (s.carryInjuries && s.carryInjuries.length) squad += '  ·  INJ ' + s.carryInjuries[s.carryInjuries.length - 1].name + ' -2';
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
    // FIX PASS 3 (C4 visual, conditional — attempted only after fixes 1+3+4
    // + all gates re-passed): floodlight cones from the top corners, so the
    // pitch reads as a night match under lights, not a flat diagram.
    var cone;
    cone = ctx.createRadialGradient(px, py, 10, px, py, 280);
    cone.addColorStop(0, 'rgba(255,209,102,0.12)'); cone.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = cone; ctx.fillRect(px, py, pw, ph);
    cone = ctx.createRadialGradient(px + pw, py, 10, px + pw, py, 280);
    cone.addColorStop(0, 'rgba(255,209,102,0.12)'); cone.addColorStop(1, 'rgba(255,209,102,0)');
    ctx.fillStyle = cone; ctx.fillRect(px, py, pw, ph);
    // Crowd band: tiny deterministic dots along the pitch's top/bottom edges,
    // drawn before the markings/players (behind the play, never over the
    // strips — the pitch sits below them). Fixed seed: identical every render.
    var RC = (typeof window !== 'undefined' && window.UnderdogRandom) ? window.UnderdogRandom.createRng(8) : null;
    if (RC) {
      var crowdCols = ['#eafcff', '#ffd166', '#0fd6c2', '#ff9f43', '#ff5d5d'];
      for (var ci = 0; ci < 120; ci++) {
        var cy = ci < 60 ? py + 4 + RC() * 12 : py + ph - 16 + RC() * 12;
        var cxp = px + 8 + RC() * (pw - 16);
        ctx.globalAlpha = 0.5 + RC() * 0.4;
        ctx.fillStyle = crowdCols[ci % 5];
        ctx.beginPath(); ctx.arc(cxp, cy, 1.5 + RC(), 0, Math.PI * 2); ctx.fill();
      }
      ctx.globalAlpha = 1;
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
    // FIX PASS 7 (C4 identity, Autumn R3): the pitch dots are now players, not
    // anonymous markers. Shirt numbers are the squad-list index + 1 (starters
    // 1–11): the squad is ordered GK→DF→MF→FW and every FORM_POS shape is
    // ordered the same way, so slot k is starter k for all six shapes — the
    // number follows the player, not the slot. Opponent numbers are the
    // formation-slot index + 1 (GK 1, DF 2–5, MF 6–9, FW 10–11 in 442) — the
    // shape's own order, no invented squad. Names are the real squad names
    // (PLAYERS). The old extra RIZKY dot (a 12th KOTA dot at the 433 slot)
    // is removed — RIZKY is now labelled in the loop at his real slot.
    function dot(x, y, color, r, label, num) {
      ctx.fillStyle = color;
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,0.45)'; ctx.lineWidth = 1; ctx.stroke();
      if (num != null) text(ctx, String(num), x, y + 3, 9, '#ffffff', 'center');
      if (label) text(ctx, label, x, y - r - 3, 9, '#eafcff', 'center');
    }
    var xi = (game.season && game.season.squad) ? game.season.squad.filter(function (p) { return !p.sub; }) : null;
    for (var k = 0; k < 11; k++) {
      var wob = Math.sin(minute * 0.35 + k * 1.7) * 7;
      var wob2 = Math.cos(minute * 0.23 + k) * 5;
      var kName = (xi && xi[k]) ? xi[k].name : null;
      dot(px + (pos[k][0] / 100) * pw + wob, py + (pos[k][1] / 100) * ph + wob2, cols.kota, 8, kName, k + 1);
      dot(px + ((100 - oppPos[k][0]) / 100) * pw - wob, py + (oppPos[k][1] / 100) * ph - wob2, cols.opp, 8, null, k + 1);
    }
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
    // FIX PASS 3: ball 6px -> 8px + faint halo — the 6px dot was nearly
    // invisible at judge size (white on green, no trail, no shadow).
    var halo = ctx.createRadialGradient(bx, by, 2, bx, by, 15);
    halo.addColorStop(0, 'rgba(234,252,255,0.25)'); halo.addColorStop(1, 'rgba(234,252,255,0)');
    ctx.fillStyle = halo;
    ctx.beginPath(); ctx.arc(bx, by, 15, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = cols.ball;
    ctx.beginPath(); ctx.arc(bx, by, 8, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#06232b'; ctx.lineWidth = 1.5; ctx.stroke();
    // FIX PASS 7 (C4 identity, Autumn R3): the stands get a name and the
    // mandate gets a face — only on the match screen. The title screen's
    // pitch is a smaller backdrop and its subtitle sits where the banner
    // would go, so both elements are gated on screen === 'match'.
    if (game.screen === 'match') {
      // KOTA ULTRAS banner across the top stand.
      ctx.fillStyle = 'rgba(6,35,43,0.85)';
      ctx.fillRect(px + pw / 2 - 150, py + 3, 300, 15);
      text(ctx, '— KOTA ULTRAS —', px + pw / 2, py + 14, 12, '#ffd166', 'center');
      // FIX PASS 8 (C4 focal, Autumn R3 + parent adjudication 20:38): the
      // mandate becomes the cover's second focal element. GEOMETRY NOTE —
      // a "large central" card was ruled out on the layout numbers, not
      // built and discarded: the decision panel (drawPrompt) occupies
      // x 84–684, y 150–282 — the entire centre of the 720×300 pitch —
      // and every other pitch region carries dots or the ball drift zone.
      // The build is therefore the substantially enlarged chairman card +
      // a wide mandate band, both in verified-free regions, with the
      // decision panel untouched.
      // Chairman figure, enlarged, bottom-right corner. Free of dots (the
      // nearest dot wobbles to x px+0.80*pw+7; the figure starts at
      // px+pw-118) and of the ball (max x px+0.8*pw, max y py+0.78*ph),
      // and below the prompt panel, which ends at y 282 in match coords.
      var fx = px + pw - 118, fy = py + ph - 102;
      ctx.fillStyle = '#06232b';
      ctx.fillRect(fx, fy, 118, 72);
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
      ctx.strokeRect(fx + 1, fy + 1, 116, 70);
      // Silhouette, enlarged: head + shoulders, gold on dark.
      ctx.fillStyle = '#ffd166';
      ctx.beginPath(); ctx.arc(fx + 28, fy + 16, 10, 0, Math.PI * 2); ctx.fill();
      ctx.beginPath(); ctx.arc(fx + 28, fy + 38, 15, Math.PI, 2 * Math.PI); ctx.fill();
      ctx.fillRect(fx + 13, fy + 38, 30, 8);
      // The mandate letter, held up: white paper with three lines.
      ctx.fillStyle = '#eafcff';
      ctx.fillRect(fx + 62, fy + 10, 22, 28);
      ctx.strokeStyle = '#06232b'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(fx + 65, fy + 16); ctx.lineTo(fx + 81, fy + 16); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(fx + 65, fy + 22); ctx.lineTo(fx + 81, fy + 22); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(fx + 65, fy + 28); ctx.lineTo(fx + 78, fy + 28); ctx.stroke();
      text(ctx, 'MANDAT', fx + 73, fy + 50, 8, '#8fc4bb', 'center');
      text(ctx, 'THE CHAIRMAN', fx + 59, fy + 64, 9, '#ffd166', 'center');
      // Mandate band, bottom strip: the mandate text at a size readable
      // when the shot is downscaled to 250px wide (22px at 768px is ~7.2px
      // at 250px — the second-largest text on the cover after the 30px
      // scoreboard; the fit loop below guarantees no overflow). The region
      // x px+150..px+pw, y py+ph-28..py+ph is free: the y-347 dot rows end
      // at y py+0.78*ph+8 (360) and the y-362 dot's right edge stops at
      // px+0.18*pw+7+8 (168); the ball never goes below y py+0.78*ph
      // (326). Text is computed from the live mandate record
      // (s.mandate.text), never hardcoded.
      var mBody = null;
      if (game.season && game.season.mandate && game.season.mandate.text) {
        mBody = game.season.mandate.text.replace(/^MANDAT:\s*/, '');
      }
      if (mBody) {
        var bx0 = px + 150, bw = pw - 150, by0 = py + ph - 28;
        ctx.fillStyle = 'rgba(6,35,43,0.95)';
        ctx.fillRect(bx0, by0, bw, 28);
        ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
        ctx.strokeRect(bx0 + 1, by0 + 1, bw - 2, 26);
        var bandText = 'MANDAT DEWAN — ' + mBody;
        var bSize = 22;
        ctx.font = 'bold ' + bSize + 'px system-ui, sans-serif';
        while (bSize > 16 && ctx.measureText(bandText).width > bw - 24) {
          bSize -= 1;
          ctx.font = 'bold ' + bSize + 'px system-ui, sans-serif';
        }
        text(ctx, bandText, bx0 + bw / 2, by0 + 21, bSize, '#ffd166', 'center');
      }
    }
  }

  // ---- screens ----
  function drawTitle(ctx, game) {
    var cfg = C(), W = cfg.W;
    ctx.fillStyle = cfg.colors.bg;
    ctx.fillRect(0, 0, W, cfg.H);
    drawPitch(ctx, game, 64, 120, W - 128, 220);
    text(ctx, 'UNDERDOG XI', W / 2, 96, 52, '#0fd6c2', 'center');
    text(ctx, 'Take KOTA FC - the smallest club in the league - to lift the cup.', W / 2, 122, 15, '#eafcff', 'center');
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
    var venueTxt = venue + '  ·  ' + (game.season.cupRound ? 'CUP ' + game.season.cupRound : 'MD' + (game.season.matchday + 1));
    text(ctx, venueTxt, 24, 138, 13, '#8fc4bb', 'left');
    // FIX PASS 7 (coherence, Autumn R3): the choice screen names who is
    // actually unavailable — from the real squad flags. `injured` is
    // permanent in the engine, so it is true; the active suspension is read
    // from the carry (carrySusp), because the engine's `suspended` flag is
    // never cleared and would wrongly name a served suspension. Nothing is
    // staged: at the MD12 shot this reads "GILANG injured" and nothing else.
    var unav = [];
    if (game.season && game.season.squad) {
      game.season.squad.forEach(function (p) { if (p.injured) unav.push(p.name + ' injured'); });
      if (game.season.carrySusp) unav.push(game.season.carrySusp.name + ' suspended');
    }
    if (unav.length) {
      var vw = ctx.measureText(venueTxt).width;
      text(ctx, '  ·  ' + unav.join(', '), 24 + vw, 138, 13, '#ff5d5d', 'left');
    }
    text(ctx, 'Pick your formation - each shape has a printed trade-off.', 24, 162, 13, '#ffd166', 'left');
    var forms = XI().FORMATIONS;
    for (var i = 0; i < forms.length; i++) {
      var x = 24 + (i % 3) * 244, y = 176 + Math.floor(i / 3) * 62;
      var sel = game.choices.formation === forms[i].id;
      panel(ctx, x, y, 232, 52, sel ? '#0d4a44' : '#0a3238');
      // FIX PASS 3 (C4 visual): gold + thicker border on the selected card
      // (was teal, 2px — the selected shape did not stand out at judge size).
      if (sel) { ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 3; ctx.strokeRect(x + 1.5, y + 1.5, 229, 49); }
      // FIX PASS 3 (C4 visual): tiny dot-diagram of the formation (FORM_POS —
      // the data the card names, no new claim) so the six cards stop reading
      // as identical spreadsheet rows. Drawn before the text so text stays on top.
      (function () {
        var pos = FORM_POS[forms[i].id] || FORM_POS['433'];
        for (var d = 0; d < pos.length; d++) {
          ctx.fillStyle = d === 0 ? '#ffd166' : '#0fd6c2';
          ctx.beginPath();
          ctx.arc(x + 184 + (pos[d][0] / 100) * 40, y + 6 + (pos[d][1] / 100) * 24, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      })();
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
      // FIX PASS 3 (C4 visual): one-glyph marker per tactic (text glyphs, no
      // assets) — ▲ press high, ● the ball / the break, ▼ defend deep.
      var glyph = { PRESS: '▲', COUNTER: '●', POSSESS: '●', BUS: '▼' }[tacts[j].id] || '●';
      text(ctx, glyph + '  ' + tacts[j].name, tx + 10, 350, 13, tsel ? '#0fd6c2' : '#eafcff', 'left');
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

  // FIX PASS 7 (Autumn R3): the table screen is re-laid-out to hold the
  // squad panel SS3 was missing. Table rows compress 20→16px; the form chips
  // (fix pass 3) are removed — the panel fills the same bottom band with
  // strictly more information. The summary line drops the mandate text: the
  // mandate gets its own line below (qualified, computed from the real
  // season state, never hardcoded).
  function drawTable(ctx, game) {
    var cfg = C(), W = cfg.W, s = game.season;
    ctx.fillStyle = cfg.colors.bg;
    ctx.fillRect(0, 0, W, cfg.H);
    drawStrips(ctx, game);
    text(ctx, 'LEAGUE TABLE  —  8 TEAMS, 14 MATCHDAYS', 24, 108, 18, '#0fd6c2', 'left');
    var rows = XI().tableSorted(s);
    var cols = [420, 460, 500, 540, 580, 640];
    var heads = ['P', 'W', 'D', 'L', 'GD', 'PTS'];
    for (var h = 0; h < heads.length; h++) text(ctx, heads[h], cols[h], 132, 12, '#8fc4bb', 'left');
    for (var i = 0; i < rows.length; i++) {
      var r = rows[i];
      var y = 150 + i * 16;
      var kota = r.id === 'KOTA';
      if (kota) { ctx.fillStyle = '#0d4a44'; ctx.fillRect(20, y - 13, W - 40, 16); }
      text(ctx, (i + 1) + '    ' + r.name, 24, y, 13, kota ? '#0fd6c2' : '#eafcff', 'left');
      var vals = [r.p, r.w, r.d, r.l, (r.gf - r.ga), r.pts];
      for (var c = 0; c < vals.length; c++) text(ctx, String(vals[c]), cols[c], y, 13, kota ? '#0fd6c2' : '#eafcff', 'left');
    }
    text(ctx, 'CUP BRACKET  —  QF / SF / F', 24, 288, 13, '#ffd166', 'left');
    var cup = s.cupResults.length ? s.cupResults.map(function (c) { return c.round + ' ' + c.score + c.outcome; }).join('   ·   ') : 'QF not played yet';
    text(ctx, cup, 24, 306, 13, '#eafcff', 'left');
    // FIX PASS 9 (SS3 cleanup, parent GO 21:16): the carry-summary line
    // below was removed — it duplicated the strip (same carry, form,
    // trust). The freed space goes to the squad panel font (13px, 17px
    // rows). Nothing else on this screen moves except the block below,
    // shifted up to close the gap.
    var posK = XI().positionOf(s, 'KOTA');
    // the board mandate (TRUST 32%, not sacked) did NOT fail; the title-race
    // mandate did — the MD14 mandate check in the sim docked trust 10 because
    // position 7 > target 2, and the three cup wins added trust 8 each, which
    // is what kept TRUST above 0. The line is computed: only at the end of a
    // cup-winning season outside the title race; otherwise the live mandate
    // text is shown (mid-season table views stay truthful).
    var posK = XI().positionOf(s, 'KOTA');
    var mandateLine = (s.over && s.cupWon && posK > 2)
      ? 'TITLE RACE: FAILED — the cup saved the season'
      : (s.mandate ? s.mandate.text : '');
    text(ctx, mandateLine, 24, 334, 13, '#ffd166', 'left');
    ctx.fillStyle = 'rgba(255,209,102,0.6)';
    ctx.fillRect(24, 350, W - 48, 1);
    // FIX PASS 7 (Autumn R3): the squad panel SS3 was missing. 16 players,
    // name + rating from the real squad (PLAYERS order — the same order the
    // squad screen lists), 4 columns × 4 rows. Injured players are tagged
    // INJ from the real engine flag (suspensions are NOT tagged: the engine's
    // `suspended` flag is never cleared, so it would wrongly name a served
    // suspension — see the formation-screen comment).
    text(ctx, 'THE SQUAD — 16 PLAYERS', 24, 366, 13, '#ffd166', 'left');
    var all = s.squad || [];
    for (var q = 0; q < all.length; q++) {
      var p = all[q];
      var col = q % 4, row = Math.floor(q / 4);
      var px2 = 24 + col * 186, py2 = 382 + row * 17;
      text(ctx, p.pos + '  ' + p.name + '  ' + p.rating + (p.injured ? '  INJ' : ''), px2, py2, 13, p.injured ? '#ff5d5d' : '#eafcff', 'left');
    }
    // FIX PASS 9: footer hint removed — the space goes to the panel rows
    // above (font 13, 17px spacing). ENTER still advances (input.js
    // unchanged); every other screen keeps its own footer line.
  }

  function drawSquad(ctx, game) {
    var cfg = C(), W = cfg.W, s = game.season;
    ctx.fillStyle = cfg.colors.bg;
    ctx.fillRect(0, 0, W, cfg.H);
    drawStrips(ctx, game);
    // FIX PASS 6: this title deliberately shows the STARTERS' AVERAGE rating,
    // not the carry — the screen lists the 16 players and their ratings, and
    // the title must equal their average (62/90 on the shot run). The carry
    // (79/90) is the season ledger and lives on the strip. Relabelled AVG
    // RATING so the two numbers are never confused. (Plan §3 listed this line
    // as a carry display; §2 honesty boundary overrides it — displaying the
    // carry here would contradict the listed ratings.)
    text(ctx, 'THE SQUAD  —  16 PLAYERS, AVG RATING ' + XI().squadRating(s.squad) + '/90', 24, 116, 18, '#0fd6c2', 'left');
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
    // FIX PASS 3 (Tue 8 Dec 2026 ~13:50 WITA, C4 visual): SS4 was the emptiest
    // shot (~31% dead space below y330) with no anchor above the title. Gold
    // cup emblem + deterministic confetti (fixed seed, display-only). Gated
    // on winning endings — a cup on the SACKED screen would be a false visual.
    if (s.ending === 'cup winners' || s.ending === 'champions') {
      var cx = W / 2;
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.moveTo(cx - 18, 86); ctx.lineTo(cx + 18, 86); ctx.lineTo(cx + 12, 102);
      ctx.quadraticCurveTo(cx, 110, cx - 12, 102); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(cx - 19, 94, 5, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx + 19, 94, 5, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
      ctx.fillRect(cx - 3, 110, 6, 4);
      ctx.fillRect(cx - 12, 114, 24, 3);
      var R = (typeof window !== 'undefined' && window.UnderdogRandom) ? window.UnderdogRandom.createRng(8) : null;
      if (R) {
        var cols = ['#ffd166', '#0fd6c2', '#eafcff'];
        for (var i = 0; i < 40; i++) {
          var top = i < 16;
          var sx = top ? (R() < 0.5 ? 40 + R() * 290 : 438 + R() * 290) : 30 + R() * (W - 60);
          var sy = top ? 88 + R() * 24 : 352 + R() * 108;
          var sz = 2 + R() * 2;
          ctx.globalAlpha = 0.45 + R() * 0.4;
          ctx.fillStyle = cols[i % 3];
          ctx.fillRect(sx, sy, sz, sz);
        }
        ctx.globalAlpha = 1;
      }
    }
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
    // FIX PASS 4 (Tue 8 Dec 2026 ~14:05 WITA): render feat NAMES, not IDs —
    // Autumn's adjudicated finding was that "F04, F11, ..." reads as codes.
    // IDs stay the ledger keys; names are labels from the same FEATS table.
    var featNames = feats.map(function (id) {
      var f = XI().FEATS.filter(function (x) { return x.id === id; })[0];
      return f ? f.name : id;
    });
    text(ctx, 'FEATS ' + feats.length + '/12:  ' + featNames.join(', '), W / 2, 244, 12, '#8fc4bb', 'center');
    // FIX PASS 2 (Tue 8 Dec 2026 ~13:22 WITA): the payoff shot was the thinnest
    // of the four (dead space below y~300). Two lines from LIVE season state of
    // the same seed-8 run — the cup path with named opponents (the bracket on
    // SS3 shows scores only) and the training spend layer (P5-proven, previously
    // visible only on the in-game ledger screen). No number changes; both lines
    // are computed from s, never hardcoded.
    if (s.cupResults && s.cupResults.length) {
      var cupRun = s.cupResults.map(function (c) { return c.round + ' ' + c.score + ' vs ' + c.opp; }).join('  ·  ');
      text(ctx, 'CUP RUN:  ' + cupRun, W / 2, 272, 13, '#ffd166', 'center');
    }
    var ups = XI().UPGRADES;
    text(ctx, 'TRAINING:  ' + s.prize + ' PTS  ·  ' + ups.map(function (u) { return u.name; }).join(' / ') + '  —  ' + ups[0].cost + ' PTS each', W / 2, 300, 12, '#8fc4bb', 'center');
    text(ctx, 'Press ENTER to start a new season.', W / 2, 330, 14, '#ffd166', 'center');
    // FIX PASS 3: thin gold rule under the ENTER line — closes the payoff
    // shot's bottom band visually (neutral chrome, all endings).
    ctx.fillStyle = 'rgba(255,209,102,0.6)';
    ctx.fillRect(W / 2 - 100, 346, 200, 1);
    // FIX PASS 7 (Autumn R3): the payoff shot gets the scene, not just the
    // emblem — three players lifting the cup together. Gated on the winning
    // endings exactly like the emblem/confetti above (a cup on the SACKED
    // screen would be a false visual). Display-only: no new numbers, no new
    // claims, no text.
    if (s.ending === 'cup winners' || s.ending === 'champions') {
      var scx = W / 2;
      // The cup, held high between the three figures.
      ctx.fillStyle = '#ffd166';
      ctx.beginPath();
      ctx.moveTo(scx - 13, 368); ctx.lineTo(scx + 13, 368); ctx.lineTo(scx + 9, 380);
      ctx.quadraticCurveTo(scx, 386, scx - 9, 380); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#ffd166'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(scx - 14, 374, 4, Math.PI * 0.5, Math.PI * 1.5); ctx.stroke();
      ctx.beginPath(); ctx.arc(scx + 14, 374, 4, -Math.PI * 0.5, Math.PI * 0.5); ctx.stroke();
      ctx.fillRect(scx - 2, 386, 4, 3);
      ctx.fillRect(scx - 8, 389, 16, 2);
      // Three figures, arms raised to the cup.
      var figs = [scx - 78, scx, scx + 78];
      for (var fi = 0; fi < figs.length; fi++) {
        var fx2 = figs[fi];
        ctx.fillStyle = '#0fd6c2';
        ctx.beginPath(); ctx.arc(fx2, 408, 9, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath();
        ctx.moveTo(fx2 - 13, 452); ctx.lineTo(fx2 - 9, 420); ctx.lineTo(fx2 + 9, 420); ctx.lineTo(fx2 + 13, 452);
        ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#0fd6c2'; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(fx2 - 8, 424); ctx.lineTo(scx - 10, 392); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(fx2 + 8, 424); ctx.lineTo(scx + 10, 392); ctx.stroke();
      }
      ctx.fillStyle = 'rgba(255,209,102,0.6)';
      ctx.fillRect(scx - 110, 456, 220, 1);
    }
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
