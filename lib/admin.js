/* Admin login and pages. Server-rendered, no scripts, no dependencies.
   Log in with MEYDAN_PASSWORD or with the presenter key. Sessions are signed, not stored: a restart logs nobody out. */
'use strict';
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

// ---------- Auth ----------
function hashPassword(pw) { const salt = crypto.randomBytes(16); return salt.toString('hex') + ':' + crypto.scryptSync(String(pw), salt, 32).toString('hex'); }
function create(o) {
  let PW = '';
  try { const j = o.file && fs.existsSync(o.file) ? JSON.parse(fs.readFileSync(o.file, 'utf8')) : null; if (j && /^[0-9a-f]+:[0-9a-f]+$/.test(j.pw)) PW = j.pw; } catch { /* default */ }
  if (!PW && o.hash && /^[0-9a-f]+:[0-9a-f]+$/.test(o.hash)) PW = o.hash;
  if (!PW && o.password) PW = hashPassword(o.password);
  const keyBuf = Buffer.from(String(o.key));
  let SK = sessionKey();
  const revoked = new Set(), tries = new Map();
  function sessionKey() { return crypto.createHmac('sha256', o.secret).update('session|' + PW + '|' + o.key).digest(); }
  function keyOk(k) { const a = Buffer.from(String(k || '')); return a.length === keyBuf.length && a.length > 0 && crypto.timingSafeEqual(a, keyBuf); }
  function pwOk(pw) {
    if (typeof pw !== 'string' || pw.length < 1 || pw.length > 200) return false;
    if (keyOk(pw)) return true;
    if (!PW) return false;
    const [salt, hash] = PW.split(':'), h = crypto.scryptSync(pw, Buffer.from(salt, 'hex'), 32), want = Buffer.from(hash, 'hex');
    return want.length === h.length && crypto.timingSafeEqual(h, want);
  }
  function token() { const exp = String(Date.now() + 72 * 3600 * 1000); return exp + '.' + crypto.createHmac('sha256', SK).update(exp).digest('hex'); }
  function cookies(req) { const c = {}; String(req.headers.cookie || '').split(';').forEach((x) => { const i = x.indexOf('='); if (i > 0) c[x.slice(0, i).trim()] = decodeURIComponent(x.slice(i + 1).trim()); }); return c; }
  function sessionOk(req) {
    const t = cookies(req).meydan_admin; if (!t || revoked.has(t)) return false;
    const [exp, sig] = t.split('.'); if (!exp || !sig || Number(exp) < Date.now()) return false;
    const want = crypto.createHmac('sha256', SK).update(exp).digest('hex');
    return sig.length === want.length && crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(want));
  }
  function tooMany(ip) { const t = Date.now(), l = (tries.get(ip) || []).filter((x) => t - x < 600000); tries.set(ip, l); return l.length >= 6; }
  function fail(ip) { (tries.get(ip) || tries.set(ip, []).get(ip)).push(Date.now()); }
  function setPassword(pw) {
    PW = hashPassword(pw); SK = sessionKey();
    if (!o.file) return false;
    fs.writeFileSync(o.file + '.tmp', JSON.stringify({ pw: PW, at: new Date().toISOString() })); fs.renameSync(o.file + '.tmp', o.file);
    return true;
  }
  return { keyOk, pwOk, token, sessionOk, cookies, tooMany, fail, setPassword, revoke: (t) => revoked.add(t), hasPassword: () => !!PW, canSave: () => !!o.file };
}
function sameOrigin(req) {
  const or = req.headers.origin, host = req.headers.host;
  if (!or) return true;
  if (or === 'null') return req.headers['sec-fetch-site'] === 'same-origin';   // no-referrer makes some browsers send "null" for forms
  try { return new URL(or).host === host; } catch { return false; }
}

// ---------- Texts ----------
const TX = {
  en: { admin: 'Admin', login: 'Log in', pw: 'Password or presenter key', wrong: 'That did not work.', locked: 'Too many tries. Please wait ten minutes.',
    stay: 'You stay logged in for three days on this device, across updates and restarts.', in: 'Logged in', logout: 'Log out',
    stage: 'Stage', stageS: 'New tab for the projector. F for fullscreen.', prompter: 'Prompter', prompterS: 'New tab for your laptop: notes, next step, clock, results',
    remote: 'Remote', remoteS: 'For your phone: next, notes, timers, people, settings', live: 'Live view', liveS: 'Public. Follows the stage, for people watching from elsewhere',
    phone: 'Audience page', phoneS: 'What everyone opens on their phone', exam: 'Online exam', examS: 'Open, close, read the answers',
    material: 'Material', links: 'Fixed links', audience: 'Audience', password: 'Change password', changed: 'Password changed.',
    cur: 'Current password or key', neu: 'New password, at least 10 characters', neu2: 'New password again', save: 'Save', back: 'Back',
    errCur: 'The current password is not right.', errLen: 'The new password needs at least 10 characters.', errSame: 'The two new passwords are not the same.',
    errSave: 'Could not save. Set DATA_DIR so the password survives restarts.', others: 'All other devices are logged out afterwards. This one stays logged in.',
    people: 'people in the room', online: 'phones connected', screens: 'screens', noindex: 'Hidden from search engines.',
    examOpen: 'The exam is open.', examClosed: 'The exam is closed.', examWhere: 'People write it at', openIt: 'Open exam', closeIt: 'Close exam', clear: 'Delete all answers',
    report: 'Report as PDF', subs: 'Handed in', none: 'Nothing handed in yet.', old: 'answers to an older version are not shown.', avg: 'Average', best: 'Best',
    right: 'right on average', dist: 'Points', again: 'Worth another look', detail: 'Question by question', noAns: 'without an answer', print: 'Save as PDF or print',
    legend: '✓ right · letter = wrong answer · – = no answer', privacy: 'Privacy', privT: 'What happens with your data',
    privBody: ['You join with a first name and a small character. The character is a few numbers, never a photo.', 'There is no account, no tracking, no advertising and no cookies on the audience page. Your phone keeps a random id so you stay in the room when you reload.',
      'Names, words and questions go through a filter. The speaker can hide names and remove people.', 'Everything belongs to this one talk. The organiser deletes it after the event.'] },
  de: { admin: 'Admin', login: 'Einloggen', pw: 'Passwort oder Präsentationsschlüssel', wrong: 'Das hat nicht geklappt.', locked: 'Zu viele Versuche. Bitte in zehn Minuten noch einmal.',
    stay: 'Du bleibst drei Tage auf diesem Gerät eingeloggt, auch über Updates und Neustarts hinweg.', in: 'Eingeloggt', logout: 'Ausloggen',
    stage: 'Bühne', stageS: 'Neuer Tab für den Beamer. F für Vollbild.', prompter: 'Prompter', prompterS: 'Neuer Tab für deinen Laptop: Notizen, nächster Schritt, Uhr, Ergebnisse',
    remote: 'Fernbedienung', remoteS: 'Fürs Handy: weiter, Notizen, Timer, Leute, Einstellungen', live: 'Zuschauer-Ansicht', liveS: 'Öffentlich. Folgt der Bühne, für alle, die von woanders zuschauen',
    phone: 'Handy-Seite', phoneS: 'Was alle auf dem Handy öffnen', exam: 'Online-Klausur', examS: 'Öffnen, schließen, Abgaben lesen',
    material: 'Material', links: 'Feste Links', audience: 'Publikum', password: 'Passwort ändern', changed: 'Passwort geändert.',
    cur: 'Aktuelles Passwort oder Schlüssel', neu: 'Neues Passwort, mindestens 10 Zeichen', neu2: 'Neues Passwort wiederholen', save: 'Speichern', back: 'Zurück',
    errCur: 'Das aktuelle Passwort stimmt nicht.', errLen: 'Das neue Passwort braucht mindestens 10 Zeichen.', errSame: 'Die beiden neuen Passwörter sind nicht gleich.',
    errSave: 'Speichern ging nicht. Setze DATA_DIR, damit das Passwort Neustarts übersteht.', others: 'Danach sind alle anderen Geräte abgemeldet. Dieses bleibt angemeldet.',
    people: 'Leute im Saal', online: 'Handys verbunden', screens: 'Bildschirme', noindex: 'Für Suchmaschinen gesperrt.',
    examOpen: 'Die Klausur ist offen.', examClosed: 'Die Klausur ist geschlossen.', examWhere: 'Geschrieben wird unter', openIt: 'Klausur öffnen', closeIt: 'Klausur schließen', clear: 'Alle Abgaben löschen',
    report: 'Auswertung als PDF', subs: 'Abgaben', none: 'Noch keine Abgaben.', old: 'Abgabe(n) zu einer älteren Fassung werden nicht angezeigt.', avg: 'Durchschnitt', best: 'Beste',
    right: 'richtig im Schnitt', dist: 'Punkte', again: 'Das lohnt sich noch mal', detail: 'Fragen im Einzelnen', noAns: 'ohne Antwort', print: 'Als PDF speichern oder drucken',
    legend: '✓ richtig · Buchstabe = falsche Antwort · – = nicht beantwortet', privacy: 'Datenschutz', privT: 'Was mit deinen Daten passiert',
    privBody: ['Du machst mit Vornamen und einer kleinen Figur mit. Die Figur besteht aus ein paar Zahlen, nie aus einem Foto.', 'Es gibt kein Konto, kein Tracking, keine Werbung und keine Cookies auf der Handy-Seite. Dein Handy merkt sich eine zufällige Kennung, damit du nach dem Neuladen im Saal bleibst.',
      'Namen, Wörter und Fragen laufen durch einen Filter. Der Speaker kann Namen ausblenden und Leute entfernen.', 'Alles gehört nur zu diesem einen Vortrag. Der Veranstalter löscht es nach der Veranstaltung.'] },
  tr: { admin: 'Yönetim', login: 'Giriş', pw: 'Şifre veya sunum anahtarı', wrong: 'Olmadı.', locked: 'Çok fazla deneme. Lütfen on dakika sonra tekrar dene.',
    stay: 'Bu cihazda üç gün boyunca, güncellemelerde ve yeniden başlatmalarda da girişli kalırsın.', in: 'Giriş yapıldı', logout: 'Çıkış',
    stage: 'Sahne', stageS: 'Projektör için yeni sekme. Tam ekran için F.', prompter: 'Prompter', prompterS: 'Dizüstün için yeni sekme: notlar, sonraki adım, saat, sonuçlar',
    remote: 'Kumanda', remoteS: 'Telefonun için: ileri, notlar, süre, kişiler, ayarlar', live: 'İzleyici görünümü', liveS: 'Herkese açık. Sahneyi takip eder, uzaktan izleyenler için',
    phone: 'Telefon sayfası', phoneS: 'Herkesin telefonda açtığı sayfa', exam: 'Çevrimiçi sınav', examS: 'Aç, kapat, cevapları oku',
    material: 'Materyal', links: 'Sabit linkler', audience: 'Katılımcılar', password: 'Şifreyi değiştir', changed: 'Şifre değiştirildi.',
    cur: 'Mevcut şifre veya anahtar', neu: 'Yeni şifre, en az 10 karakter', neu2: 'Yeni şifre tekrar', save: 'Kaydet', back: 'Geri',
    errCur: 'Mevcut şifre doğru değil.', errLen: 'Yeni şifre en az 10 karakter olmalı.', errSame: 'İki yeni şifre aynı değil.',
    errSave: 'Kaydedilemedi. Şifrenin kalıcı olması için DATA_DIR ayarla.', others: 'Ardından diğer tüm cihazların oturumu kapanır. Bu cihaz girişli kalır.',
    people: 'kişi salonda', online: 'telefon bağlı', screens: 'ekran', noindex: 'Arama motorlarına kapalı.',
    examOpen: 'Sınav açık.', examClosed: 'Sınav kapalı.', examWhere: 'Sınav adresi', openIt: 'Sınavı aç', closeIt: 'Sınavı kapat', clear: 'Tüm cevapları sil',
    report: 'Değerlendirme (PDF)', subs: 'Teslim edilenler', none: 'Henüz teslim yok.', old: 'eski sürüme ait cevap gösterilmiyor.', avg: 'Ortalama', best: 'En iyi',
    right: 'ortalama doğru', dist: 'Puanlar', again: 'Tekrar bakmaya değer', detail: 'Soru soru', noAns: 'cevapsız', print: 'PDF olarak kaydet veya yazdır',
    legend: '✓ doğru · harf = yanlış cevap · – = cevapsız', privacy: 'Gizlilik', privT: 'Verilerine ne oluyor',
    privBody: ['Adınla ve küçük bir karakterle katılırsın. Karakter birkaç sayıdan oluşur, asla fotoğraf değildir.', 'Telefon sayfasında hesap, takip, reklam ve çerez yok. Telefonun rastgele bir kimlik saklar, böylece sayfayı yenilediğinde salonda kalırsın.',
      'İsimler, kelimeler ve sorular bir filtreden geçer. Konuşmacı isimleri gizleyebilir ve kişileri çıkarabilir.', 'Her şey sadece bu sunuma aittir. Organizatör etkinlikten sonra siler.'] }
};
const esc = (t) => String(t == null ? '' : t).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const CSS = '@font-face{font-family:"Space Grotesk";src:url(/fonts/space-grotesk-latin-700-normal.woff2) format("woff2");font-weight:700}' +
  '@font-face{font-family:"Space Grotesk";src:url(/fonts/space-grotesk-latin-400-normal.woff2) format("woff2");font-weight:400}' +
  '*{box-sizing:border-box}body{margin:0;background:#f6f1e7;color:#1b1035;font:17px/1.5 "Space Grotesk",system-ui,sans-serif;min-height:100vh;display:flex;justify-content:center;padding:28px 18px}' +
  'main{width:100%;max-width:480px;display:flex;flex-direction:column;gap:14px}main.wide{max-width:920px}h1{font-size:32px;margin:0;line-height:1.1}h2{font-size:14px;letter-spacing:2px;text-transform:uppercase;color:#a8741a;margin:14px 0 0}p{margin:0;color:#5b5670}' +
  '.e{font-size:12px;letter-spacing:2px;text-transform:uppercase;color:#00796b;font-weight:700}.mark{display:inline-block;width:12px;height:12px;background:#c2185b;box-shadow:12px 0 #00a693,6px 12px #f9a825;margin:0 22px 12px 0;image-rendering:pixelated}' +
  'input{width:100%;font:inherit;padding:14px;border:2px solid #d9cfbd;border-radius:10px;background:#fff;color:#1b1035}input:focus{outline:none;border-color:#00796b}' +
  '.b{display:block;width:100%;text-align:left;font:700 19px "Space Grotesk",sans-serif;padding:15px 18px;border:2px solid #d9cfbd;border-radius:12px;background:#fff;color:#1b1035;text-decoration:none;cursor:pointer}' +
  '.b small{display:block;font-weight:400;font-size:13px;opacity:.75;margin-top:2px}.b.t{background:#1b1035;color:#fff;border-color:#1b1035}.b.m{background:#f4e9d3;border-color:#a8741a}.b.c{text-align:center}' +
  '.err{color:#b5452b;font-weight:700}.ok{color:#00796b;font-weight:700}.box{border:2px solid #e3d9c6;border-radius:12px;padding:14px;background:#fff}.box b{color:#1b1035}.box p+p{margin-top:6px}' +
  '.kpi{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.k{background:#fff;border:2px solid #e3d9c6;border-radius:12px;padding:10px 12px}.k b{display:block;font-size:26px}.k span{font-size:12px;color:#5b5670}' +
  'form{margin:0}.row{display:flex;gap:10px;flex-wrap:wrap}.row>*{flex:1}code{background:#efe8dc;padding:1px 6px;border-radius:6px;font-size:15px}';
function page(res, code, lang, title, inner, sec, extra) {
  res.writeHead(code, Object.assign({}, sec, { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex, nofollow',
    'Content-Security-Policy': "default-src 'none'; style-src 'unsafe-inline'; font-src 'self'; img-src 'self' data:; form-action 'self'; frame-ancestors 'none'; base-uri 'none'" + (extra && extra.script ? "; script-src 'nonce-" + extra.script + "'" : '') }, extra && extra.headers || {}));
  res.end('<!DOCTYPE html><html lang="' + lang + '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>' + esc(title) + '</title><style>' + CSS + (extra && extra.css || '') + '</style></head><body><main' + (extra && extra.wide ? ' class="wide"' : '') + '>' + inner + '</main></body></html>');
}
function langOf(talk) { return TX[talk.lang] ? talk.lang : 'en'; }
function base(req) { const proto = req.headers['x-forwarded-proto'] || (req.socket.encrypted ? 'https' : 'http'); return proto.split(',')[0] + '://' + req.headers.host; }
function secure(req) { return /https/.test(String(req.headers['x-forwarded-proto'] || '')) || !!req.socket.encrypted; }
function cookie(req, v, age) { return 'meydan_admin=' + v + '; Path=/; HttpOnly; SameSite=Lax; Max-Age=' + age + (secure(req) ? '; Secure' : ''); }

async function route(req, res, p, url, x) {
  const { auth, talk, exam, sec } = x, L = langOf(talk), T = TX[L], ip = x.clientIp(req), logged = auth.sessionOk(req);
  const head = (sub) => '<p class="e"><span class="mark"></span>' + esc(talk.title || 'Open Meydan') + (sub ? ' · ' + esc(sub) : '') + '</p>';
  if (req.method === 'POST') {
    if (!sameOrigin(req)) return x.redirect(res, '/admin');
    if (p === '/admin/login') {
      if (auth.tooMany(ip)) return page(res, 429, L, T.admin, head(T.admin) + '<h1>' + T.login + '</h1><p class="err">' + T.locked + '</p>', sec);
      const f = await x.form(req);
      if (!auth.pwOk(f.pw)) { auth.fail(ip); return x.redirect(res, '/admin?wrong=1'); }
      return x.redirect(res, '/admin', { 'Set-Cookie': cookie(req, auth.token(), 259200) });
    }
    if (p === '/admin/logout') { const t = auth.cookies(req).meydan_admin; if (t) auth.revoke(t); return x.redirect(res, '/admin', { 'Set-Cookie': cookie(req, '', 0) }); }
    if (!logged) return x.redirect(res, '/admin');
    if (p === '/admin/password') {
      if (auth.tooMany(ip)) return page(res, 429, L, T.admin, head(T.admin) + '<p class="err">' + T.locked + '</p>', sec);
      const f = await x.form(req); let err = '';
      if (!auth.pwOk(f.cur)) { err = T.errCur; auth.fail(ip); }
      else if (String(f.neu || '').length < 10) err = T.errLen;
      else if (f.neu !== f.neu2) err = T.errSame;
      else if (!auth.canSave()) err = T.errSave;
      if (err) return x.redirect(res, '/admin/password?e=' + encodeURIComponent(err));
      auth.setPassword(String(f.neu));
      return x.redirect(res, '/admin?changed=1', { 'Set-Cookie': cookie(req, auth.token(), 259200) });
    }
    const m = p.match(/^\/admin\/exam\/(open|close|clear)$/);
    if (m) { exam.cmd(m[1]); return x.redirect(res, '/admin/exam'); }
    return x.redirect(res, '/admin');
  }
  if (!logged) {
    const bad = url.searchParams.get('wrong') ? '<p class="err">' + T.wrong + '</p>' : '';
    return page(res, 200, L, T.login, head(T.admin) + '<h1>' + T.login + '</h1>' + bad +
      '<form method="post" action="/admin/login" style="display:flex;flex-direction:column;gap:12px"><input type="text" name="user" value="admin" autocomplete="username" hidden>' +
      '<input type="password" name="pw" placeholder="' + T.pw + '" autocomplete="current-password" autofocus required><button class="b t c" type="submit">' + T.login + '</button></form><p>' + T.stay + '</p>', sec);
  }
  if (p === '/admin/password') {
    const e = url.searchParams.get('e');
    return page(res, 200, L, T.password, head(T.admin) + '<h1>' + T.password + '</h1>' + (e ? '<p class="err">' + esc(e) + '</p>' : '') +
      '<form method="post" action="/admin/password" style="display:flex;flex-direction:column;gap:12px"><input type="text" name="user" value="admin" autocomplete="username" hidden>' +
      '<input type="password" name="cur" placeholder="' + T.cur + '" autocomplete="current-password" required>' +
      '<input type="password" name="neu" placeholder="' + T.neu + '" autocomplete="new-password" minlength="10" required>' +
      '<input type="password" name="neu2" placeholder="' + T.neu2 + '" autocomplete="new-password" minlength="10" required>' +
      '<button class="b t c" type="submit">' + T.save + '</button></form><p>' + T.others + '</p><a class="b c" href="/admin">' + T.back + '</a>', sec);
  }
  if (p.startsWith('/admin/material/')) {
    const n = p.slice(16);
    if (!x.materials().includes(n)) return page(res, 404, L, '404', '<h1>404</h1>', sec);
    res.writeHead(200, Object.assign({}, sec, { 'Content-Type': x.types[path.extname(n).toLowerCase()] || 'application/octet-stream', 'Content-Disposition': 'inline; filename="' + n + '"', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }));
    return fs.createReadStream(path.join(x.materialDir, n)).pipe(res);
  }
  if (p === '/admin/exam/report' && exam.enabled) return report(res, L, T, talk, exam.report(), sec);
  if (p === '/admin/exam' && exam.enabled) {
    const r = exam.report(), LT = 'ABCDEFGH';
    const st = '<div class="box" style="border-color:' + (r.open ? '#00796b' : '#e3d9c6') + '"><b>' + (r.open ? T.examOpen : T.examClosed) + '</b><p>' + T.examWhere + ' <code>' + esc(base(req)) + '/exam</code></p></div>';
    const btn = (act, label, cls) => '<form method="post" action="/admin/exam/' + act + '"><button class="b c ' + cls + '">' + label + '</button></form>';
    const bars = r.n ? '<div class="box">' + r.questions.map((q, i) => { const pc = Math.round(100 * q.right); return '<div style="display:flex;gap:8px;align-items:center;margin:5px 0;font-size:14px"><span style="width:22px">' + (i + 1) + '</span><span style="flex:1;height:10px;background:#efe8dc;border-radius:5px;overflow:hidden"><i style="display:block;height:100%;width:' + pc + '%;background:' + (pc < 50 ? '#b5452b' : '#00796b') + '"></i></span><span style="width:44px;text-align:right">' + pc + ' %</span></div>'; }).join('') + '</div>' : '';
    const rows = r.list.map((s) => '<div class="box"><b style="font-size:19px">' + esc(s.name) + '</b> · <b>' + s.score + ' / ' + r.of + '</b><div style="font:14px monospace;color:#5b5670;margin-top:4px">' + r.questions.map((q, i) => s.a[i] === q.correct ? '✓' : s.a[i] == null ? '–' : LT[s.a[i]]).join(' ') + '</div></div>').join('') || '<p>' + T.none + '</p>';
    return page(res, 200, L, T.exam, head(T.admin) + '<h1>' + T.exam + '</h1>' + st + (r.open ? btn('close', T.closeIt, 'm') : btn('open', T.openIt, 't')) +
      '<a class="b c" href="/admin/exam/report" target="_blank">' + T.report + '</a><h2>' + T.subs + ' (' + r.n + ')</h2>' + bars + (r.old ? '<p>' + r.old + ' ' + T.old + '</p>' : '') + rows +
      btn('clear', T.clear, '') + '<a class="b c" href="/admin">' + T.back + '</a>', sec);
  }
  // Dashboard
  const s = x.status(), mats = x.materials();
  const ok = url.searchParams.get('changed') ? '<p class="ok">' + T.changed + '</p>' : '';
  const a = (href, title, sub, cls, blank) => '<a class="b ' + (cls || '') + '" href="' + href + '"' + (blank ? ' target="_blank"' : '') + '>' + title + '<small>' + sub + '</small></a>';
  const join = talk.joinUrl || base(req) + '/';
  return page(res, 200, L, T.admin, head(T.in) + '<h1>' + T.admin + '</h1>' + ok +
    '<div class="kpi"><div class="k"><b>' + s.people + '</b><span>' + T.people + '</span></div><div class="k"><b>' + s.phones + '</b><span>' + T.online + '</span></div><div class="k"><b>' + s.stages + '</b><span>' + T.screens + '</span></div></div>' +
    a('/stage', T.stage, T.stageS, 't', true) + a('/prompter', T.prompter, T.prompterS, 't', true) + a('/remote', T.remote, T.remoteS, '') + a('/live', T.live, T.liveS, '', true) + a('/', T.phone, T.phoneS, '', true) +
    (exam.enabled ? a('/admin/exam', T.exam, T.examS + (s.exam ? ' · ' + s.exam.n + ' / ' + (s.exam.open ? '●' : '○') : ''), 't') : '') +
    (mats.length ? '<h2>' + T.material + '</h2>' + mats.map((n) => a('/admin/material/' + encodeURIComponent(n), esc(n), '', 'm', true)).join('') : '') +
    '<div class="box"><p><b>' + T.links + '</b></p><p>' + T.audience + ': <code>' + esc(join) + '</code></p><p>' + T.live + ': <code>' + esc(base(req)) + '/live</code></p><p>' + T.admin + ': <code>' + esc(base(req)) + '/admin</code></p>' + (x.noindex ? '<p>' + T.noindex + '</p>' : '') + '</div>' +
    a('/admin/password', T.password, '', '') + '<form method="post" action="/admin/logout"><button class="b c" type="submit">' + T.logout + '</button></form><p style="font-size:12px">Open Meydan ' + esc(x.version) + '</p>', sec);
}

function report(res, L, T, talk, r, sec) {
  const LT = 'ABCDEFGH', nonce = crypto.randomBytes(9).toString('base64');
  const date = new Date().toLocaleDateString(L === 'en' ? 'en-GB' : L, { day: '2-digit', month: '2-digit', year: 'numeric' });
  const dmax = Math.max(1, ...r.dist), num = (v) => L === 'en' ? v.toFixed(1) : v.toFixed(1).replace('.', ',');
  const hard = r.questions.map((q, i) => ({ i, pc: q.right })).sort((a, b) => a.pc - b.pc).slice(0, 3).filter((q) => r.n && q.pc < 0.7);
  const css = '@page{size:A4;margin:14mm}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}body{display:block;font-size:14px}main{margin:0 auto}h1{font-size:30px}h2{margin:22px 0 10px}' +
    '.kpi{grid-template-columns:repeat(4,1fr)}.dist{display:flex;align-items:flex-end;gap:4px;height:100px;background:#fff;border:2px solid #e3d9c6;border-radius:12px;padding:10px}.db{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;height:100%}.db i{display:block;width:100%;background:#00796b;border-radius:3px 3px 0 0;min-height:2px}.db span{font-size:10px;color:#5b5670}' +
    'table{width:100%;border-collapse:collapse;background:#fff;border:2px solid #e3d9c6}td{padding:7px 9px;border-top:1px solid #efe8dc}td.sc{font-weight:700;white-space:nowrap}td.mk{font:12px monospace}.mk i{font-style:normal;display:inline-block;width:14px;text-align:center}.y{color:#00796b}.x{color:#b5452b;font-weight:700}' +
    '.qq{background:#fff;border:2px solid #e3d9c6;border-radius:12px;padding:12px;margin:0 0 10px;break-inside:avoid}.qh{display:flex;gap:10px}.qh p{flex:1;margin:0;font-weight:700;color:#1b1035}.nr{flex:none;width:26px;height:26px;border-radius:50%;background:#00796b;color:#fff;display:grid;place-items:center;font-weight:700;font-size:12px}.pc{font-weight:700;color:#00796b}.pc.low{color:#b5452b}' +
    '.op{display:flex;gap:8px;padding:4px 8px;margin:3px 0 0 36px;border-radius:8px;font-size:13px}.op b{width:16px}.op span{flex:1}.op i{font-style:normal;font-weight:700}.op.ok{background:#e3f1ef;color:#00796b}.ex{margin:6px 0 0 36px;font-size:12px}' +
    '.hard{background:#fbe9e4;border:2px solid #efc2b5;border-radius:12px;padding:10px 14px}.bar{display:flex;gap:10px}.bar *{width:auto}@media print{body{background:#fff;padding:0}.bar{display:none}}';
  const rows = r.list.map((s, k) => '<tr><td>' + (k + 1) + '</td><td><b>' + esc(s.name) + '</b></td><td class="sc">' + s.score + ' / ' + r.of + '</td><td class="mk">' + r.questions.map((q, i) => s.a[i] === q.correct ? '<i class="y">✓</i>' : s.a[i] == null ? '<i>–</i>' : '<i class="x">' + LT[s.a[i]] + '</i>').join('') + '</td></tr>').join('');
  const qrows = r.questions.map((q, i) => { const pc = Math.round(100 * q.right); return '<div class="qq"><div class="qh"><span class="nr">' + (i + 1) + '</span><p>' + esc(q.q) + '</p><span class="pc' + (pc < 50 ? ' low' : '') + '">' + pc + ' %</span></div>' +
    q.options.map((o, k) => '<div class="op' + (k === q.correct ? ' ok' : '') + '"><b>' + LT[k] + '</b><span>' + esc(o) + '</span><i>' + q.counts[k] + '</i></div>').join('') + (q.none ? '<p class="ex">' + q.none + ' ' + T.noAns + '</p>' : '') + (q.explain ? '<p class="ex">' + esc(q.explain) + '</p>' : '') + '</div>'; }).join('');
  page(res, 200, L, T.exam + ' ' + date, '<p class="e">' + esc(talk.title || '') + ' · ' + T.exam + ' · ' + date + '</p><h1>' + esc(r.title || T.exam) + '</h1>' +
    '<div class="bar"><button class="b t c" id="pr">' + T.print + '</button><a class="b c" href="/admin/exam">' + T.back + '</a></div>' +
    '<div class="kpi"><div class="k"><b>' + r.n + '</b><span>' + T.subs + '</span></div><div class="k"><b>' + (r.n ? num(r.avg) : '–') + '</b><span>' + T.avg + ' / ' + r.of + '</span></div><div class="k"><b>' + (r.n ? r.best : '–') + '</b><span>' + T.best + '</span></div><div class="k"><b>' + (r.n ? Math.round(100 * r.avg / r.of) + ' %' : '–') + '</b><span>' + T.right + '</span></div></div>' +
    '<h2>' + T.dist + '</h2><div class="dist">' + r.dist.map((d, s) => '<div class="db"><i style="height:' + Math.round(70 * d / dmax) + 'px"></i><span>' + s + '</span></div>').join('') + '</div>' +
    (hard.length ? '<h2>' + T.again + '</h2><div class="hard">' + hard.map((h) => '<p><b>' + (h.i + 1) + '.</b> (' + Math.round(100 * h.pc) + ' %) ' + esc(r.questions[h.i].q) + '</p>').join('') + '</div>' : '') +
    '<h2>' + T.subs + '</h2>' + (r.n ? '<table>' + rows + '</table><p style="font-size:12px;margin-top:6px">' + T.legend + '</p>' : '<p>' + T.none + '</p>') +
    '<h2>' + T.detail + '</h2>' + qrows + '<script nonce="' + nonce + '">document.getElementById("pr").onclick=function(){print()}</script>', sec, { css, wide: true, script: nonce });
}

function privacy(res, talk, sec) {
  const L = langOf(talk), T = TX[L], extra = talk.privacy ? '<p>' + esc(talk.privacy) + '</p>' : '';
  const imp = talk.imprint ? '<p><a href="' + esc(talk.imprint) + '" rel="noopener">' + esc(talk.imprint.replace(/^https?:\/\//, '')) + '</a></p>' : '';
  page(res, 200, L, T.privacy, '<p class="e"><span class="mark"></span>' + esc(talk.title || 'Open Meydan') + '</p><h1>' + T.privT + '</h1>' + T.privBody.map((x) => '<p>' + x + '</p>').join('') + extra + imp + '<a class="b c" href="/">' + T.back + '</a>', sec);
}

module.exports = { create, route, privacy, sameOrigin, hashPassword };
