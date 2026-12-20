/* The Lafandar: connects the store page to its own Firebase database.
   It gives the page the same small interface it had on claude.ai (window.claude.use),
   and adds automatic visit tracking and order saving (window.LF). */
(function () {
  var cfg = window.LF_FIREBASE;
  if (!cfg || !cfg.apiKey || !window.firebase) return; // no config yet: the shop still works, nothing is saved

  firebase.initializeApp(cfg);
  var fs = firebase.firestore(), auth = firebase.auth();
  if (cfg.emu) { fs.useEmulator('127.0.0.1', 8080); auth.useEmulator('http://127.0.0.1:9099'); }
  try { if (cfg.measurementId && firebase.analytics) firebase.analytics(); } catch (e) {}

  var rnd = function (n) { var a = new Uint8Array(n); crypto.getRandomValues(a); return Array.from(a, function (x) { return (x % 36).toString(36); }).join(''); };
  var ls = function (k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} };
  var ss = function (k, v) { try { if (v === undefined) return sessionStorage.getItem(k); sessionStorage.setItem(k, v); } catch (e) {} };

  /* ---------- owner sign-in ---------- */
  var authReady = new Promise(function (r) { var u = auth.onAuthStateChanged(function (x) { u(); r(x); }); });
  var ownP = null;
  function isOwner() {
    if (ownP) return ownP;
    ownP = authReady.then(function (u) {
      if (!u) return false;
      var ref = fs.doc('admin/owner');
      return ref.get().then(function (d) {
        if (d.exists) return d.data().uid === u.uid;
        // first sign-in on a new store: this account becomes the owner, and the catalogue is copied in
        return ref.set({ uid: u.uid, at: Date.now() }).then(seed).then(function () { return true; });
      }).catch(function () { return false; });
    });
    return ownP;
  }
  function seed() {
    return fetch('seed.json').then(function (r) { return r.json(); }).then(function (S) {
      var b = fs.batch(), n = 0;
      Object.keys(S).forEach(function (c) { Object.keys(S[c]).forEach(function (id) { b.set(fs.doc(c + '/' + id), S[c][id]); n++; }); });
      return n ? b.commit() : null;
    }).catch(function () {});
  }

  /* ---------- pictures: kept inside the database (free plan has no file storage) ---------- */
  var toData = function (f) { return new Promise(function (r, j) { var x = new FileReader(); x.onload = function () { r(x.result); }; x.onerror = j; x.readAsDataURL(f); }); };
  var AS = {
    upload: function (f) {
      if (f.size > 700000) return Promise.reject({ code: 'too_big' });
      return toData(f).then(function (u) { return { id: u }; });
    },
    'delete': function () { return Promise.resolve(); }
  };

  var DB = {
    doc: function (p) { return fs.doc(p); },
    collection: function (k) {
      // also report when the server confirms an empty or unchanged collection, as the claude.ai database did
      var c = fs.collection(k), o = c.onSnapshot.bind(c);
      c.onSnapshot = function (a, e) { return typeof a === 'function' ? o({ includeMetadataChanges: true }, a, e) : o.apply(null, arguments); };
      return c;
    }
  };

  window.claude = {
    hot: null,
    use: function (n) {
      if (n === 'user') return Promise.resolve({ canEdit: isOwner });
      if (n === 'db') return Promise.resolve(DB);
      if (n === 'assets') return isOwner().then(function (o) { if (!o) throw 0; return AS; });
      return Promise.reject(0);
    }
  };

  /* ---------- visit tracking (every visitor, automatic) ---------- */
  var vid = ls('laf-vid'); if (!vid) { vid = rnd(14); ls('laf-vid', vid); }
  var sid = ss('laf-sid'), key = ss('laf-sk');
  if (!sid) { sid = Date.now().toString(36) + rnd(8); key = rnd(20); ss('laf-sid', sid); ss('laf-sk', key); ss('laf-st', String(Date.now())); }
  var t0 = +ss('laf-st') || Date.now();
  var V = null; try { V = JSON.parse(ss('laf-sv') || 'null'); } catch (e) {}
  if (!V) {
    var rh = ''; try { rh = new URL(document.referrer).hostname; } catch (e) {}
    V = { k: key, vid: vid, t0: t0, t1: t0, dur: 0, src: '', first: '', dev: '', v: 1, rf: rh.slice(0, 60), land: (location.hash || '#top').slice(0, 60), lang: (navigator.language || '').slice(0, 12), w: Math.min(9999, screen.width || 0), who: '', ev: [], n: 0, last: '', adds: 0, co: false, ord: '' };
  }
  var busy = false, again = false, tm = 0, owner = true, known = false;
  // the owner's own browsing, and anyone looking at the dashboard page, is not counted
  isOwner().then(function (o) { owner = o; known = true; if (!o && V.n) later(); });
  function keep() { try { ss('laf-sv', JSON.stringify(V)); } catch (e) {} }
  function flush() {
    clearTimeout(tm); tm = 0;
    if (!known || owner || location.hash === '#dashboard' || V.land === '#dashboard') return;
    if (busy) { again = true; return; }
    busy = true;
    V.t1 = Date.now(); V.dur = Math.round((V.t1 - V.t0) / 1000);
    fs.doc('visits/' + sid).set(V).catch(function () {}).then(function () { busy = false; if (again) { again = false; later(); } });
  }
  function later() { if (!tm) tm = setTimeout(flush, 4000); }
  function who() { try { var p = JSON.parse(ls('laf-prof') || '{}'); var n = [p.name, p.tel].filter(Boolean).join(', '); return n.slice(0, 80); } catch (e) { return ''; } }

  window.LF = {
    start: function (j) {
      j = j || {};
      V.src = String(j.ls || j.s || 'Direct').slice(0, 40); V.first = String(j.s || '').slice(0, 40);
      V.dev = String(j.d || '').slice(0, 30); V.v = +j.v || 1; V.who = who();
      keep();
      // wait a moment so the owner check finishes before the first save
      isOwner().then(function () { setTimeout(flush, 1500); });
    },
    ev: function (l) {
      l = String(l || '').slice(0, 70); if (!l) return;
      V.ev.push(Math.round((Date.now() - V.t0) / 1000) + '|' + l); if (V.ev.length > 80) V.ev = V.ev.slice(-80);
      V.n++; V.last = l;
      if (/^Added /.test(l)) V.adds++;
      if (l === 'Checkout') V.co = true;
      keep(); later();
    },
    order: function (x, cust) {
      if (!x || !x.r) return Promise.resolve(false);
      V.ord = String(x.r); V.who = String((cust && cust.name) || V.who || '').slice(0, 80); keep(); flush();
      if (owner) return Promise.resolve(false);
      return fs.doc('orders/' + x.r).set({ xj: JSON.stringify(x).slice(0, 20000), cust: cust || {}, sid: sid, at: Date.now() }).then(function () { return true; }, function () { return false; });
    },
    signIn: function () {
      var p = new firebase.auth.GoogleAuthProvider();
      return auth.signInWithPopup(p).then(function () { location.reload(); }, function (e) {
        if (e && /popup/.test(e.code || '')) return auth.signInWithRedirect(p);
        throw e;
      });
    },
    signOut: function () { return auth.signOut().then(function () { location.reload(); }); },
    who: function () { return authReady.then(function (u) { return u ? (u.email || u.displayName || 'Signed in') : ''; }); }
  };

  document.addEventListener('visibilitychange', function () { if (document.hidden) flush(); });
  addEventListener('pagehide', flush);
  // keep time on site fresh while the page is open
  setInterval(function () { if (!document.hidden) flush(); }, 60000);
})();
