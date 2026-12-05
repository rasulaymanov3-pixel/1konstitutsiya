/* KONSTITUTSIYA 2026 — BY AYMANOV */
(function () {
  "use strict";

  /* ===== НАСТРОЙКИ ===== */
  var SCREEN_SECONDS = 60;      // длительность одного экрана, секунд
  var FADE_OUT_MS = 1200;       // затемнение уходящего экрана
  var INTRO_READY_MS = 5600;    // через сколько появляется кнопка «НАЧАТЬ ВЫСТАВКУ»
  var INTRO_LEAVE_MS = 2000;    // длительность ухода заставки
  /* для проверки: index.html?sec=5 */
  var q = /[?&]sec=(\d+(\.\d+)?)/.exec(location.search);
  if (q) SCREEN_SECONDS = parseFloat(q[1]);

  var stage = document.getElementById("stage");
  var screens = Array.prototype.slice.call(document.querySelectorAll(".screen"));
  var ticks = Array.prototype.slice.call(document.querySelectorAll(".tick"));
  var intro = document.getElementById("intro");
  var btn = document.getElementById("startBtn");
  var sign = document.getElementById("sign");
  var pauseEl = document.getElementById("pause");
  var hint = document.getElementById("fshint");
  var N = screens.length;

  var started = false, introOpen = true; // состояние только в памяти
  var cur = -1, target = 0, startedAt = 0, paused = false, pausedAt = 0, switching = false;
  var timers = [];
  window.__expo = { log: [] };           // служебный журнал для проверки

  document.body.classList.add("intro-on");
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register("sw.js").catch(function () {});

  /* ===== масштабирование 16:9 ===== */
  function fit() {
    var w = window.innerWidth, h = window.innerHeight;
    stage.style.setProperty("--k", Math.min(w / 1920, h / 1080));
  }
  window.addEventListener("resize", fit);
  document.addEventListener("fullscreenchange", fit);
  document.addEventListener("webkitfullscreenchange", fit);
  fit();

  /* ===== полноэкранный режим ===== */
  function isFs() { return !!(document.fullscreenElement || document.webkitFullscreenElement); }
  function reqFs() {
    var el = document.documentElement;
    var f = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen;
    if (!f) return null;
    try {
      var p = f.call(el, { navigationUI: "hide" });
      if (p && p.catch) p.catch(function () {});
      return p;
    } catch (e) { return null; }
  }
  function toggleFs() {
    if (isFs()) {
      var x = document.exitFullscreen || document.webkitExitFullscreen;
      if (x) x.call(document);
    } else reqFs();
  }
  function showHintIfNeeded() {
    setTimeout(function () {
      if (!isFs()) {
        hint.classList.add("on");
        setTimeout(function () { hint.classList.remove("on"); }, 12000);
      }
    }, 900);
  }

  /* ===== удержание экрана включённым ===== */
  function wake() {
    try { if (navigator.wakeLock) navigator.wakeLock.request("screen").catch(function () {}); } catch (e) {}
  }
  document.addEventListener("visibilitychange", function () { if (started && !document.hidden) wake(); });

  /* ===== заставка ===== */
  setTimeout(function () { btn.classList.add("ready"); }, INTRO_READY_MS);

  // клавиатура и случайные касания не пропускают заставку
  document.addEventListener("keydown", function (e) {
    if (introOpen) { e.preventDefault(); e.stopPropagation(); return; }
    onKey(e);
  }, true);
  intro.addEventListener("contextmenu", function (e) { e.preventDefault(); });

  btn.addEventListener("click", function (e) {
    if (!introOpen || started || !btn.classList.contains("ready")) return;
    if (e.detail === 0) return;          // клик «с клавиатуры» не считается
    started = true;
    reqFs();                              // строго внутри пользовательского действия
    showHintIfNeeded();
    wake();
    intro.classList.add("leaving");
    setTimeout(function () { intro.classList.add("gone"); }, 900);
    setTimeout(function () {
      introOpen = false;
      document.body.classList.remove("intro-on");
      if (intro.parentNode) intro.parentNode.removeChild(intro);
      show(0);
    }, INTRO_LEAVE_MS + 300);
  });

  /* ===== показ экранов ===== */
  function clearTimers() { timers.forEach(clearTimeout); timers = []; }

  function activate(i) {
    cur = i;
    screens.forEach(function (s, k) { s.classList.toggle("active", k === i); });
    startedAt = performance.now();
    if (paused) pausedAt = startedAt;
    switching = false;
    sign.classList.toggle("big", i === 0 || i === N - 1);
    ticks.forEach(function (t, k) {
      t.classList.toggle("done", k < i);
      t.querySelector("i").style.setProperty("--p", k < i ? 1 : 0);
    });
    runCounters(screens[i]);
    window.__expo.log.push({ i: i, t: Date.now() });
  }

  function show(i, instant) {
    i = (i + N) % N;
    target = i;
    clearTimers();
    if (cur < 0 || instant) { activate(i); return; }
    switching = true;
    screens[cur].classList.remove("active");     // уходящий гаснет FADE_OUT_MS
    timers.push(setTimeout(function () { activate(i); }, FADE_OUT_MS));
  }

  function next() { show(target + 1); }
  function prev() { show(target - 1); }

  /* главный цикл по реальному времени: каждый экран ровно SCREEN_SECONDS между включениями */
  setInterval(function () {
    if (!started || introOpen || cur < 0 || paused || switching) return;
    var el = performance.now() - startedAt;
    var total = SCREEN_SECONDS * 1000;
    var p = Math.min(1, el / total);
    ticks[cur].querySelector("i").style.setProperty("--p", p.toFixed(4));
    if (el >= total - FADE_OUT_MS) {
      // вызываем переход заранее, чтобы полный период (затемнение + показ) = SCREEN_SECONDS
      switching = true;
      var nextI = (cur + 1) % N;
      screens[cur].classList.remove("active");
      clearTimers();
      var wait = Math.max(0, total - el);
      timers.push(setTimeout(function () { activate(nextI); }, wait));
    }
  }, 100);

  /* ===== счётчики экрана 04 ===== */
  var rafId = 0;
  function runCounters(scr) {
    var els = scr.querySelectorAll("[data-count]");
    if (!els.length) return;
    cancelAnimationFrame(rafId);
    var t0 = performance.now() + 3000, dur = 2600;
    els.forEach(function (e) { e.textContent = "0"; });
    (function step(now) {
      var t = Math.max(0, Math.min(1, (now - t0) / dur));
      var k = 1 - Math.pow(1 - t, 3);
      els.forEach(function (e) { e.textContent = Math.round(parseFloat(e.getAttribute("data-count")) * k); });
      if (t < 1 && scr.classList.contains("active")) rafId = requestAnimationFrame(step);
      else els.forEach(function (e) { e.textContent = e.getAttribute("data-count"); });
    })(performance.now());
  }

  /* ===== управление ===== */
  function setPause(on) {
    if (on === paused) return;
    if (on) { paused = true; pausedAt = performance.now(); }
    else { startedAt += performance.now() - pausedAt; paused = false; }
    pauseEl.classList.toggle("on", paused);
  }
  function onKey(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    switch (e.key) {
      case "ArrowRight": case "PageDown": case "n": case "N": e.preventDefault(); next(); break;
      case "ArrowLeft": case "PageUp": case "p": case "P": e.preventDefault(); prev(); break;
      case " ": case "k": case "K": e.preventDefault(); setPause(!paused); break;
      case "Home": e.preventDefault(); show(0); break;
      case "End": e.preventDefault(); show(N - 1); break;
      case "f": case "F": e.preventDefault(); toggleFs(); break;
    }
  }
  ticks.forEach(function (t) {
    t.addEventListener("click", function () { if (!introOpen) show(parseInt(t.getAttribute("data-go"), 10)); });
  });

  /* если полноэкранный режим сброшен — любое касание/клик возвращает его */
  document.addEventListener("click", function (e) {
    if (started && !introOpen && !isFs() && !(e.target.closest && e.target.closest(".tick"))) reqFs();
  });

  /* курсор скрывается при бездействии */
  var idleT;
  function wakeCursor() {
    document.body.classList.remove("idle");
    clearTimeout(idleT);
    idleT = setTimeout(function () { document.body.classList.add("idle"); }, 3000);
  }
  ["mousemove", "mousedown", "touchstart"].forEach(function (ev) { document.addEventListener(ev, wakeCursor, { passive: true }); });
  wakeCursor();
})();
