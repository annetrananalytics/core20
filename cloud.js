// The web version of Core20: Google sign-in, progress in Firestore (one private document per account), email reminders through Apps Script.
window.CG = (() => {
  const get = k => { try { return localStorage.getItem(k); } catch { return null; } }, set = (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch {} };
  const uid = get('c20-uid'), BASE = 'core20-v1', cfg = typeof firebaseConfig === 'undefined' ? null : firebaseConfig, url = typeof reminderUrl === 'undefined' ? '' : reminderUrl.trim();
  let L = 0, state = !cfg ? 'broken' : !cfg.apiKey || /DAN-KHOI/.test(cfg.apiKey) ? 'unset' : 'off', user = null, auth, db, msg = '', rem = null, remMsg = '', busy = false;
  const say = (vi, en) => L ? en : vi, inApp = /FBAN|FBAV|Instagram|Zalo|Line\//i.test(navigator.userAgent);
  // Another account on this browser starts with its own progress, never a mix.
  function move(next) {
    const old = get(BASE);
    if (next && !uid && old) { // work done before signing in goes to the first account that signs in
      let mine = null; try { mine = JSON.parse(get(BASE + '-' + next)); } catch {}
      try { set(BASE + '-' + next, JSON.stringify(P.merge(JSON.parse(old), mine))); set(BASE, null); } catch {}
    } else try { for (const k of Object.keys(localStorage)) if (/^c20-(run$|draft-|say-|code-)/.test(k)) localStorage.removeItem(k); } catch {}
    set('c20-uid', next); location.reload();
  }
  const ready = new Promise(done => {
    if (state !== 'off') return done(null);
    try {
      firebase.initializeApp(cfg); auth = firebase.auth(); db = firebase.firestore();
      auth.onAuthStateChanged(u => { if ((u?.uid || null) !== uid) return move(u?.uid || null); user = u; state = u ? 'on' : 'off'; paint(); if (u) hello(u); done(u); });
    } catch (e) { state = 'broken'; console.error(e); done(null); }
  });
  function hello(u) { // name and email for the app owner's list, once a day
    const day = P.today(); if (get('c20-seen') === u.uid + day) return;
    db.doc('people/' + u.uid).set({email: u.email || '', name: (u.displayName || '').slice(0, 100), seen: day}).then(() => set('c20-seen', u.uid + day)).catch(() => {});
  }
  const WHY = {
    'auth/unauthorized-domain': ['Firebase chưa cho phép địa chỉ web này. Thêm nó trong Authentication, Settings, Authorized domains.', 'This address is not allowed in Firebase yet. Add it under Authentication, Settings, Authorized domains.'],
    'auth/operation-not-allowed': ['Firebase chưa bật đăng nhập Google.', 'Google sign-in is not turned on in Firebase yet.'], 'auth/configuration-not-found': ['Firebase chưa bật đăng nhập Google.', 'Google sign-in is not turned on in Firebase yet.'],
    'auth/popup-blocked': ['Trình duyệt chặn cửa sổ đăng nhập. Cho phép cửa sổ bật lên rồi thử lại.', 'The browser blocked the sign-in window. Allow pop-ups and try again.'],
    'auth/network-request-failed': ['Không có mạng. Thử lại khi có mạng.', 'No connection. Try again when you are online.'], 'auth/popup-closed-by-user': ['', ''], 'auth/cancelled-popup-request': ['', '']};
  async function signIn() {
    msg = ''; paint(); const g = new firebase.auth.GoogleAuthProvider(); g.setCustomParameters({prompt: 'select_account'});
    try { await auth.signInWithPopup(g); } catch (e) { msg = WHY[e.code]?.[L] ?? say('Chưa đăng nhập được', 'Sign-in did not work') + ' (' + (e.code || e.message) + ').'; paint(); }
  }
  // One small door to the reminder script. It checks the Google sign-in again on its side.
  async function call(a, more) { const r = await fetch(url, {method: 'POST', body: JSON.stringify({a, token: await user.getIdToken(), lang: L ? 'en' : 'vi', ...more})}); const v = await r.json(); if (!v.ok) throw Error(v.why || 'no'); return v; }
  async function ask(a) {
    busy = true; remMsg = ''; paint();
    try { rem = (await call(a, {did: P.studied(readDays()[P.today()]) ? P.today() : ''})).on; if (a === 'on') remMsg = say('Đã bật. Ngày nào bạn chưa học, app sẽ gửi email.', 'On. You get an email only on days you have not studied.'); if (a === 'off') remMsg = say('Đã tắt và xóa email của bạn khỏi danh sách nhắc.', 'Off. Your email was removed from the list.'); }
    catch (e) { remMsg = e.message === 'full' ? say('Danh sách nhắc đã đủ người. Nhắn người quản lý app nhé.', 'The reminder list is full. Please tell the app owner.') : say('Chưa kết nối được phần nhắc học. Thử lại sau nhé.', 'The reminder service did not answer. Try again later.'); rem ??= 'error'; }
    busy = false; paint();
  }
  const readDays = () => { try { return JSON.parse(get(LS)).days || {}; } catch { return {}; } };
  function studied(day) { // tell the script once a day, so it does not remind someone who has studied
    if (state !== 'on' || !url || get('c20-told') === uid + day) return; set('c20-told', uid + day);
    call('did', {did: day}).catch(() => set('c20-told', null));
  }
  const el = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; return e; };
  const btn = (text, on, cls) => { const b = el('button', text, cls); b.onclick = on; b.disabled = busy; return b; };
  function paint(lang) {
    if (lang != null) L = lang; const home = document.getElementById('signin'), acc = document.getElementById('account'), box = document.getElementById('remind');
    const text = {unset: say('App chưa nối với Firebase. Bạn vẫn học được, tiến độ lưu trong trình duyệt này.', 'Not connected to Firebase yet. You can learn now, and progress stays in this browser.'), broken: say('File config.js bị lỗi nên chưa đăng nhập được. Tiến độ lưu trong trình duyệt này.', 'config.js has a problem, so sign-in is off. Progress stays in this browser.'), off: inApp ? say('Muốn đăng nhập, hãy mở trang này bằng Chrome hoặc Safari. Google không cho đăng nhập trong trình duyệt của Zalo hay Facebook.', 'To sign in, open this page in Chrome or Safari. Google does not allow sign-in inside Zalo or Facebook.') : say('Đăng nhập để giữ chung một tiến độ trên điện thoại và máy tính.', 'Sign in to keep the same progress on your phone and computer.')}[state];
    if (home) { home.textContent = ''; home.hidden = state === 'on'; if (state !== 'on') { const c = el('div', '', 'card'); c.append(el('p', text)); if (state === 'off') c.append(btn(say('Đăng nhập bằng Google', 'Sign in with Google'), signIn)); if (msg) c.append(el('p', msg, 'err')); home.append(c); } }
    if (acc) { acc.textContent = ''; acc.className = 'card'; acc.append(el('h3', say('Tài khoản', 'Account')), el('p', state === 'on' ? say('Đang đăng nhập: ', 'Signed in as ') + (user.email || 'Google') : text)); if (state === 'on') acc.append(el('small', say('App lưu tên, email và tiến độ học của bạn. Người quản lý app xem được để cải thiện bài học, người học khác thì không.', 'The app stores your name, email and progress. The app owner can see them to improve the lessons. Other learners cannot.')), btn(say('Đăng xuất', 'Sign out'), () => auth.signOut())); if (state === 'off') acc.append(btn(say('Đăng nhập bằng Google', 'Sign in with Google'), signIn)); if (msg) acc.append(el('p', msg, 'err')); }
    if (box) {
      box.textContent = ''; box.className = ''; if (!url || state === 'unset' || state === 'broken') return; box.className = 'card'; box.append(el('h3', say('Nhắc học qua email', 'Email reminders')));
      if (state !== 'on') return box.append(el('p', say('Đăng nhập để bật nhắc học.', 'Sign in to turn on reminders.')));
      if (rem === null && !busy) { ask('get'); return; }
      box.append(el('p', rem === true ? say('Đang bật. Khoảng 8 giờ và 14 giờ, nếu hôm đó bạn chưa học, app gửi email tới ', 'On. At about 8:00 and 14:00, if you have not studied that day, an email goes to ') + user.email + '.' : say('Khoảng 8 giờ và 14 giờ, nếu hôm đó bạn chưa học, app gửi một email ngắn. Email của bạn chỉ dùng để nhắc học.', 'At about 8:00 and 14:00, if you have not studied that day, you get one short email. Your address is used only for this.')));
      box.append(rem === true ? btn(say('Tắt nhắc học', 'Turn off'), () => ask('off')) : btn(busy ? say('Đang tải…', 'Loading…') : say('Bật nhắc học', 'Turn on'), () => ask('on'), 'go'));
      if (remMsg) { const m = el('p', remMsg); m.setAttribute('role', 'status'); box.append(m); }
    }
  }
  window.claude = {use: async name => { // app.js asks for saving and the account through this one door
    const u = await ready; if (!u) return null;
    if (name === 'user') return {id: async () => u.uid};
    if (name === 'db') return {doc: () => { const d = db.doc('progress/' + u.uid); return {set: v => d.set(v), onSnapshot: (ok, no) => d.onSnapshot({includeMetadataChanges: true}, ok, no)}; }};
    return null;
  }};
  return {uid, paint, studied};
})();
