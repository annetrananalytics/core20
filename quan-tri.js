// The owner's page. It only reads. The rules in Firestore decide who may open it, not this file.
{
const app = document.getElementById('app'), who = document.getElementById('who'), $ = s => app.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'})[c]);
const PATH = CASES.flatMap(c => [...LESSONS.filter(l => l.for === c.id), c]), BY = Object.fromEntries(PATH.map(c => [c.id, c]));
const T = P.today(), vn = d => d ? d.split('-').reverse().join('/') : 'chưa học', gap = d => Math.round((Date.parse(T) - Date.parse(d)) / 864e5), ago = d => !d ? 'chưa học' : gap(d) < 1 ? 'hôm nay' : gap(d) < 2 ? 'hôm qua' : gap(d) + ' ngày trước';
const cfg = typeof firebaseConfig === 'undefined' ? null : firebaseConfig; let auth, db, list = [], sort = 'last', desc = true, openId = null;
const box = (title, text, label, fn, err) => { app.innerHTML = `<section><h1>${title}</h1><p>${text}</p>${err ? `<p class="err">${esc(err)}</p>` : ''}${label ? `<div><button class="go" id="b">${label}</button></div>` : ''}</section>`; if (label) $('#b').onclick = fn; };
if (!cfg || /DAN-KHOI/.test(cfg.apiKey || 'DAN-KHOI')) box('Trang quản trị', 'App chưa nối với Firebase. Làm Phần 3 trong file hướng dẫn trước.');
else try {
  firebase.initializeApp(cfg); auth = firebase.auth(); db = firebase.firestore();
  auth.onAuthStateChanged(u => {
    who.innerHTML = u ? `<span>${esc(u.email)}</span><button>Đăng xuất</button>` : ''; if (u) who.querySelector('button').onclick = () => auth.signOut();
    u ? load(u) : ask();
  });
} catch (e) { box('Trang quản trị', 'File config.js bị lỗi. Làm lại Phần 3 trong file hướng dẫn.', '', null, e.message); }
function ask(err) { box('Trang quản trị', 'Đăng nhập bằng Gmail quản trị đã ghi trong luật Firestore.', 'Đăng nhập bằng Google', async () => { const g = new firebase.auth.GoogleAuthProvider(); g.setCustomParameters({prompt: 'select_account'}); try { await auth.signInWithPopup(g); } catch (e) { if (!/closed-by-user|cancelled-popup/.test(e.code)) ask('Chưa đăng nhập được (' + (e.code || e.message) + ').'); } }, err); }
async function load(u) {
  app.innerHTML = '<p class="wait">Đang tải danh sách…</p>';
  try {
    const [a, b] = await Promise.all([db.collection('people').get(), db.collection('progress').get()]), all = {};
    a.forEach(d => { all[d.id] = {id: d.id, who: d.data()}; }); b.forEach(d => { (all[d.id] ??= {id: d.id, who: {}}).s = d.data(); });
    list = Object.values(all).map(sum); draw();
  } catch (e) {
    if (e.code === 'permission-denied') box('Tài khoản này chưa có quyền quản trị', `Bạn đang đăng nhập bằng ${esc(u.email)}. Kiểm tra dòng email trong thẻ Rules của Firestore: viết đúng, chữ thường, và đã bấm Publish. Đợi một phút rồi thử lại.`, 'Thử lại', () => load(u));
    else box('Chưa tải được danh sách', 'Kiểm tra mạng rồi thử lại.', 'Thử lại', () => load(u), e.code || e.message);
  }
}
function sum({id, who, s}) {
  const days = {}; for (const d in s?.days || {}) if (/^20\d\d-\d\d-\d\d$/.test(d) && d >= '2026-12-01' && d <= T) days[d] = s.days[d];
  const on = Object.keys(days).filter(d => P.sum(days[d]).l + P.sum(days[d]).r > 0).sort(), done = PATH.filter(c => s?.les?.[c.id]), miss = Object.keys(s?.rev || {}).filter(k => { const [c, i] = k.split('#'); return BY[c]?.steps[i]?.q; });
  const cmds = {}; for (const k of miss) { const [c, i] = k.split('#'), m = BY[c].steps[i].cmd; if (m) cmds[m] = (cmds[m] || 0) + 1; }
  return {id, email: who.email || '', name: who.name || who.email || 'Chưa có tên', last: on.at(-1) || '', days: on.length, week: on.filter(d => gap(d) < 7).length, streak: P.streak(days, T).cur, ex: on.reduce((n, d) => n + P.sum(days[d]).r, 0), done, n: done.length, miss, cmds: Object.entries(cmds).sort((a, b) => b[1] - a[1]), notes: Object.keys(s?.note || {}).filter(k => BY[k]).length, set: new Set(on)};
}
const COLS = [['name', 'Người học'], ['last', 'Học lần cuối'], ['streak', 'Chuỗi ngày'], ['days', 'Số ngày học'], ['ex', 'Số câu đã làm'], ['n', `Đã xong (trên ${PATH.length})`]];
const sorted = () => [...list].sort((a, b) => (typeof a[sort] === 'string' ? a[sort].localeCompare(b[sort], 'vi') : a[sort] - b[sort]) * (desc ? -1 : 1));
function detail(p) {
  const next = PATH.find(c => !p.done.includes(c));
  return `<tr class="more"><td colspan="${COLS.length}"><dl><dt>14 ngày qua</dt><dd class="dots" role="img" aria-label="Học ${[...Array(14)].filter((_, i) => p.set.has(P.add(T, i - 13))).length} trong 14 ngày">${[...Array(14)].map((_, i) => { const d = P.add(T, i - 13); return `<i class="${p.set.has(d) ? 'd' : ''}" title="${vn(d)}"></i>`; }).join('')}</dd>
  <dt>Bài tiếp theo</dt><dd>${next ? esc(next.title[0]) : 'Đã xong tất cả'}</dd><dt>Lệnh hay sai</dt><dd>${p.cmds.length ? p.cmds.slice(0, 5).map(([c, n]) => `<code>${esc(c)}</code> ${n} câu`).join(', ') : 'Chưa sai câu nào'}</dd><dt>Đề xuất đã viết</dt><dd>${p.notes}</dd></dl></td></tr>`;
}
function draw() {
  const act = list.filter(p => p.week).length, N = list.length, stage = CASES.map((c, i) => [i + 1, c.title[0], list.filter(p => p.done.includes(c)).length]);
  const miss = {}; list.forEach(p => p.miss.forEach(k => { miss[k] = (miss[k] || 0) + 1; })); const top = Object.entries(miss).sort((a, b) => b[1] - a[1]).slice(0, 10);
  app.innerHTML = `<section><div class="row"><h1>Người học</h1><div class="btns" style="display:flex;gap:10px"><button id="re">Tải lại</button>${N ? '<button id="cp">Chép bảng cho Excel</button>' : ''}</div></div><p id="msg" role="status"></p>
  <dl class="facts">${[[N, 'tài khoản đã đăng nhập'], [act, 'có học trong 7 ngày qua'], [stage[0][2], 'đã xong chặng 1'], [stage.at(-1)[2], 'đã xong cả 10 chặng']].map(f => `<div><span class="big">${f[0]}</span><small>${f[1]}</small></div>`).join('')}</dl>
  ${N ? `<div class="tbl" tabindex="0"><table><thead><tr>${COLS.map(([k, t], i) => `<th class="${i > 1 ? 'n' : ''} ${sort === k ? 'on' : ''}" aria-sort="${sort === k ? desc ? 'descending' : 'ascending' : 'none'}"><button data-k="${k}">${t}${sort === k ? desc ? ' ↓' : ' ↑' : ''}</button></th>`).join('')}</tr></thead><tbody>${sorted().map(p => `<tr><td><button class="name" data-id="${esc(p.id)}" aria-expanded="${openId === p.id}">${esc(p.name)}</button><small>${esc(p.email)}</small></td><td>${ago(p.last)}<small>${p.last ? vn(p.last) : ''}</small></td><td class="n">${p.streak}</td><td class="n">${p.days}</td><td class="n">${p.ex}</td><td class="n">${p.n}</td></tr>${openId === p.id ? detail(p) : ''}`).join('')}</tbody></table></div><small>Bấm vào tên để xem chi tiết. Trang này chỉ để xem, không sửa được tiến độ của ai.</small>` : '<div class="card"><p>Chưa có ai đăng nhập. Gửi link app cho người học đầu tiên nhé.</p></div>'}</section>
  ${N ? `<section><h2>Bao nhiêu người xong từng chặng</h2><div class="card">${stage.map(([i, t, n]) => `<div class="stage-b"><span>${i}. ${esc(t)}</span><b>${n} người</b><i style="width:${n / N * 100}%"></i></div>`).join('')}</div><small>Chặng nào số người tụt mạnh thì nên xem lại bài giảng của chặng đó.</small></section>
  <section><h2>Câu nhiều người sai nhất</h2>${top.length ? `<div class="card">${top.map(([k, n]) => { const [c, i] = k.split('#'), s = BY[c].steps[i]; return `<div class="miss"><span>${esc(s.q[0])}<small style="display:block">${esc(BY[c].title[0])}</small></span><b>${n} người</b></div>`; }).join('')}</div><small>Tính mỗi người một lần, khi trả lời sai ở lần đầu.</small>` : '<div class="card"><p>Chưa có câu nào bị sai.</p></div>'}</section>` : ''}`;
  $('#re').onclick = () => load(auth.currentUser);
  app.querySelectorAll('[data-k]').forEach(b => b.onclick = () => { const k = b.dataset.k; desc = sort === k ? !desc : k !== 'name'; sort = k; draw(); });
  app.querySelectorAll('[data-id]').forEach(b => b.onclick = () => { openId = openId === b.dataset.id ? null : b.dataset.id; draw(); });
  if (N) $('#cp').onclick = async () => {
    const safe = v => { v = String(v).replace(/[\t\r\n]/g, ' '); return /^[=+\-@]/.test(v) ? "'" + v : v; }; // a name must never run as an Excel formula
    const t = [['Tên', 'Email', 'Học lần cuối', 'Chuỗi ngày', 'Số ngày học', 'Số câu đã làm', 'Đã xong', 'Lệnh hay sai'], ...sorted().map(p => [p.name, p.email, p.last, p.streak, p.days, p.ex, p.n, p.cmds.map(c => c[0]).join(', ')])].map(r => r.map(safe).join('\t')).join('\n');
    try { await navigator.clipboard.writeText(t); $('#msg').textContent = 'Đã chép. Mở Excel rồi dán vào ô A1.'; } catch { $('#msg').innerHTML = `Trình duyệt không cho chép. Chọn hết chữ dưới đây rồi chép tay.<textarea rows="4">${esc(t)}</textarea>`; $('#msg textarea').select(); }
  };
}
}
