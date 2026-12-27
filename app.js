(() => { // a real function scope: names such as open must not replace the browser's own
const $ = (s, e = document) => e.querySelector(s), $$ = (s, e = document) => [...e.querySelectorAll(s)];
const app = $('#app'), esc = s => String(s).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
const mem = {get: k => { try { return JSON.parse(localStorage.getItem('c20-' + k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('c20-' + k, JSON.stringify(v)); } catch {} }};
const LSget = () => { try { return JSON.parse(localStorage.getItem(LS)); } catch { return null; } }, LSset = v => { try { localStorage.setItem(LS, JSON.stringify(v)); } catch {} };

/* ---------- two languages: every text is [Vietnamese, English] ---------- */
let L = mem.get('lang') === 1 ? 1 : 0;
const x = v => Array.isArray(v) ? v[L] : v;
const T = {
  today: ['Hôm nay', 'Today'], practice: ['Luyện', 'Practice'], book: ['Sổ nghề', 'Notebook'], progress: ['Tiến bộ', 'Progress'],
  beats: ['Hỏi,Soi,Viết,Kiểm,Chốt', 'Ask,Look,Write,Check,Decide'], parts: ['Công thức,Quy tắc,Ví dụ,Luyện', 'Formula,Rules,Example,Practice'], more: ['Xem bước tiếp theo', 'Show the next step'], good: ['Đúng', 'Right'], bad: ['Sai', 'Wrong'], start: ['Vào việc', 'Start'], resume: ['Học tiếp', 'Continue'],
  check: ['Kiểm tra', 'Check'], next: ['Tiếp tục', 'Next'], prev: ['Câu trước', 'Previous'], data: ['Dữ liệu để trả lời', 'Data for this question'], mine: ['Kết quả câu lệnh bạn đã viết', 'Result of the query you wrote'], recall: ['Xem lại cách dùng', 'How to use'], cols: ['Bấm để chèn tên bảng, tên cột', 'Tap to insert a table or column'], again: ['Thử lại', 'Try again'], show: ['Xem đáp án', 'Show answer'], hint: ['Xem gợi ý', 'Show a hint'], hintL: ['Gợi ý:', 'Hint:'], right: ['Đúng.', 'Correct.'], not: ['Chưa đúng.', 'Not yet.'], answer: ['Đáp án:', 'Answer:'],
  read: ['Xem dữ liệu, chọn một câu trả lời ở bên dưới, rồi bấm Kiểm tra.', 'Read the data, tap one answer below it, then tap Check.'],
  pick: ['Chọn một câu, rồi bấm Kiểm tra.', 'Tap one answer, then tap Check.'], fill: ['Chọn các từ bên dưới để điền vào ô trống, rồi bấm Kiểm tra.', 'Tap the words below to fill the empty boxes, then tap Check.'], order: ['Bấm các dòng theo đúng thứ tự, rồi bấm Kiểm tra. Bấm lại để bỏ ra.', 'Tap the lines in the right order, then tap Check. Tap again to take one back.'], write: ['Viết câu lệnh vào ô màu tối, rồi bấm Kiểm tra.', 'Type in the dark box, then tap Check.'],
  table: ['Bảng dữ liệu', 'Data'], db: ['Bảng dữ liệu', 'Data'], close: ['Đóng', 'Close'], allRows: ['Xem hết', 'Show all'], meaning: ['Nghĩa của các cột', 'What the columns mean'], result: ['Kết quả', 'Result'], loading: ['Đang tải…', 'Loading…'], num: ['số', 'number'], txt: ['chữ', 'text'],
  noEngine: ['Chưa tải được bộ chạy SQL. Kiểm tra mạng rồi thử lại.', 'The SQL engine did not load. Check your connection and try again.']
};
const t = k => T[k][L], BE = c => t(c.for ? 'parts' : 'beats').split(',');
const fmt = n => typeof n === 'number' ? n.toLocaleString(L ? 'en-US' : 'vi-VN', {maximumFractionDigits: 2}) : n;
const say = (vi, en) => L ? en : vi, many = (n, vi, en) => L ? n + ' ' + en + (n === 1 ? '' : 's') : n + ' ' + vi;

/* ---------- saving (same merge as on every device) ---------- */
let S = P.merge(LSget(), null), ref = null, sync = 'wait', busy = false, again = false, dev = mem.get('dev');
if (!dev) mem.set('dev', dev = 'd' + Math.random().toString(36).slice(2, 9));
const SY = {wait: ['Đang nối với tiến độ đã lưu…', 'Connecting to your saved progress…'], ok: ['Đã lưu vào tài khoản của bạn. Điện thoại và máy tính dùng chung một tiến độ.', 'Saved to your account. Your phone and computer share the same progress.'], local: ['Mới lưu trong trình duyệt này. ' + (window.CG ? 'Đăng nhập Google để dùng chung tiến độ trên mọi thiết bị.' : 'Đăng nhập Claude rồi mở app để dùng chung tiến độ trên mọi thiết bị.'), 'Saved only in this browser. ' + (window.CG ? 'Sign in with Google to share progress between devices.' : 'Open the app signed in to Claude to share progress between devices.')], slow: ['Chưa nối được với nơi lưu tiến độ. Bài mới vẫn được giữ ở đây và gửi đi sau.', 'Your saved progress cannot be reached yet. New work is kept here and sent later.']};
const setSync = s => { sync = s; const e = $('#sync'); if (e) e.textContent = x(SY[s]); };
async function push() {
  if (!ref) return; if (busy) { again = true; return; } busy = true;
  try { await ref.set(JSON.parse(JSON.stringify(S))); setSync('ok'); } catch (e) { if (e?.code === 'unavailable') setTimeout(push, 5000 + Math.random() * 3000); setSync('slow'); }
  busy = false; if (again) { again = false; push(); }
}
const save = () => { S = P.merge(LSget(), S); LSset(S); push(); if (P.studied(S.days[P.today()])) window.CG?.studied(P.today()); };
(async () => {
  const timer = setTimeout(() => sync === 'wait' && setSync('slow'), 10000);
  try {
    const [db, user] = await Promise.all([window.claude?.use('db'), window.claude?.use('user')]), id = await user?.id();
    if (!db || !id) { clearTimeout(timer); return setSync('local'); }
    const r = db.doc('data/users/' + id + '/state');
    r.onSnapshot(snap => {
      if (snap.metadata.fromCache) return;
      clearTimeout(timer); const first = !ref; ref = r;
      const remote = snap.exists ? P.merge(snap.data(), null) : P.empty(), before = P.key(S);
      S = P.merge(S, remote); LSset(S); setSync('ok');
      if (P.key(S) !== P.key(remote) && (snap.exists || Object.keys(S.days).length) && !snap.metadata.hasPendingWrites) push();
      if (P.key(S) !== before) repaint(); else if (first) setSync('ok');
    }, () => { clearTimeout(timer); ref = null; setSync('slow'); });
  } catch { clearTimeout(timer); setSync('local'); }
})();
let pressing = 0;
addEventListener('pointerdown', () => pressing = Date.now(), {passive: true, capture: true}); addEventListener('touchstart', () => {}, {passive: true});
const repaint = () => Date.now() - pressing < 600 ? setTimeout(repaint, 650) : PAGES[view] && route();
const addDay = (l, r, p) => { const d = ((S.days[P.today()] ??= {})[dev] ??= {l: 0, r: 0, x: 0}); d.l += l; d.r += r; d.x += p; };
const CASE = Object.fromEntries([...CASES, ...LESSONS].map(c => [c.id, c])), PATH = CASES.flatMap(c => [...LESSONS.filter(l => l.for === c.id), c]), LES = Object.fromEntries(LESSONS.map(l => [l.cmd, l])), graded = s => ['pick', 'fill', 'order', 'write'].includes(s?.t), stepOf = k => { const [c, i] = k.split('#'); return CASE[c]?.steps[i]; };
const due = () => Object.keys(S.rev).filter(k => S.rev[k].d && S.rev[k].d <= P.today() && graded(stepOf(k)));
const xp = () => Object.values(S.days).reduce((a, d) => a + P.sum(d).x, 0), nextCase = () => PATH.find(c => !S.les[c.id]);
const cmdDone = c => !!(LES[c] && S.les[LES[c].id]);
const cmdCase = c => CASES.find(k => k.cmds.includes(c)), cmdLabel = c => c === 'DATE' ? say('Ngày', 'Dates') : c === 'SUBQUERY' ? 'Subquery' : c;

/* ---------- drawing ---------- */
const WORDS = /("[^"\n]*"|'[^'\n]*')|\b(\d+)\b|\b(SELECT|FROM|WHERE|AND|OR|IN|ORDER BY|GROUP BY|HAVING|LIMIT|DESC|AS|ON|LEFT JOIN|JOIN|LIKE|IS|NOT|NULL|CASE|WHEN|THEN|ELSE|END|COUNT|SUM|AVG|DISTINCT|COALESCE|WITH|UNION ALL|UNION|OVER|PARTITION BY|RANK|DENSE_RANK|LAG|ROUND|ASC|strftime)\b/g;
const paint = c => { let o = '', i = 0; for (const m of c.matchAll(WORDS)) { o += esc(c.slice(i, m.index)) + `<span class="${m[1] ? 's' : m[2] ? 'n' : 'k'}">${esc(m[0])}</span>`; i = m.index + m[0].length; } return o + esc(c.slice(i)); };
const pre = c => `<pre tabindex="0">${paint(c)}</pre>`, cell = v => v === null ? '<td class="nul">NULL</td>' : `<td>${esc(typeof v === 'number' ? Math.round(v * 100) / 100 : v)}</td>`;
const count = (n, all) => n < all ? say(`${n} dòng đầu trong ${all} dòng`, `First ${n} of ${all} rows`) : all === 1 ? say('1 dòng', '1 row') : say(`Đủ ${all} dòng`, `All ${all} rows`);
const table = (r, max = 40) => !r.cols.length ? `<p><small>${say('Câu lệnh chạy được nhưng không có dòng nào.', 'The query ran and returned no rows.')}</small></p>` : `<div class="res"><div class="tbl" tabindex="0"><table><thead><tr>${r.cols.map(c => `<th>${esc(c)}</th>`).join('')}</tr></thead><tbody>${r.rows.slice(0, max).map(w => `<tr>${w.map(cell).join('')}</tr>`).join('')}</tbody></table></div><small>${r.rows.length > max ? count(max, r.rows.length) : say(`Kết quả có ${r.rows.length} dòng`, `The result has ${many(r.rows.length, '', 'row')}`)}</small></div>`;
const hac = s => `<div class="hacsay">${avatar('#C6D1FF')}<span>${x(s)}</span></div>`;
const meaning = n => `<dl class="mean">${DB_INFO[n].cols.map(([c, , m]) => `<div><dt><code>${c}</code></dt><dd>${x(m)}</dd></div>`).join('')}</dl>`;
const card = (n, o = {}) => `<details class="tb ${o.small ? 'small' : ''}" data-t="${n}" ${o.open === false ? '' : 'open'}><summary><b>${n}</b><small>${say('Một dòng là ', 'One row is ')}${x(DB_INFO[n].one)}.</small></summary><div class="tbl" tabindex="0"><table><thead><tr>${DB_INFO[n].cols.map(([c, k]) => `<th>${c}<small>${t(k === 'text' ? 'txt' : 'num')}</small></th>`).join('')}</tr></thead><tbody data-n="${o.rows || 3}"></tbody></table></div><div class="tbf"><small class="cnt"></small><button class="plain all">${t('allRows')}</button></div>${o.mean ? meaning(n) : `<details class="mn"><summary>${t('meaning')}</summary>${meaning(n)}</details>`}</details>`;
function fillCards(root = app) {
  for (const d of $$('details.tb', root)) {
    const b = $('tbody', d), draw = async () => {
      let r; try { r = await SQL.run('SELECT * FROM ' + d.dataset.t); } catch { $('.cnt', d).textContent = t('noEngine'); return; }
      const n = Math.min(+b.dataset.n, r.rows.length); b.innerHTML = r.rows.slice(0, n).map(w => `<tr>${w.map(cell).join('')}</tr>`).join('');
      $('.cnt', d).textContent = count(n, r.rows.length); if (n === r.rows.length) $('.all', d)?.remove();
    };
    $('.cnt', d).textContent = t('loading'); draw(); $('.all', d).onclick = () => { b.dataset.n = 999; draw(); };
  }
}
const dbMap = () => { const box = (X, Y, n) => { const l = DB_INFO[n].cols.map(c => c[0]); return `<g><rect x="${X}" y="${Y}" width="140" height="${33 + l.length * 19}" rx="9" fill="var(--card)" stroke="var(--link)" stroke-width="2"/><text x="${X + 11}" y="${Y + 20}" font-weight="700" font-size="15" fill="var(--ink)">${n}</text>${l.map((c, i) => `<text x="${X + 11}" y="${Y + 40 + i * 19}" font-size="13" font-family="JetBrains Mono,monospace" fill="${/_id/.test(c) ? 'var(--link)' : 'var(--soft)'}" ${/_id/.test(c) ? 'font-weight="600"' : ''}>${c}</text>`).join('')}</g>`; };
  return `<div class="map"><svg viewBox="0 0 354 316" role="img" aria-label="${say('orders.customer_id trỏ tới customers.id, orders.product_id trỏ tới products.id', 'orders.customer_id points to customers.id, orders.product_id points to products.id')}"><g fill="none" stroke="var(--link)" stroke-width="2.5"><path d="M206 61H176V42H146M206 80H176V204H146"/></g>${box(6, 6, 'customers')}${box(6, 168, 'products')}${box(206, 6, 'orders')}${box(206, 204, 'expenses')}</svg></div>`; };
function openData() {
  const s = $('#sheet'); s.innerHTML = `<div class="row" style="align-items:center"><h2>${t('db')}</h2><button id="x">${t('close')}</button></div>${dbMap()}<p><small>${say('Đường nối cho biết cột nào trỏ tới bảng nào. Tiền tính bằng nghìn đồng. Đây là dữ liệu tập luyện.', 'Lines show which column points to which table. Money is in thousand dong. This is practice data.')}</small></p>` + Object.keys(DB_INFO).map(n => card(n, {mean: 1})).join('');
  $('#x').onclick = () => s.close(); s.onclick = e => e.target === s && s.close(); s.showModal(); s.scrollTop = 0; fillCards(s);
}
const shuffle = a => { a = [...a]; for (let i = a.length; i > 1;) { const j = Math.random() * i-- | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
const niceDate = d => new Date(d + 'T00:00:00Z').toLocaleDateString(L ? 'en-GB' : 'vi-VN', {day: 'numeric', month: L ? 'short' : 'numeric', timeZone: 'UTC'});

/* ---------- pages ---------- */
let view = 'today';
function chrome() {
  document.documentElement.lang = L ? 'en' : 'vi'; $('#lang').textContent = L ? 'Tiếng Việt' : 'English';
  $('#lang').setAttribute('aria-label', L ? 'Chuyển sang tiếng Việt' : 'Switch to English');
  const n = due().length; $('#tabs').innerHTML = ['today', 'practice', 'book', 'progress'].map(k => `<a href="#${k}" class="${view === k ? 'on' : ''}" ${view === k ? 'aria-current="page"' : ''}>${t(k)}${k === 'practice' && n ? `<i>${n}</i>` : ''}</a>`).join('');
}
$('#lang').onclick = () => { mem.set('lang', L = 1 - L); route(); };
const coreMap = () => `<div class="core">${CORE.map((c, i) => { const k = cmdCase(c); return k ? `<a href="#cmd-${i}" class="${cmdDone(c) ? 'done' : ''}">${cmdLabel(c)}</a>` : `<span>${cmdLabel(c)}</span>`; }).join('')}</div><div class="key"><span>${say('Xanh đậm: đã học', 'Solid blue: learned')}</span><span>${say('Viền xanh: có bài', 'Blue outline: ready')}</span>${CORE.every(cmdCase) ? '' : `<span>${say('Nét đứt: sắp có', 'Dashed: coming')}</span>`}</div>`;
function today() {
  const st = P.streak(S.days, P.today()), run = mem.get('run'), going = run && CASE[run.id] && run.i > 0 ? CASE[run.id] : null, c = going || nextCase(), n = due().length, got = CORE.filter(cmdDone).length;
  app.innerHTML = `<section class="hero"><h1>${c ? x(c.title) : say('Bạn đã học hết các chặng.', 'You have finished every stage.')}</h1><p>${c ? c.for ? say('Bài giảng: công thức, quy tắc, ví dụ, rồi luyện.', 'Lesson: formula, rules, example, then practice.') : say('Vụ việc, đi qua 5 nhịp.', 'A case, in 5 beats.') : say('Chặng mới sẽ có sau. Giờ là lúc ôn.', 'New stages will come. Time to review.')}</p><a class="btn" href="#${c ? c.id : 'practice'}">${c ? going ? t('resume') : c.for ? say('Vào học', 'Start lesson') : t('start') : t('practice')}</a><div class="hac">${crane('welcome', {shadow: 0})}</div></section>
  ${window.CG ? '<section class="sec" id="signin"></section>' : ''}<section class="sec"><div class="row"><h2>${st.cur ? say(`${st.cur} ngày liền`, many(st.cur, '', 'day') + ' in a row') : say('Bắt đầu chuỗi mới', 'Start a new streak')}</h2><b>${xp()} XP</b></div><p>${st.today ? say('Hôm nay bạn đã học. Làm thêm bao nhiêu cũng được.', 'Done for today. Do as much more as you like.') : say('Làm 5 câu là giữ được chuỗi hôm nay.', 'Five exercises keep today’s streak.')}${!st.cur && st.total ? ' ' + say(`Kỷ lục ${st.best} ngày của bạn vẫn còn đây.`, `Your ${st.best}-day record is still here.`) : ''}</p>${n ? `<a class="btn" href="#drill">${say(`Ôn ${n} câu đến hạn`, 'Review ' + many(n, '', 'exercise'))}</a>` : ''}</section>
  <section class="sec"><h2>${say('Lộ trình', 'Your path')}</h2><p>${say('Mỗi chặng học từng lệnh trước, rồi dùng chúng để giải một vụ việc. Lệnh nào đã vững thì có thể bỏ qua bài giảng.', 'Each stage teaches the commands first, then uses them in a case. Skip a lesson if you already know the command.')}</p>${CASES.map((k, i) => `<article class="unit"><h3>${say('Chặng', 'Stage')} ${i + 1}</h3>${PATH.filter(l => l === k || l.for === k.id).map(l => `<a class="${S.les[l.id] ? 'done' : ''} ${l === c ? 'now' : ''}" href="#${l.id}"><i>${S.les[l.id] ? '<svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2 7.5l3.5 3.5L12 3.5" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' : ''}</i><span><b>${x(l.title)}</b><small>${l === k ? say('Vụ việc', 'Case') : say('Bài giảng', 'Lesson')}${S.les[l.id] ? say(', đã xong', ', done') : ''}</small></span></a>`).join('')}</article>`).join('')}</section>
  <section class="sec"><div class="row"><h2>${say('20 lệnh lõi SQL', '20 core SQL commands')}</h2><b>${got} / 20</b></div>${coreMap()}<button id="db">${t('db')}</button></section>`;
  window.CG?.paint(L); $('#db').onclick = openData;
}
function practice() {
  const n = due().length, soon = Object.values(S.rev).filter(r => r.d && r.d > P.today()).sort((a, b) => a.d < b.d ? -1 : 1)[0];
  app.innerHTML = `<section class="sec"><h1>${t('practice')}</h1><p>${say('Câu làm sai sẽ quay lại sau 1, 3, 7 và 14 ngày. Đúng cả bốn lần là thuộc.', 'Exercises you miss come back after 1, 3, 7 and 14 days. Four times right means learned.')}</p>${n ? `<a class="btn go" href="#drill">${say(`Ôn ${n} câu đến hạn`, 'Review ' + many(n, '', 'exercise'))}</a>` : `<div class="card"><p>${soon ? say(`Hôm nay không có câu nào đến hạn. Câu tiếp theo quay lại ngày ${niceDate(soon.d)}.`, `Nothing is due today. The next one comes back on ${niceDate(soon.d)}.`) : say('Chưa có câu nào cần ôn.', 'Nothing to review yet.')}</p></div>`}</section>
  <section class="sec"><h2>${say('Tra và luyện từng lệnh', 'Look up and drill a command')}</h2>${coreMap()}<button id="db">${t('db')}</button></section>`;
  $('#db').onclick = openData;
}
const formula = s => `<p>${x(s.use)}</p>${s.code ? pre(x(s.code)) : ''}<dl class="parts">${s.parts.map(p => `<div><dt>${s.code ? `<code>${esc(x(p[0]))}</code>` : `<b>${x(p[0])}</b>`}</dt><dd>${esc(x(p[1]))}</dd></div>`).join('')}</dl>`;
const rules = s => s.rules.map((r, i) => `<section class="card rule"><h3>${i + 1}. ${esc(x(r.r))}</h3>${r.bad ? `<b class="y">${t('good')}</b>` : ''}${pre(r.good)}${(r.other || []).map(o => `<b>${o[0]}</b>${pre(o[1])}`).join('')}${r.bad ? `<b class="n">${t('bad')}</b>${pre(r.bad)}<p>${esc(x(r.why))}</p>` : ''}</section>`).join('');
function command(i) {
  const c = CORE[i], k = cmdCase(c), l = LES[c], keys = [l, k].flatMap(u => u.steps.map((s, j) => graded(s) && s.cmd === c ? u.id + '#' + j : 0)).filter(Boolean);
  frame(-1, '', `<h1>${x(l.title)}</h1>${formula(l.steps[0])}<h2>${say('Quy tắc', 'Rules')}</h2>${rules(l.steps[1])}`, `<div class="btns"><a class="btn" href="#${l.id}">${say('Học cả bài', 'Full lesson')}</a><button class="go" id="ok">${say(`Luyện ${keys.length} câu`, 'Drill ' + many(keys.length, '', 'exercise'))}</button></div>`, 'practice');
  $('#ok').onclick = () => { R = {id: 'cmd-' + i, list: keys, i: 0, res: [], drill: 1, back: 'practice'}; step(); };
}
function book() {
  const a = CASES.filter(c => S.note[c.id]).sort((p, q) => S.note[q.id].u - S.note[p.id].u);
  app.innerHTML = `<section class="sec"><h1>${t('book')}</h1><p>${say('Câu lệnh và đề xuất bạn đã viết, để mở ra khi đi làm.', 'Your queries and recommendations, ready to reopen at work.')}</p>${a.length ? '' : `<div class="card"><p>${say('Sổ còn trống. Giải xong một vụ việc, đề xuất của bạn sẽ nằm ở đây.', 'Empty for now. Solve a case and your recommendation lands here.')}</p></div>`}${a.map(c => { const n = S.note[c.id]; return `<article class="card"><h2>${x(c.title)}</h2>${saidHTML(n)}${n.code ? pre(n.code) : ''}<div><button data-copy="${c.id}">${say('Chép', 'Copy')}</button> <small></small></div></article>`; }).join('')}</section>`;
  $$('[data-copy]').forEach(b => b.onclick = async () => { const n = S.note[b.dataset.copy], txt = [x(CASE[b.dataset.copy].title), LB().map((l, i) => l + ' ' + [n.see, n.act, n.doubt][i]).join('\n'), n.code].filter(Boolean).join('\n\n'); try { await navigator.clipboard.writeText(txt); b.nextElementSibling.textContent = say('Đã chép.', 'Copied.'); } catch { b.nextElementSibling.textContent = say('Trình duyệt không cho chép. Chọn chữ rồi chép tay.', 'The browser blocked copying. Select the text and copy it.'); } });
}
const LB = () => L ? ['What we see:', 'What to do:', 'What is not certain:'] : ['Thấy gì:', 'Nên làm gì:', 'Chưa chắc gì:'];
const saidHTML = n => ['see', 'act', 'doubt'].map((k, i) => n[k] ? `<p><b>${LB()[i]}</b> ${esc(n[k])}</p>` : '').join('');
let month = null;
function progress() {
  const d0 = P.today(), st = P.streak(S.days, d0); month ??= d0.slice(0, 7);
  const [y, m] = month.split('-').map(Number), n = new Date(Date.UTC(y, m, 0)).getUTCDate(), off = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7, mv = k => new Date(Date.UTC(y, m - 1 + k, 1)).toISOString().slice(0, 7);
  app.innerHTML = `<section class="sec"><h1>${t('progress')}</h1><dl class="facts">${[[Object.keys(S.note).length, 'đề xuất đã viết', 'recommendations written'], [st.cur, 'ngày liền', 'current streak, in days'], [st.best, 'ngày, chuỗi dài nhất', 'longest streak, in days'], [st.total, 'ngày học tất cả', 'total study days']].map(f => `<div><span class="big">${f[0]}</span><small>${f[L + 1]}</small></div>`).join('')}</dl></section>
  <section class="sec"><div class="row" style="align-items:center"><button id="pm" aria-label="${say('Tháng trước', 'Previous month')}">‹</button><h2>${say(`Tháng ${m}/${y}`, new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-GB', {month: 'long', year: 'numeric', timeZone: 'UTC'}))}</h2><button id="nm" aria-label="${say('Tháng sau', 'Next month')}" ${month >= d0.slice(0, 7) ? 'disabled' : ''}>›</button></div>
  <div class="cal">${(L ? 'Mo Tu We Th Fr Sa Su' : 'T2 T3 T4 T5 T6 T7 CN').split(' ').map(d => `<em>${d}</em>`).join('')}${'<span></span>'.repeat(off)}${[...Array(n)].map((_, i) => { const d = month + '-' + String(i + 1).padStart(2, '0'); return `<span class="${P.studied(S.days[d]) ? 'd' : st.frozen.has(d) ? 'f' : ''} ${d === d0 ? 't' : ''}">${i + 1}</span>`; }).join('')}</div>
  <div class="key"><span>${say('Xanh đậm: có học', 'Solid blue: studied')}</span><span>${say('Xanh nhạt: ngày nghỉ được giữ chuỗi', 'Light blue: day off, streak kept')}</span><span>${say('Viền vàng: hôm nay', 'Gold ring: today')}</span></div>
  <p>${say(`Mỗi tuần bạn được nghỉ một ngày mà không mất chuỗi. Tuần này ${st.left ? 'vẫn còn' : 'đã dùng'}. Ngày tính theo giờ Việt Nam.`, `You get one day off a week without losing the streak. This week it is ${st.left ? 'still free' : 'used'}. Days follow Vietnam time.`)}</p></section><section class="sec"><small id="sync">${x(SY[sync])}</small>${window.CG ? '<div id="account"></div><div id="remind"></div>' : ''}<details class="rc"><summary>${say('Chuyển tiến độ sang nơi khác', 'Move progress to another place')}</summary><div><p>${say('Ở app cũ, bấm Chép tiến độ. Ở app mới, dán vào ô dưới rồi bấm Thêm vào. Tiến độ hai bên được gộp lại, không mất gì.', 'In the old app, tap Copy progress. In the new one, paste it below and tap Add. Both are merged and nothing is lost.')}</p><button id="cp">${say('Chép tiến độ', 'Copy progress')}</button><textarea id="pst" rows="3" aria-label="${say('Dán tiến độ vào đây', 'Paste progress here')}" placeholder="${say('Dán tiến độ vào đây', 'Paste progress here')}"></textarea><button id="addp">${say('Thêm vào', 'Add')}</button><p id="mv" role="status"></p></div></details></section>`;
  const told = m => $('#mv').textContent = m;
  $('#cp').onclick = async () => { const v = JSON.stringify(S); try { await navigator.clipboard.writeText(v); told(say('Đã chép. Mở app mới rồi dán vào.', 'Copied. Open the new app and paste it.')); } catch { $('#pst').value = v; $('#pst').select(); told(say('Trình duyệt không cho chép. Chọn hết chữ trong ô trên rồi chép tay.', 'The browser blocked copying. Select all the text above and copy it.')); } };
  $('#addp').onclick = () => { let v; try { v = JSON.parse($('#pst').value); } catch {} if (!v?.days || !v.les) return told(say('Đoạn này không phải tiến độ của Core20. Chép lại từ app cũ nhé.', 'This is not Core20 progress. Copy it again from the old app.')); S = P.merge(S, v); save(); progress(); $('.rc').open = true; $('#mv').textContent = say('Đã thêm tiến độ.', 'Progress added.'); };
  window.CG?.paint(L);
  $('#pm').onclick = () => { month = mv(-1); progress(); }; $('#nm').onclick = () => { month = mv(1); progress(); };
}

/* ---------- player ---------- */
let R = null; // {id, list: step keys, i, res, drill, back}
function frame(beat, name, body, foot, back) {
  document.body.classList.add('play');
  const c = R && CASE[R.id], at = R?.i ?? 0, now = R ? R.peek ?? R.i : 0;
  const bar = c ? `<div class="beats" style="grid-template-columns:repeat(${BE(c).length},minmax(0,1fr))">${BE(c).map((b, k) => { const own = c.steps.map((s, i) => s.b === k ? i : -1).filter(i => i >= 0), part = own.filter(i => i < at).length / own.length; return `<div class="${k === beat ? 'on' : ''}"><i><u style="width:${part * 100}%"></u></i>${b}</div>`; }).join('')}</div>` : '';
  app.innerHTML = `<div class="ptop"><div><button id="quit" aria-label="${t('close')}"><svg width="20" height="20" viewBox="0 0 20 20" aria-hidden="true"><path d="M3 3l14 14M17 3L3 17" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button>${R && now > 0 && !R.done ? `<button id="pv">${t('prev')}</button>` : ''}<span><button id="lg">${L ? 'Tiếng Việt' : 'English'}</button> <button id="db">${t('db')}</button></span></div>${bar}</div><div class="step">${body}</div><div class="foot"><div>${foot}</div></div>`;
  $('#quit').onclick = () => location.hash = back || R?.back || 'today'; $('#db').onclick = openData; $('#lg').onclick = () => { mem.set('lang', L = 1 - L); document.documentElement.lang = L ? 'en' : 'vi'; R ? step() : route(); }; if ($('#pv')) $('#pv').onclick = () => { R.peek = now - 1; step(); }; scrollTo(0, 0);
  const bar2 = $('.foot'), room = $('.step'); new ResizeObserver(() => room.style.paddingBottom = bar2.offsetHeight + 28 + 'px').observe(bar2);
  bar2.addEventListener('mousedown', e => e.target.closest('button') && e.preventDefault());
}
function open(id) {
  if (id === 'drill') { if (!(R?.id === 'drill' && !R.done)) { const k = due(); if (!k.length) { location.hash = 'practice'; return; } R = {id, list: k, i: 0, res: [], drill: 1, due: 1, back: 'practice'}; } return step(); }
  const run = mem.get('run'); R = {id, list: CASE[id].steps.map((_, i) => id + '#' + i), i: 0, res: [], back: 'today'};
  if (run?.id === id && run.i < R.list.length) { R.i = run.i; R.res = run.res; }
  step();
}
const forward = () => { if (R.peek != null) { if (++R.peek >= R.i) R.peek = null; return step(); } R.i++; if (!R.drill) mem.set('run', {id: R.id, i: R.i, res: R.res}); step(); };
const example = code => SQL.run(code).then(r => { const o = $('#out'); if (o) o.innerHTML = table(r, 6); }).catch(() => { const o = $('#out'); if (o) o.innerHTML = `<p class="err">${t('noEngine')}</p>`; });
const chartHTML = s => { const r = PRE[s.sql], max = Math.max(...r.rows.flatMap(w => w.slice(1)));
  return `<div class="card"><h3>${x(s.h)}</h3>${s.names.length > 1 ? `<div class="leg">${s.names.map((n, i) => `<span><i style="background:${i ? 'var(--mute)' : 'var(--link)'}"></i>${x(n)}</span>`).join('')}</div>` : ''}<div class="bars">${r.rows.map((w, i) => `<div class="bg">${w.slice(1).map((v, j) => `${j ? '<span></span>' : `<span>${esc(w[0])}</span>`}<div><i style="width:calc((100% - 74px) * ${v / max});background:${j ? 'var(--mute)' : 'var(--link)'}"></i><b class="${s.hot[0] === i && s.hot[1] === j ? 'hot' : ''}">${fmt(v)}</b></div>`).join('')}</div>`).join('')}</div></div>`; };
const quote = s => `<div class="quote"><b>${x(s.who)}</b>“${x(s.say)}”</div>`;
const see = key => { // everything a question needs, on the same screen
  const [c, i] = key.split('#'), st = CASE[c].steps;
  return (SEE[c]?.[i] || []).map(v => v === 'ask' ? quote(st[0]) : typeof v === 'number' ? st[v].t === 'chart' ? chartHTML(st[v]) + `<p>${x(st[v].text)}</p>` : `<h3>${t('mine')}</h3>${table(PRE[st[v].sol])}` : v[0] === '+' ? card(v.slice(1), {mean: 1, small: 1}) : table(PRE[v])).join('');
};
const recall = (s, key) => { const c = CASE[key.split('#')[0]], l = !s.cmd ? [] : s.t === 'write' && !c.for ? c.cmds : [s.cmd]; return l.map(k => `<details class="rc"><summary>${t('recall')} ${cmdLabel(k)}</summary><div>${formula(LES[k].steps[0])}</div></details>`).join(''); };
function walk(s, go) { // one stage at a time, the table changing after each word of SQL
  let n = 1; const show = (v, i) => `<section class="card stage"><h3>${say('Bước', 'Step')} ${i + 1}</h3><p>${esc(x(v[0]))}</p>${pre(v[2])}${table(PRE[v[1]], PRE[v[1]].rows.length <= 6 ? 6 : 4)}</section>`;
  frame(s.b, '', `<h1>${esc(x(s.ask))}</h1><p>${say('SQL làm từng bước. Sau mỗi bước, xem bảng thay đổi thế nào.', 'SQL works step by step. Watch how the table changes after each one.')}</p><div id="st">${show(s.stages[0], 0)}</div>`, `<button class="go" id="ok">${t('more')}</button>`);
  const all = R.peek != null; const next = () => { $('#st').insertAdjacentHTML('beforeend', show(s.stages[n], n)); n++; if (n >= s.stages.length) { $('#ok').textContent = t('next'); $('#ok').onclick = forward; } };
  if (all) while (n < s.stages.length) next(); else $('#ok').onclick = () => { next(); $('#st').lastElementChild.scrollIntoView({block: 'start', behavior: 'instant'}); };
}
function step() {
  if (R.i >= R.list.length) return finish();
  const at = R.peek ?? R.i, key = R.list[at], s = stepOf(key), go = `<button class="go" id="ok">${t('next')}</button>`, ok = () => $('#ok').onclick = forward;
  SQL.load().catch(() => {});
  if (graded(s)) return exercise(s, key, R.peek != null || R.ans === R.i);
  if (s.t === 'formula') { frame(s.b, '', `<h1>${x(CASE[key.split('#')[0]].title)}</h1>${formula(s)}${(s.tb || []).map(n => card(n, {rows: 4})).join('')}`, go); fillCards(); ok(); }
  if (s.t === 'rules') { frame(s.b, '', `<h1>${say('Quy tắc cần nhớ', 'Rules to remember')}</h1>${rules(s)}`, go); ok(); }
  if (s.t === 'walk') walk(s);
  if (s.t === 'ask') { frame(s.b, '', `<h1>${x(CASE[R.id].title)}</h1>${quote(s)}${hac(s.hac)}`, go); ok(); }
  if (s.t === 'look') { frame(s.b, '', `<h1>${say('Đọc bảng trước khi viết', 'Read the table first')}</h1><p>${x(s.text)}</p>${s.tb.map(n => card(n, {mean: 1})).join('')}${hac(['Luôn tự hỏi “một dòng là gì?”. Trả lời sai câu này thì cộng gì cũng sai.', 'Always ask “what is one row?”. Get that wrong and every total is wrong.'])}`, go); fillCards(); ok(); }
  if (s.t === 'learn') { frame(s.b, '', `<small>${say('Nhắc lại', 'Quick recap')}</small><h1>${x(s.h)}</h1><p>${x(s.text)}</p>${pre(s.code)}<h3>${t('result')}</h3><div id="out"></div>${hac(s.hac)}`, go); example(s.code); ok(); }
  if (s.t === 'checks') checks(s, go, ok);
  if (s.t === 'chart') chart(s, go, ok);
  if (s.t === 'say') sayStep(s);
}
function checks(s, go, ok) { // each check: a question, the learner's number, the same number found another way, what it means
  const isQ = q => /^SELECT/.test(q), val = v => v[2] ?? PRE[v[1]].rows[0][0];
  const side = v => `<div class="chk"><span>${x(v[0])}</span></div>${isQ(v[1]) ? pre(v[1]) : ''}<p class="eq">${!isQ(v[1]) && v[1] ? v[1].replace(/\d+/g, n => fmt(+n)) + ' ' : ''}= <b>${fmt(val(v))}</b></p>`;
  frame(s.b, '', `<h1>${say('Con số này tin được chưa?', 'Can we trust this number?')}</h1><p>${x(s.text)}</p>${see(R.list[R.peek ?? R.i])}${s.items.map((c, i) => `<section class="card ck"><h2>${s.items.length > 1 ? i + 1 + '. ' : ''}${x(c.q)}</h2>${c.tbl ? `<p>${x(c.how)}</p>${pre(c.tbl)}${table(PRE[c.tbl], 12)}` : side(c.a) + side(c.b)}<p class="ok">${x(c.ok)}</p></section>`).join('')}${hac(s.end)}`, go); ok();
}
function chart(s, go, ok) {
  frame(s.b, '', `<h1>${say('Điều đáng nói là gì?', 'What is worth saying?')}</h1>${chartHTML(s)}<p>${x(s.text)}</p>${see(R.list[R.peek ?? R.i])}`, go); ok();
}
function sayStep(s) {
  const id = R.id, old = mem.get('say-' + id) || S.note[id] || {}, F = ['see', 'act', 'doubt'];
  frame(s.b, '', `<h1>${say('Viết đề xuất cho ', 'Write your recommendation to ')}${x(s.to)}</h1><p>${say('Ba câu ngắn, bằng lời của bạn. Câu đầu có con số, câu hai có việc cần làm.', 'Three short sentences, in your own words. The first has a number, the second an action.')}</p>${see(R.list[R.i])}${F.map((k, i) => `<label>${LB()[i]}<textarea id="f-${k}" rows="2">${esc(old[k] || '')}</textarea></label>`).join('')}<div><button class="plain" id="smp">${say('Xem câu mẫu', 'Show a sample')}</button></div>`, `<div class="fb" id="fb" aria-live="polite"></div><button class="go" id="ok">${say('Lưu vào sổ nghề', 'Save to notebook')}</button>`);
  const val = () => Object.fromEntries(F.map(k => [k, $('#f-' + k).value.trim()])), upd = () => { const v = val(); mem.set('say-' + id, v); if (v.see && v.act) $('#fb').textContent = ''; return v.see && v.act; };
  $$('textarea').forEach(a => a.oninput = upd); upd();
  $('#smp').onclick = () => $('#smp').parentNode.outerHTML = `<div class="card"><h3>${say('Câu mẫu', 'Sample')}</h3>${saidHTML(Object.fromEntries(F.map(k => [k, x(s[k])])))}<p><small>${say('So với câu của bạn: có con số chưa, có việc cần làm chưa, có nói điều chưa chắc chưa?', 'Compare with yours: is there a number, an action, and what is not certain?')}</small></p></div>`;
  $('#ok').onclick = () => { if (!upd()) { $('#fb').textContent = say('Viết ít nhất hai câu đầu rồi hãy lưu.', 'Write at least the first two sentences before saving.'); return $(val().see ? '#f-act' : '#f-see').focus(); } S.note[id] = {...val(), code: mem.get('code-' + id) || S.note[id]?.code || '', u: Date.now()}; save(); mem.set('say-' + id, null); forward(); };
}

/* ---------- exercises ---------- */
const same = (a, b) => P.key(a) === P.key(b);
async function judge(s, code) {
  const want = await SQL.run(s.sol); let got;
  try { got = await SQL.run((s.given || '') + code); } catch (e) { if (e.message === 'load') throw e; return {msg: say('SQL báo lỗi: ', 'SQL stopped with: ') + esc(e.message) + '.'}; }
  const html = table(got), num = r => r.rows.map(w => w.map(v => typeof v === 'number' ? Math.round(v * 100) / 100 : v)), a = num(got), b = num(want), srt = z => [...z].map(P.key).sort();
  if (!got.cols.length) return {msg: say(`Câu lệnh không trả về dòng nào. Kết quả đúng có ${b.length} dòng. Kiểm tra chữ trong dấu nháy.`, `Your query returned no rows. The answer has ${b.length}. Check the text inside quotes.`)};
  if (got.cols.length !== want.cols.length) return {html, msg: say(`Kết quả của bạn có ${got.cols.length} cột, đề cần ${want.cols.length} cột.`, `Your result has ${many(got.cols.length, '', 'column')}. This needs ${want.cols.length}.`)};
  if (a.length !== b.length) return {html, msg: say(`Kết quả của bạn có ${a.length} dòng, đề cần ${b.length} dòng.`, `Your result has ${many(a.length, '', 'row')}. This needs ${b.length}.`)};
  if (!same(srt(a), srt(b))) return {html, msg: same(srt(a.map(r => srt(r))), srt(b.map(r => srt(r)))) ? say('Đúng dữ liệu rồi, chỉ cần đổi thứ tự các cột theo đề.', 'The data is right. Put the columns in the order of the task.') : say('Đủ số cột và số dòng, nhưng có giá trị chưa đúng.', 'The size is right, but some values are different.')};
  if (s.ordered && !same(a, b)) return {html, msg: say('Đúng các dòng rồi, nhưng chưa đúng thứ tự.', 'The rows are right, but they need another order.')};
  return {ok: 1, html};
}
const tempOf = (s, n) => PRE[s.given + 'SELECT *\nFROM ' + n + ';'];
const temps = s => `<h3>${say('Bảng tạm đã có sẵn', 'Temporary tables, ready to use')}</h3>${s.temp.map(n => `<div class="tmp"><code>${n}</code>${table(tempOf(s, n), 4)}</div>`).join('')}<details class="rc"><summary>${say('Xem phần WITH đã viết sẵn', 'See the WITH part')}</summary><div>${pre(s.given.trim())}</div></details>`;
async function shape(s, el) { // the size of the table first, then the size of a right answer
  try {
    const r = await SQL.run(s.sol), size = {}; for (const n of s.tb) size[n] = (await SQL.run('SELECT COUNT(*) FROM ' + n)).rows[0][0]; if (!el.isConnected) return;
    const n0 = s.tb[0], all = DB_INFO[n0].cols.length, nc = r.cols.length, nr = r.rows.length, plain = s.tb.length === 1 && !/GROUP BY|JOIN|CASE|COUNT\(|SUM\(|OVER|UNION|DISTINCT|WITH/.test(s.sol);
    const facts = s.temp ? s.temp.map(n => { const q = tempOf(s, n); return say(`<code>${n}</code> có ${q.cols.length} cột, ${q.rows.length} dòng`, `<code>${n}</code> has ${many(q.cols.length, '', 'column')} and ${many(q.rows.length, '', 'row')}`); }).join('; ') : s.tb.map(n => say(`<code>${n}</code> có ${DB_INFO[n].cols.length} cột, ${size[n]} dòng`, `<code>${n}</code> has ${DB_INFO[n].cols.length} columns and ${size[n]} rows`)).join('; ');
    el.innerHTML = `<p><b>${say('Bảng cần dùng:', 'Use:')}</b> ${facts}.</p><p><b>${say('Kết quả cần có:', 'Your result should have:')}</b> ${plain ? say(`${nc} trong ${all} cột, ${nr} trong ${size[n0]} dòng`, `${nc} of the ${all} columns, ${nr} of the ${size[n0]} rows`) : say(`${nc} cột, ${nr} dòng`, `${many(nc, '', 'column')}, ${many(nr, '', 'row')}`)}.</p>`;
  } catch { el.remove(); }
}
const KEYS = ['SELECT ', 'FROM ', 'WHERE ', ',', "'", '*', '=', '>', '<', '(', ')', 'ORDER BY ', 'DESC', 'GROUP BY ', 'COUNT(*)', 'SUM(', 'AVG(', 'AS ', 'HAVING ', 'JOIN ', 'ON ', '.', 'CASE ', 'WHEN ', 'THEN ', 'ELSE ', 'END ', ';'];
const full = s => s.t === 'fill' ? s.ans.reduce((c, a) => c.replace('___', () => a), s.code) : s.t === 'order' ? s.lines.join('\n') : s.sol;
const MORE = {IN: ['IN (', "', '"], LIKE: ['LIKE ', '%'], DISTINCT: ['DISTINCT '], 'LEFT JOIN': ['LEFT JOIN ', 'IS NULL'], COALESCE: ['COALESCE('], DATE: ["strftime('%Y-%m', "], SUBQUERY: ['(SELECT '], WITH: ['WITH ', ' AS (', '-'], 'UNION ALL': ['UNION ALL'], 'SUM OVER': ['OVER (', '+'], RANK: ['RANK() OVER (', 'PARTITION BY '], LAG: ['LAG(', 'OVER (', '-']};
function exercise(s, key, seen) {
  let tries = 0, val = null, over = false, g = 0; const here = R.i, draft = 'draft-' + key;
  const body = {
    pick: () => `<div class="opts ${typeof s.opts[0] === 'string' ? 'mono' : ''}">${shuffle(s.opts.map((_, i) => i)).map(i => `<button data-i="${i}">${esc(x(s.opts[i]))}</button>`).join('')}</div>`,
    fill: () => `<pre class="fill">${s.code.split('___').map(paint).reduce((a, p) => a + `<button class="gap" aria-label="${say('Ô trống', 'Blank')} ${++g}"></button>` + p)}</pre><div class="bank">${shuffle([...s.ans, ...s.extra]).map(w => `<button data-w="${esc(w)}">${esc(w)}</button>`).join('')}</div>`,
    order: () => { let o; do o = shuffle(s.lines.map((_, i) => i)); while (o.every((v, i) => v === i)); return `<div class="lines slot" id="slot"></div><div class="lines" id="pool">${o.map(i => `<button data-i="${i}">${esc(s.lines[i])}</button>`).join('')}</div>`; },
    write: () => `${s.temp ? temps(s) : ''}<div class="keys">${[...new Set([...(s.start ? [] : ['SELECT ', 'FROM ']), ...(CASE[key.split('#')[0]].cmds || [s.cmd]).flatMap(c => MORE[c] || []), ...KEYS])].map(k => `<button data-k="${esc(k)}">${esc(k.trim())}</button>`).join('')}</div><div class="cols" aria-label="${t('cols')}">${(s.temp || s.tb).map(n => `<div class="keys"><button class="tn" data-k="${n} ">${n}</button>${(s.temp ? tempOf(s, n).cols : DB_INFO[n].cols.map(c => c[0])).map(c => `<button data-k="${c}">${c}</button>`).join('')}</div>`).join('')}</div><textarea id="code" aria-label="SQL" autocapitalize="off" autocomplete="off" autocorrect="off" spellcheck="false" ${s.start ? `style="min-height:${s.sol.split('\n').length * 25 + 40}px"` : ''} placeholder="${say('Viết câu lệnh ở đây', 'Write your query here')}">${esc(mem.get(draft) || s.start || '')}</textarea><div><button class="plain" id="hint">${t('hint')}</button></div><div id="out" aria-live="polite"></div>`
  }, extra = see(key), data = (extra ? (/^<h3|^<div class="quote/.test(extra) ? '' : `<h3>${t('data')}</h3>`) + extra : '') + (s.tb && !extra && !s.temp ? `<h3>${t('table')}</h3>${s.tb.map(n => card(n)).join('')}` : ''), from = R.drill ? `<small>${x(CASE[key.split('#')[0]].title)}</small>` : '';
  frame(s.b, '', `<section class="task">${from}<h1>${esc(x(s.q))}</h1>${s.t === 'write' ? '<div id="shape"></div>' : ''}${seen ? '' : `<p class="do">${t(s.t === 'pick' && data ? 'read' : s.t)}</p>`}</section>${s.t === 'pick' ? data + (seen ? '' : body.pick()) : (seen ? '' : body[s.t]() + '<div id="res"></div>') + (seen ? pre(full(s)) + `<h3>${t('result')}</h3>` + table(PRE[full(s)], 6) : '') + recall(s, key) + data}`, '<div id="fb" class="fb" aria-live="assertive"></div><div class="btns" id="act"></div>');
  fillCards(); if ($('#shape')) shape(s, $('#shape'));
  if (seen) { $('.foot').className = 'foot good'; $('#fb').innerHTML = `${s.t === 'pick' ? `<p><b>${t('answer')}</b> ${esc(x(s.opts[0]))}</p>` : ''}<p>${esc(x(s.exp))}</p>`; $('#act').innerHTML = `<button class="go" id="nx">${t('next')}</button>`; $('#nx').onclick = forward; return; }
  const foot = $('.foot'), act = $('#act'), fb = $('#fb'), box = $('.step');
  const ready = v => { val = v; };
  const reset = () => { foot.className = 'foot'; fb.innerHTML = ''; act.innerHTML = `<button class="go" id="chk">${t('check')}</button>`; $('#chk').onclick = check; $$('.wrong,.bad', box).forEach(e => e.classList.remove('wrong', 'bad')); };
  const touched = () => { if (!over && fb.innerHTML) reset(); };
  if (s.t === 'pick') $$('.opts button', box).forEach(b => b.onclick = () => { touched(); $$('.sel', box).forEach(e => e.classList.remove('sel')); b.classList.add('sel'); ready(+b.dataset.i); });
  if (s.t === 'fill') {
    const gs = $$('.gap', box), put = () => ready(gs.every(q => q.src) ? gs.map(q => q.src.dataset.w) : null);
    $$('.bank button', box).forEach(b => b.onclick = () => { touched(); const mine = gs.find(q => q.src === b); if (mine) return mine.onclick(); const q = gs.find(q => !q.src) || gs.at(-1); q.src?.classList.remove('used'); q.src = b; b.classList.add('used'); q.textContent = b.dataset.w; q.classList.add('full'); put(); });
    gs.forEach(q => { q.src = null; q.onclick = () => { touched(); if (q.src) { q.src.classList.remove('used'); q.src = null; q.textContent = ''; q.classList.remove('full'); } put(); }; });
  }
  if (s.t === 'order') $$('.lines button', box).forEach(b => b.onclick = () => { touched(); (b.parentNode.id === 'pool' ? $('#slot') : $('#pool')).append(b); const o = $$('#slot button').map(b => +b.dataset.i); ready(o.length === s.lines.length ? o : null); });
  if (s.t === 'write') { const c = $('#code'), on = () => { touched(); mem.set(draft, c.value); ready(c.value.trim() ? c.value : null); }; c.oninput = on; if (c.value.trim()) val = c.value;
    $$('.keys button').forEach(b => { b.onmousedown = e => e.preventDefault(); b.onclick = () => { c.focus(); c.setRangeText(b.dataset.k, c.selectionStart, c.selectionEnd, 'end'); on(); }; });
    $('#hint').onclick = () => $('#hint').parentNode.innerHTML = `<p><b>${t('hintL')}</b> ${esc(x(s.hint))}</p>`; }
  reset();
  const answer = () => s.t === 'pick' ? `<p><b>${t('answer')}</b> ${esc(x(s.opts[0]))}</p>` : pre(full(s));
  const end = (first, shown) => {
    over = true; R.ans = R.i; $('#code')?.blur(); $$('.opts button,.bank button,.gap,.lines button,.keys button,.step textarea').forEach(b => b.disabled = true);
    if (s.t === 'fill' || s.t === 'order') $('#res').innerHTML = `<h3>${t('result')}</h3>${table(PRE[full(s)], 6)}`; R.res.push(first ? 1 : 0);
    if (S.rev[key]?.d && R.due) S.rev[key] = P.nextReview(S.rev[key], first, P.today()); else if (!first) S.rev[key] = P.nextReview(null, false, P.today());
    addDay(0, 1, first ? 10 : shown ? 2 : 5); if (s.t === 'write' && !R.drill) mem.set('code-' + R.id, shown ? s.sol : (s.given || '') + val.trim()); mem.set(draft, null); save();
    foot.className = 'foot ' + (shown ? '' : 'good'); fb.innerHTML = `${shown ? answer() : `<p><b>${t('right')}</b></p>`}<p>${esc(x(s.exp))}</p>${first ? '' : `<p><small>${say('Câu này sẽ quay lại vào ngày mai.', 'This one comes back tomorrow.')}</small></p>`}`;
    act.innerHTML = `<button class="go" id="nx">${t('next')}</button>`; $('#nx').onclick = forward; $('#nx').focus({preventScroll: true});
    if (!R.drill) mem.set('run', {id: R.id, i: R.i + 1, res: R.res});
  };
  const wrong = msg => {
    tries++; foot.className = 'foot no'; fb.innerHTML = `<p><b>${t('not')}</b> ${msg}</p>${s.t !== 'write' || tries > 1 ? `<p><b>${t('hintL')}</b> ${esc(x(s.hint))}</p>` : ''}`;
    act.innerHTML = `<button id="again">${t('again')}</button>${tries > 1 ? `<button id="show">${t('show')}</button>` : ''}`;
    $('#again').onclick = () => { if (s.t === 'pick') { $$('.sel', box).forEach(e => e.classList.remove('sel')); val = null; } reset(); if (s.t === 'write') $('#code').focus(); }; if ($('#show')) $('#show').onclick = () => end(false, true);
  };
  async function check() {
    if (over) return;
    if (val == null) { const left = s.t === 'fill' ? $$('.gap', box).filter(q => !q.src).length : s.t === 'order' ? $$('#pool button').length : 0; fb.innerHTML = `<p><b>${s.t === 'pick' ? say('Chọn một câu trước đã.', 'Tap one answer first.') : s.t === 'fill' ? say(`Còn ${left} ô trống.`, `${many(left, '', 'box').replace('boxs', 'boxes')} still empty.`) : s.t === 'order' ? say(`Còn ${left} dòng chưa xếp.`, `${many(left, '', 'line')} still to place.`) : say('Viết câu lệnh trước đã.', 'Write your query first.')}</b></p>`; return; }
    if (s.t === 'pick') { const b = $(`[data-i="${val}"]`, box); b.classList.remove('sel'); b.classList.add(val ? 'wrong' : 'right'); return val ? wrong(esc(x(s.why[val]))) : end(!tries); }
    if (s.t === 'fill') { const bad = val.findIndex((v, i) => v !== s.ans[i]); if (bad < 0) return end(!tries); $$('.gap', box).forEach((q, i) => val[i] !== s.ans[i] && q.classList.add('bad')); const v = val[bad]; return wrong(esc(s.why?.[v] ? x(s.why[v]) : s.ans.includes(v) ? say(`${v} thuộc về ô khác.`, `${v} belongs in another box.`) : say(`${v} không hợp với ô ${bad + 1}.`, `${v} does not fit box ${bad + 1}.`))); }
    if (s.t === 'order') { const bad = val.findIndex((v, i) => s.lines[v].trim() !== s.lines[i].trim()); return bad < 0 ? end(!tries) : wrong(bad ? say(`${bad} dòng đầu đúng rồi. Xem lại dòng ${bad + 1}.`, `The first ${bad === 1 ? 'line is' : bad + ' lines are'} right. Look at line ${bad + 1}.`) : say('Dòng đầu tiên phải là dòng khác.', 'The first line should be a different one.')); }
    const c = $('#chk'), out = $('#out'); c.disabled = true; c.textContent = t('loading'); let r;
    try { r = await judge(s, val); } catch { r = null; }
    if (!R || R.i !== here || !out.isConnected) return;
    if (!r) { reset(); fb.innerHTML = `<p>${t('noEngine')}</p>`; return; }
    out.innerHTML = r.html || ''; r.ok ? end(!tries) : wrong(r.msg);
  }
}
function finish() {
  const c = CASE[R.id], n = R.res.length, ok = R.res.filter(Boolean).length;
  if (!R.done) { R.done = 1; if (c) { const o = S.les[c.id]; addDay(1, 0, 20); S.les[c.id] = {n: (o?.n || 0) + 1, f: o?.f || P.today(), b: Math.max(o?.b || 0, n ? Math.round(ok / n * 100) : 100)}; mem.set('run', null); save(); } }
  const st = P.streak(S.days, P.today()), nx = c && nextCase(), note = c && S.note[c.id];
  frame(-1, '', `<div class="end"><div class="pic">${crane('celebrate', {shadow: 0})}</div><h1>${c?.for ? say('Xong bài ', 'Lesson done: ') + (c.cmd ? cmdLabel(c.cmd) : say('làm quen', 'the basics')) : c ? say('Câu này đem đi họp được rồi.', 'You can take this to the meeting.') : say('Ôn xong rồi.', 'Review done.')}</h1><p>${say(`Đúng ngay lần đầu ${ok} trong ${n} câu.`, `${ok} of ${n} right first time.`)} ${st.today ? say(`Chuỗi hiện tại: ${st.cur} ngày.`, `Current streak: ${many(st.cur, '', 'day')}.`) : say('Làm đủ 5 câu trong ngày để giữ chuỗi.', 'Do 5 exercises today to keep the streak.')}</p>${note ? `<div class="card"><h3>${say('Đề xuất của bạn', 'Your recommendation')}</h3>${saidHTML(note)}</div>` : ''}${c?.for && c.cmd ? `<div class="card"><h3>${say('Công thức cần nhớ', 'The formula to remember')}</h3>${pre(x(c.steps[0].code))}</div>` : ''}${c && !c.for ? `<div class="card"><h3>${say('Đem đi làm', 'Take it to work')}</h3><p>${say(`Tuần này, tìm một câu hỏi ở chỗ làm mà ${c.cmds[c.cmds.length - 1]} trả lời được. Chưa đi làm thì chọn một tin tuyển dụng và đếm xem bạn đã biết mấy lệnh.`, `This week, find one question at work that ${c.cmds[c.cmds.length - 1]} can answer. Not working yet? Pick a job ad and count the commands you know.`)}</p></div>` : ''}</div>`,
  `<div class="btns"><a class="btn" href="#${R.back}">${t(R.back)}</a>${nx ? `<a class="btn go" href="#${nx.id}">${nx.for ? say('Bài tiếp theo', 'Next lesson') : say('Vào vụ việc', 'Start the case')}</a>` : ''}</div>`);
}
const PAGES = {today, practice, book, progress};
function route() {
  const h = location.hash.slice(1) || 'today', m = h.match(/^cmd-(\d+)$/); if ($('#sheet').open) $('#sheet').close();
  if (CASE[h] || h === 'drill') { view = h; if (R?.done || R?.id !== h) R = null; return R ? step() : open(h); }
  if (m && cmdCase(CORE[m[1]])) { view = h; R = null; return command(+m[1]); }
  const v = PAGES[h] ? h : 'today', moved = view !== v; view = v; R = null; document.body.classList.remove('play'); PAGES[v](); chrome(); if (moved) scrollTo(0, 0);
}
addEventListener('hashchange', route); route();
})();
