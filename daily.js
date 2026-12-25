/* Today's board. Same days and boards as the app: day 1 is 21 December 2026. */
(async () => {
  const $ = q => document.getElementById(q), DAY1 = 20808, C = {tray: '#3b4a86', edge: '#2c3869', peg: '#55659f', rim: '#fff0cf', cream: '#fff6e3', hurry: '#ff8a2b', stone: '#b08a66', switch: '#b98bff', ice: '#7fd6ff', key: '#ffd23e', door: '#2fd0b5', mirror: '#d5deef', go: '#6fe06f', stop: '#ff5a4d'};
  const TEXT = {hurry: 'Orange: must leave before its number reaches 0.', stone: 'Brown: drops a stone in front of its head.', switch: 'Purple ring: when it leaves, striped arrows turn around.', mirror: 'Mirror: turns an arrow, then swings the other way.', ice: 'Ice: frozen until its number reaches 0.', door: 'Doors: open or shut each time an arrow leaves.', key: 'Key: opens every lock when it leaves.'};
  const now = new Date(), today = Math.floor(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
  let all; try { all = await (await fetch('daily.json')).json(); } catch (e) { $('tip').textContent = 'The puzzle could not load. Check your connection and reload.'; return; }
  const d = all[(((today - DAY1) % all.length) + all.length) % all.length], still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  let b = new Board(d), held = -1, bump = null, fly = [], won = false, cell = 60, dpr = 1;
  let seen = {}; try { seen = JSON.parse(localStorage.arrowDays || '{}') || {}; } catch (e) {}
  const cv = $('board'), x = cv.getContext('2d'), M = p => [24 + (p[0] + .5) * cell, 24 + (p[1] + .5) * cell];
  $('title').textContent = 'Arrow puzzle, ' + now.toLocaleDateString('en-GB', {day: 'numeric', month: 'short'}); $('sub').textContent = d.g + '. Tap the arrows out in the right order.';
  const kinds = new Set(d.a.map(a => a.k || (a.l ? 'hurry' : a.i ? 'ice' : '')).filter(Boolean)); if (d.m) kinds.add('mirror'); if (d.d || d.e) kinds.add('door');
  $('rules').innerHTML = [...kinds].map(k => TEXT[k]).join('<br>');
  const streak = () => { let n = 0, t = today; if (!seen[t]) t--; while (seen[t]) { n++; t--; } return n; };

  function size() { dpr = devicePixelRatio || 1; const w = cv.clientWidth; cell = Math.min((w - 48) / b.w, 78); cv.style.height = b.h * cell + 56 + 'px'; cv.width = w * dpr; cv.height = (b.h * cell + 56) * dpr; paint(); }
  const off = () => (cv.clientWidth - b.w * cell - 48) / 2;
  const line = (p, w, c) => { x.strokeStyle = c; x.lineWidth = w; x.lineCap = x.lineJoin = 'round'; x.beginPath(); x.moveTo(...p[0]); for (let k = 1; k < p.length - 1; k++) x.arcTo(...p[k], ...p[k + 1], cell * .3); x.lineTo(...p[p.length - 1]); x.stroke(); };
  const dot = (p, r, c) => { x.fillStyle = c; x.beginPath(); x.arc(p[0], p[1], r, 0, 7); x.fill(); };
  const box = (X, Y, w, h, r, c) => { x.fillStyle = c; x.beginPath(); x.roundRect(X, Y, w, h, r); x.fill(); };
  const dark = (c, f) => '#' + [1, 3, 5].map(k => Math.round(parseInt(c.substr(k, 2), 16) * f).toString(16).padStart(2, '0')).join('');
  const move = (p, dx, dy) => p.map(q => [q[0] + dx, q[1] + dy]);
  function one(p, c, w) { // body and head
    line(p, w, c); const e = p[p.length - 1], f = p[p.length - 2], l = Math.hypot(e[0] - f[0], e[1] - f[1]) || 1, u = [(e[0] - f[0]) / l, (e[1] - f[1]) / l], g = w / (cell * .33);
    x.fillStyle = x.strokeStyle = c; x.lineWidth = cell * .11 * g; x.beginPath(); x.moveTo(e[0] + u[0] * cell * .3 * g, e[1] + u[1] * cell * .3 * g); for (const s of [1, -1]) x.lineTo(e[0] - u[0] * cell * .06 - s * u[1] * cell * .235 * g, e[1] - u[1] * cell * .06 + s * u[0] * cell * .235 * g); x.closePath(); x.fill(); x.stroke();
  }
  function solid(draw, c) { draw(0, 7, 'rgba(15,20,50,.32)'); draw(0, 4.5, dark(c, .68)); draw(0, 0, c); }
  function arrow(i, p, hit) {
    const a = b.arrows[i], c = hit ? C.stop : a.limit ? C.hurry : a.striped || a.kind === 'switch' ? C.switch : a.kind === 'stone' ? C.stone : a.kind === 'key' ? C.key : C.cream, left = Math.max((a.limit || a.ice) - b.n, 0);
    if (b.frozen(i)) line(p, cell * .62, 'rgba(127,214,255,.42)');
    solid((X, Y, k) => one(move(p, X, Y), k, cell * .33), c); line(move(p, -.6, -cell * .05), cell * .07, 'rgba(255,255,255,.4)');
    if (a.striped) { x.save(); x.setLineDash([cell * .12, cell * .2]); x.lineDashOffset = -cell * .2; x.lineCap = 'butt'; x.strokeStyle = C.tray; x.lineWidth = cell * .33; x.beginPath(); x.moveTo(...p[0]); for (let k = 1; k < p.length - 1; k++) x.arcTo(...p[k], ...p[k + 1], cell * .3); x.lineTo(...p[p.length - 1]); x.stroke(); x.restore(); }
    const badge = (c, t) => { solid((X, Y, k) => dot([p[0][0] + X, p[0][1] + Y], cell * .36, k), c); if (t !== '') word(p[0], t, cell * .46); };
    if (a.limit) badge(C.hurry, left); else if (a.ice && left) badge(C.ice, left); else if (a.kind === 'switch') { badge(C.switch, ''); dot(p[0], cell * .2, C.tray); } else if (a.kind === 'stone') { solid((X, Y, k) => dot([p[0][0] + X, p[0][1] + Y], cell * .29, k), C.stone); } else if (a.kind === 'key') { badge(C.key, ''); lock(p[0], .7, C.edge); }
  }
  const word = (p, t, s) => { x.fillStyle = C.edge; x.font = `900 ${s}px Nunito,system-ui,sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, p[0], p[1] + s * .06); };
  function lock(p, k, c) { const r = cell * .3 * k; x.strokeStyle = c; x.lineWidth = r * .32; x.beginPath(); x.arc(p[0], p[1] - r * .3, r * .6, Math.PI, 0); x.stroke(); box(p[0] - r, p[1] - r * .3, r * 2, r * 1.4, r * .25, c); }
  function paint() {
    x.setTransform(dpr, 0, 0, dpr, off() * dpr, 0); x.clearRect(-off(), 0, cv.clientWidth, cv.clientHeight);
    const W = b.w * cell, H = b.h * cell; box(1, 1, W + 46, H + 46, 34, C.rim); box(10, 10, W + 28, H + 28, 26, C.edge); box(10, 16, W + 28, H + 22, 24, C.tray);
    x.save(); x.beginPath(); x.rect(-off(), 0, cv.clientWidth, H + 56); x.clip();
    for (let j = 0; j < b.h; j++) for (let i = 0; i < b.w; i++) { const p = M([i, j]); dot([p[0], p[1] - 1.5], cell * .1, C.edge); dot([p[0], p[1] + 1], cell * .083, C.peg); }
    const pebble = q => solid((X, Y, k) => dot([M(q)[0] + X, M(q)[1] + Y], cell * .38, k), C.stone);
    (d.r || []).forEach(pebble); b.stones.forEach(pebble);
    [d.d || [], d.e || []].forEach((l, q) => l.forEach(p => { const [X, Y] = M(p), r = cell * .42; box(X - r, Y - r, r * 2, r * 2, 6, 'rgba(47,208,181,.2)'); const k = b.n % 2 === q ? r - 1.2 : cell * .16; for (const s of [-1, 1]) for (const t of [-1, 1]) box(s < 0 ? X - r : X + r - k, t < 0 ? Y - r : Y + r - k, k, k, 3, C.door); }));
    (d.k || []).forEach(q => { if (b.unlocked()) { x.strokeStyle = 'rgba(255,210,62,.4)'; x.lineWidth = 2.5; x.beginPath(); x.arc(...M(q), cell * .3, 0, 7); x.stroke(); } else lock(M(q), 1, C.key); });
    b.mirrors.forEach(m => { const p = M([m.x, m.y]), s = m.side ? 1 : -1, v = cell * .27; dot(p, cell * .45, 'rgba(213,222,239,.2)'); solid((X, Y, k) => line([[p[0] - v + X, p[1] - v * s + Y], [p[0] + v + X, p[1] + v * s + Y]], cell * .19, k), C.mirror); });
    if (held >= 0 && !b.gone[held]) { const w = b.path(held), ok = w.ok && !b.frozen(held), c = b.cells[held], p = [c[c.length - 1], ...w.cells].map(M); if (w.ok) p.push([p[p.length - 1][0] + w.dir[0] * cell * .4, p[p.length - 1][1] + w.dir[1] * cell * .4]); x.globalAlpha = .55; if (!b.frozen(held)) p.length > 1 && line(p, cell * .4, ok ? C.go : C.stop); line(c.map(M), cell * .56, ok ? C.go : C.stop); x.globalAlpha = 1; }
    b.cells.forEach((c, i) => { if (b.gone[i]) return; let p = c.map(M); const hit = bump && bump.i === i; if (hit) { const v = b.dir(i), s = Math.sin(bump.t * Math.PI) * cell * .2; p = move(p, v[0] * s, v[1] * s); } arrow(i, p, hit); });
    fly.forEach(f => { const p = cut(f.p, f.s, f.s + f.len); if (p.length > 1) solid((X, Y, k) => one(move(p, X, Y), k, cell * .33), f.c); });
    x.restore();
  }
  function cut(p, a, z) { const o = []; let s = 0; for (let k = 0; k < p.length - 1; k++) { const l = Math.hypot(p[k + 1][0] - p[k][0], p[k + 1][1] - p[k][1]), P = t => [p[k][0] + (p[k + 1][0] - p[k][0]) * t, p[k][1] + (p[k + 1][1] - p[k][1]) * t]; if (l && s + l > a && s < z) { if (!o.length) o.push(P(Math.max((a - s) / l, 0))); o.push(P(Math.min((z - s) / l, 1))); } s += l; } return o; }
  let last = 0, on = false;
  function tick(t) { const dt = Math.min((t - last) / 1000, .05); last = t; fly.forEach(f => { f.v = Math.min(f.v + dt * cell * 90, cell * 42); f.s += f.v * dt; }); fly = fly.filter(f => f.s < f.total); if (bump) { bump.t += dt * 4; if (bump.t >= 1) bump = null; } paint(); if (fly.length || bump) requestAnimationFrame(tick); else { on = false; if (won) end(); } }
  const run = () => { if (!on) { on = true; last = performance.now(); requestAnimationFrame(tick); } };
  const say = t => { $('tip').textContent = t; };
  function tap(i) {
    if (won || b.late()) return;
    if (!b.free(i)) { bump = {i, t: 0}; say(b.frozen(i) ? `Frozen: ${b.arrows[i].ice - b.n} more must leave first.` : 'Blocked. Clear its way first.'); run(); return; }
    const w = b.path(i), a = b.arrows[i], p = [...b.cells[i], ...w.cells].map(M), e = p[p.length - 1], len = (b.cells[i].length - 1) * cell; p.push([e[0] + w.dir[0] * (cell * 9 + len), e[1] + w.dir[1] * (cell * 9 + len)]);
    if (!still) fly.push({p, s: 0, v: cell * 9, len, total: (p.length - 2) * cell + cell * 4, c: a.limit ? C.hurry : a.striped || a.kind === 'switch' ? C.switch : a.kind === 'stone' ? C.stone : a.kind === 'key' ? C.key : C.cream});
    b.take(i);
    if (b.late()) say('An orange arrow ran out of time. Undo.'); else if (b.done()) { won = true; seen[today] = 1; try { localStorage.arrowDays = JSON.stringify(seen); } catch (e) {} say(''); } else if (!b.moves().length) say('No arrow can move. Undo, and think again.'); else say('Hold an arrow to see its path');
    run();
  }
  function end() { const n = streak(); $('days').textContent = n > 1 ? `${n} days in a row. A new board tomorrow.` : 'A new board tomorrow.'; $('won').hidden = false; }
  function pick(e) { const r = cv.getBoundingClientRect(), X = e.clientX - r.left - off(), Y = e.clientY - r.top; let best = -1, bd = cell * .62; b.cells.forEach((c, i) => { if (b.gone[i]) return; const p = c.map(M); for (let k = 0; k < p.length - 1; k++) { const [ax, ay] = p[k], [bx, by] = p[k + 1], t = Math.max(0, Math.min(1, ((X - ax) * (bx - ax) + (Y - ay) * (by - ay)) / (cell * cell))), q = Math.hypot(X - ax - t * (bx - ax), Y - ay - t * (by - ay)); if (q < bd) { bd = q; best = i; } } }); return best; }
  cv.addEventListener('pointerdown', e => { held = won ? -1 : pick(e); paint(); });
  cv.addEventListener('pointermove', e => { if (held >= 0 && pick(e) !== held) { held = -1; paint(); } });
  cv.addEventListener('pointerup', e => { const i = held; held = -1; if (i >= 0 && pick(e) === i) tap(i); else paint(); });
  cv.addEventListener('pointercancel', () => { held = -1; paint(); }); cv.addEventListener('contextmenu', e => e.preventDefault());
  $('undo').onclick = () => { if (!won && b.undo()) { fly = []; say('Hold an arrow to see its path'); paint(); } };
  $('again').onclick = () => { b = new Board(d); fly = []; won = false; $('won').hidden = true; say('Hold an arrow to see its path'); paint(); };
  $('share').onclick = async () => { const n = streak(), t = (seen[today] ? `I cleared today's Hard Arrows puzzle${n > 1 ? `, ${n} days in a row` : ''}. Can you?` : "Today's Hard Arrows puzzle. Which arrow goes first?"), url = location.href.split(/[?#]/)[0]; try { if (navigator.share) await navigator.share({text: t, url}); else { await navigator.clipboard.writeText(t + ' ' + url); say('Copied. Paste it to a friend.'); } } catch (e) {} };
  addEventListener('resize', size); if (document.fonts) document.fonts.ready.then(paint); size();
  if (new URLSearchParams(location.search).has('test')) window.game = {get b() { return b; }, M: p => { const q = M(p); return [q[0] + off(), q[1]]; }, d, today};
})();
