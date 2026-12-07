/* Connection to the room. Live mode talks to the server (fetch + Server-Sent Events).
   Demo mode talks to a room running in the parent page, so the whole thing works without a server. */
(function (g) {
  'use strict';
  var local = null;
  try { if (g.parent && g.parent !== g && g.parent.MeydanLocal) local = g.parent.MeydanLocal; } catch (e) { local = null; }
  if (!local && g.MeydanLocal) local = g.MeydanLocal;

  var ROUTES = {
    join: function (r, b) { var x = r.join(b.id, b.name, b.look, { opt: b.opt }); if (x.ok) x.pub = b.id; return x; },
    answer: function (r, b) { return r.answer(b.id, Number(b.slide), b.value); },
    tap: function (r, b) { return r.tap(b.id, Number(b.slide), b.n); },
    team: function (r, b) { return r.pickTeam(b.id, Number(b.slide), Number(b.team)); },
    ask: function (r, b) { return r.ask(b.id, Number(b.slide), b.text); },
    upvote: function (r, b) { return r.upvote(b.id, Number(b.slide), String(b.qid || '')); },
    words: function (r, b) { return r.words(b.id, Number(b.slide), b.words); },
    done: function (r, b) { return r.done(b.id, Number(b.slide)); },
    emote: function (r, b) { return r.emote(b.id, String(b.k || '')); },
    opt: function (r, b) { return r.setOpt(b.id, b.opt !== false); },
    cmd: function (r, b) {
      if (b.cmd === 'bots') { if (local.crowd) { if (Number(b.arg) > 0) for (var i = 0; i < Number(b.arg); i++) local.crowd.add(); else local.crowd.remove(); } return { ok: true }; }
      return { ok: r.cmd(String(b.cmd || ''), b.arg) };
    }
  };

  function Link(opts) {
    opts = opts || {};
    this.demo = !!local; this.key = opts.key || ''; this.id = opts.id || ''; this.full = !!opts.full;
  }
  Link.prototype.talk = function () {
    if (local) { var C = g.MeydanCore || local.Core; return Promise.resolve(this.full || !C ? local.room.R.talk : C.publicTalk(local.room.R.talk)); }
    return fetch('/api/talk' + (this.key ? '?k=' + encodeURIComponent(this.key) : ''), { cache: 'no-store', credentials: 'same-origin' }).then(function (r) { return r.json(); });
  };
  Link.prototype.whoami = function () {
    if (local) return Promise.resolve({ admin: true, demo: true });
    return fetch('/api/whoami' + (this.key ? '?k=' + encodeURIComponent(this.key) : ''), { cache: 'no-store', credentials: 'same-origin' }).then(function (r) { return r.json(); }).catch(function () { return { admin: false }; });
  };
  Link.prototype.me = function (id) {
    if (local) return Promise.resolve(null);
    return fetch('/api/me?id=' + encodeURIComponent(id), { cache: 'no-store' }).then(function (r) { return r.json().then(function (j) { j.status = r.status; return j; }); }).catch(function () { return null; });
  };
  Link.prototype.post = function (what, body) {
    if (local) {
      var r = ROUTES[what] ? ROUTES[what](local.room, body) : { ok: false };
      return Promise.resolve(r || { ok: false });
    }
    if (what === 'cmd' && this.key) body.k = this.key;
    return fetch('/api/' + what, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }).then(function (j) { if (r.status === 403 && !j.error) j.error = 'key'; return j; }); })
      .catch(function () { return { ok: false, error: 'offline' }; });
  };
  // fn(state) on every change. onStatus(true|false) when the connection comes and goes. on.removed() when this phone was removed.
  Link.prototype.watch = function (role, fn, onStatus, on) {
    on = on || {};
    if (local) {
      var room = local.room, t = null;
      var push = function () { if (t) return; t = setTimeout(function () { t = null; fn(room.snapshot(role)); }, 60); };
      room.onChange(push); if (role === 'phone' && this.id) room.setOnline(this.id, true);
      fn(room.snapshot(role)); if (onStatus) onStatus(true);
      setInterval(function () { var s = room.snapshot(role); if (s.live && s.live.endsAt && s.now < s.live.endsAt + 1500) fn(s); }, 1000);
      return;
    }
    var self = this, es = null, last = Date.now(), extra = role === 'stage' && this.control ? '&control=1' : '';
    var q = '/api/events?role=' + role + (this.id ? '&id=' + encodeURIComponent(this.id) : '') + (this.key ? '&k=' + encodeURIComponent(this.key) : '') + extra;
    function connect() {
      if (es) try { es.close(); } catch (e) { }
      es = new EventSource(q, { withCredentials: true }); last = Date.now();
      es.addEventListener('state', function (e) { last = Date.now(); try { fn(JSON.parse(e.data)); } catch (x) { } });
      es.addEventListener('removed', function () { if (on.removed) on.removed(); });
      es.onmessage = function () { last = Date.now(); };
      es.onopen = function () { last = Date.now(); if (onStatus) onStatus(true); };
      es.onerror = function () { if (onStatus) onStatus(false); if (es.readyState === 2) setTimeout(connect, 2500); };
    }
    connect();
    // Self-healing: the server pings every 20 s. Silence for 50 s means a dead line, even if the browser has not noticed.
    setInterval(function () { if (Date.now() - last > 50000) { if (onStatus) onStatus(false); connect(); } }, 10000);
    document.addEventListener('visibilitychange', function () { if (!document.hidden && Date.now() - last > 25000) connect(); });
    self.reconnect = connect;
  };
  // Demo only: which person on stage is the visitor
  Link.prototype.setMe = function (id) { if (local) { local.me = id; if (local.onMe) local.onMe(id); } };
  Link.prototype.meId = function () { return local ? local.me : null; };
  // Asset path inside the talk folder
  Link.prototype.asset = function (src) {
    if (!src || /^(https?:|data:|\/)/.test(src)) return src;
    return local ? (local.assets || 'talks/demo/assets/') + src : '/talk-assets/' + src;
  };
  g.MeydanLink = Link;
})(window);
