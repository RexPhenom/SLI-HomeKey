/* Day and night theme: remembers the choice, otherwise follows the phone's setting */
(function () {
  "use strict";
  var KEY = "hk_theme", root = document.documentElement;
  function saved() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }
  function prefer() { return saved() || (window.matchMedia && matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark"); }
  function apply(t) {
    root.setAttribute("data-theme", t);
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute("content", t === "light" ? "#f4f6fb" : "#050914");
    var b = document.getElementById("themeBtn");
    if (b) { b.setAttribute("aria-label", t === "light" ? "Switch to night mode" : "Switch to day mode"); b.setAttribute("aria-pressed", t === "light" ? "true" : "false"); b.title = t === "light" ? "Night mode" : "Day mode"; }
  }
  apply(prefer());
  var SUN = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.6M12 18.9v2.6M2.5 12h2.6M18.9 12h2.6M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/></svg>';
  var MOON = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"/></svg>';
  function mount() {
    if (document.getElementById("themeBtn")) return;
    var host = document.querySelector(".site-header .wrap, .topbar, header .wrap"); if (!host) return;
    var b = document.createElement("button"); b.id = "themeBtn"; b.type = "button"; b.className = "theme-btn";
    b.innerHTML = '<span class="ic-sun">' + SUN + '</span><span class="ic-moon">' + MOON + "</span>";
    b.onclick = function () { var n = root.getAttribute("data-theme") === "light" ? "dark" : "light"; try { localStorage.setItem(KEY, n); } catch (e) {} apply(n); };
    var tog = document.getElementById("navToggle"); if (tog && tog.parentNode === host) host.insertBefore(b, tog); else host.appendChild(b);
    apply(root.getAttribute("data-theme"));
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", mount); else mount();
})();
