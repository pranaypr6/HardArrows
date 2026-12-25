/* The same rules as the app (scripts/rules.gd). tests/web.sh plays both against each other. No drawing here. */
function Board(d) {
  this.d = d; this.w = d.w; this.h = d.h; this.past = [];
  this.arrows = d.a.map(a => ({kind: a.k || 'plain', striped: !!a.s, limit: a.l || 0, ice: a.i || 0}));
  this.cells = d.a.map(a => a.c); this.gone = d.a.map(() => false); this.n = 0; this.stones = [];
  this.mirrors = (d.m || []).map(m => ({x: m[0], y: m[1], side: m[2]}));
}
const at = p => p[0] + p[1] * 100;
Board.prototype = {
  dir(i) { const c = this.cells[i], a = c[c.length - 1], b = c[c.length - 2]; return [a[0] - b[0], a[1] - b[1]]; },
  unlocked() { return this.arrows.some((a, i) => a.kind === 'key' && this.gone[i]); },
  occupied() {
    const o = new Set(), d = this.d;
    for (const p of [d.r || [], this.stones, (this.n % 2 ? d.e : d.d) || [], this.unlocked() ? [] : d.k || []]) p.forEach(q => o.add(at(q)));
    this.cells.forEach((c, i) => { if (!this.gone[i]) c.forEach(q => o.add(at(q))); });
    return o;
  },
  path(i, o) {
    o = o || this.occupied(); const c = this.cells[i]; let d = this.dir(i), p = [c[c.length - 1][0] + d[0], c[c.length - 1][1] + d[1]]; const out = [], seen = [];
    while (p[0] >= 0 && p[1] >= 0 && p[0] < this.w && p[1] < this.h && out.length < 200) {
      out.push(p); if (o.has(at(p))) return {cells: out, dir: d, ok: false, mirrors: seen};
      this.mirrors.forEach((m, k) => { if (m.x === p[0] && m.y === p[1]) { d = m.side === 0 ? [-d[1], -d[0]] : [d[1], d[0]]; if (!seen.includes(k)) seen.push(k); } });
      p = [p[0] + d[0], p[1] + d[1]];
    }
    return {cells: out, dir: d, ok: out.length < 200, mirrors: seen};
  },
  frozen(i) { return this.n < this.arrows[i].ice; },
  free(i, o) { return !this.gone[i] && !this.frozen(i) && this.path(i, o).ok; },
  moves() { const o = this.occupied(); return this.arrows.map((_, i) => i).filter(i => this.free(i, o)); },
  take(i) {
    this.past.push({i, cells: this.cells.slice(), gone: this.gone.slice(), stones: this.stones.slice(), n: this.n, sides: this.mirrors.map(m => m.side)});
    this.path(i).mirrors.forEach(k => { this.mirrors[k].side = 1 - this.mirrors[k].side; });
    this.gone[i] = true; this.n++;
    const c = this.cells[i], e = c[c.length - 1], d = this.dir(i);
    if (this.arrows[i].kind === 'stone') this.stones.push([e[0] + d[0], e[1] + d[1]]);
    if (this.arrows[i].kind === 'switch') this.cells = this.cells.map((q, j) => this.arrows[j].striped && !this.gone[j] ? q.slice().reverse() : q);
  },
  get took() { return this.past.map(p => p.i); },
  undo() {
    const p = this.past.pop(); if (!p) return false;
    this.cells = p.cells; this.gone = p.gone; this.stones = p.stones; this.n = p.n; this.mirrors.forEach((m, k) => { m.side = p.sides[k]; }); return true;
  },
  late() { return this.arrows.some((a, i) => a.limit > 0 && !this.gone[i] && this.n >= a.limit); },
  done() { return !this.gone.includes(false); },
  /* An order that clears the board from here: a list of arrows, null when there is none, undefined when it took too long. */
  solve(budget = 40000) {
    const dead = new Set(); let left = budget;
    const go = () => {
      if (this.done()) return [];
      if (--left < 0) return undefined;
      const key = this.gone.map(g => g ? 1 : 0).join('') + this.mirrors.map(m => m.side).join('') + this.stones.map(at).sort().join();
      if (dead.has(key)) return null;
      for (const i of this.moves().sort((a, b) => (this.arrows[a].limit || 99) - (this.arrows[b].limit || 99))) {
        this.take(i); const r = this.late() ? null : go(); this.undo();
        if (r) return [i, ...r]; if (r === undefined) return undefined;
      }
      dead.add(key); return null;
    };
    return this.late() ? null : go();
  },
};
if (typeof module !== 'undefined') module.exports = Board;
