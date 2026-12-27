// Saved progress. Everything merges, so a phone and a computer can both be used without losing work.
// S.days[date][device] = {l: lessons, r: reviews, x: xp}   S.les[id] = {n: times, f: first date, b: best %}
// S.note[caseId] = {code, see, act, doubt, u} is the learner's own recommendation, newest wins
// S.rev["lessonId#index"] = {s: stage, d: due date or null, u: last change}
const STEPS = [1, 3, 7, 14], LS = 'core20-v1' + (typeof window !== 'undefined' && window.CG?.uid ? '-' + window.CG.uid : '');
const P = {
  empty: () => ({v: 1, days: {}, les: {}, rev: {}, note: {}}),
  today: () => new Date(Date.now() + 7 * 36e5).toISOString().slice(0, 10), // Vietnam time, UTC+7
  add: (d, n) => new Date(Date.parse(d + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10),
  week: d => P.add(d, -((new Date(d + 'T00:00:00Z').getUTCDay() + 6) % 7)), // that week's Monday
  sum(day) { const t = {l: 0, r: 0, x: 0}; for (const v of Object.values(day || {})) for (const k in t) t[k] += v[k] || 0; return t; },
  studied(day) { const t = P.sum(day); return t.l > 0 || t.r >= 5; },
  merge(a, b) {
    const o = P.empty();
    for (const s of [a, b]) {
      if (!s) continue;
      for (const d in s.days || {}) for (const dev in s.days[d]) {
        const t = ((o.days[d] ??= {})[dev] ??= {l: 0, r: 0, x: 0});
        for (const k in t) t[k] = Math.max(t[k], s.days[d][dev][k] || 0);
      }
      for (const id in s.les || {}) { const x = s.les[id], t = o.les[id]; o.les[id] = t ? {n: Math.max(t.n, x.n), f: t.f < x.f ? t.f : x.f, b: Math.max(t.b, x.b)} : {...x}; }
      for (const id in s.note || {}) if (!o.note[id] || s.note[id].u > o.note[id].u) o.note[id] = {...s.note[id]};
      for (const id in s.rev || {}) if (!o.rev[id] || s.rev[id].u > o.rev[id].u) o.rev[id] = {...s.rev[id]};
    }
    return o;
  },
  key: v => v && typeof v === 'object' ? '{' + Object.keys(v).sort().map(k => k + ':' + P.key(v[k])).join() + '}' : JSON.stringify(v),
  // One missed day a week (Monday to Sunday) is covered by a freeze, automatically.
  streak(days, today) {
    const on = Object.keys(days).filter(d => P.studied(days[d])).sort(), r = {cur: 0, best: 0, total: on.length, frozen: new Set(), left: 1, today: P.studied(days[today]), lost: 0};
    if (!on.length) return r;
    const used = new Set();
    for (let d = on[0]; d <= today; d = P.add(d, 1)) {
      if (P.studied(days[d])) { r.cur++; r.best = Math.max(r.best, r.cur); r.lost = 0; }
      else if (d === today) break;
      else if (r.cur && !used.has(P.week(d))) { used.add(P.week(d)); r.frozen.add(d); }
      else if (r.cur) { r.lost = r.cur; r.cur = 0; }
    }
    r.left = used.has(P.week(today)) ? 0 : 1;
    return r;
  },
  nextReview(old, right, today) {
    const s = right ? (old ? old.s + 1 : 0) : 0;
    return {s, d: s < STEPS.length ? P.add(today, STEPS[s]) : null, u: Date.now()};
  }
};
if (typeof module !== 'undefined') module.exports = P;
