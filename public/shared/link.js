/* Connection to the room. Live mode talks to the server (fetch + Server-Sent Events).
   Demo mode talks to a room running in the parent page, so the whole thing works without a server. */
(function (g) {
  'use strict';
  var local = null;
  try { if (g.parent && g.parent !== g && g.parent.MeydanLocal) local = g.parent.MeydanLocal; } catch (e) { local = null; }
  if (!local && g.MeydanLocal) local = g.MeydanLocal;

  var ROUTES = {
    join: function (r, b) { return r.join(b.id, b.name, b.look); },
    answer: function (r, b) { return r.answer(b.id, Number(b.slide), b.value); },
    tap: function (r, b) { return r.tap(b.id, Number(b.slide), b.n); },
    team: function (r, b) { return r.pickTeam(b.id, Number(b.slide), Number(b.team)); },
    ask: function (r, b) { return r.ask(b.id, Number(b.slide), b.text); },
    upvote: function (r, b) { return r.upvote(b.id, Number(b.slide), String(b.qid || '')); },
    words: function (r, b) { return r.words(b.id, Number(b.slide), b.words); },
    cmd: function (r, b) { return { ok: r.cmd(String(b.cmd || ''), b.arg) }; }
  };

  function Link(opts) {
    opts = opts || {};
    this.demo = !!local; this.key = opts.key || ''; this.id = opts.id || '';
  }
  Link.prototype.talk = function () {
    if (local) return Promise.resolve(local.room.R.talk);
    return fetch('/api/talk' + (this.key ? '?k=' + encodeURIComponent(this.key) : ''), { cache: 'no-store' }).then(function (r) { return r.json(); });
  };
  Link.prototype.post = function (what, body) {
    if (local) {
      var r = ROUTES[what] ? ROUTES[what](local.room, body) : { ok: false };
      return Promise.resolve(r || { ok: false });
    }
    if (what === 'cmd') body.k = this.key;
    return fetch('/api/' + what, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) })
      .then(function (r) { return r.json().catch(function () { return { ok: false }; }); })
      .catch(function () { return { ok: false, error: 'offline' }; });
  };
  // fn(state) on every change. onStatus(true|false) when the connection comes and goes.
  Link.prototype.watch = function (role, fn, onStatus) {
    if (local) {
      var room = local.room, t = null;
      var push = function () { if (t) return; t = setTimeout(function () { t = null; fn(room.snapshot(role)); }, 60); };
      room.onChange(push); if (role === 'phone' && this.id) room.setOnline(this.id, true);
      fn(room.snapshot(role)); if (onStatus) onStatus(true);
      setInterval(function () { var s = room.snapshot(role); if (s.live && s.live.endsAt && s.now < s.live.endsAt + 1500) fn(s); }, 1000);
      return;
    }
    var q = '/api/events?role=' + role + (this.id ? '&id=' + encodeURIComponent(this.id) : '') + (this.key ? '&k=' + encodeURIComponent(this.key) : '');
    var es = new EventSource(q);
    es.addEventListener('state', function (e) { try { fn(JSON.parse(e.data)); } catch (x) { } });
    es.onopen = function () { if (onStatus) onStatus(true); };
    es.onerror = function () { if (onStatus) onStatus(false); };
  };
  // Demo only: which person on stage is the visitor
  Link.prototype.setMe = function (id) { if (local) { local.me = id; if (local.onMe) local.onMe(id); } };
  Link.prototype.me = function () { return local ? local.me : null; };
  // Asset path inside the talk folder
  Link.prototype.asset = function (src) {
    if (!src || /^(https?:|data:|\/)/.test(src)) return src;
    return local ? (local.assets || 'talks/demo/assets/') + src : '/talk-assets/' + src;
  };
  g.MeydanLink = Link;
})(window);
