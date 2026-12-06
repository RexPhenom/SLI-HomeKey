/* Client portal greeting banner: a construction scene that follows the time of day */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var MOODS = {
    morning: { a: "#5e7fb8", b: "#ffd2a1", sun: "#ffb774", night: false, line: "Site briefing done, materials checked, crews on the way up.", tag: "Sunrise on site" },
    afternoon: { a: "#3f9bee", b: "#e3f3ff", sun: "#fff3c4", night: false, line: "Walls, roofs and finishes moving at full pace.", tag: "Work in full swing" },
    evening: { a: "#46306e", b: "#f08a5d", sun: "#ffc08a", night: false, line: "Crews wrap up, the site is cleared and today's photos are on their way.", tag: "Golden hour" },
    night: { a: "#070f2c", b: "#1a3470", sun: "#eef3ff", night: true, line: "The site is secured and the watchman is on duty. Rest well.", tag: "Site secured" }
  };
  function partOf(h) { return h < 12 ? "morning" : h < 17 ? "afternoon" : h < 21 ? "evening" : "night"; }
  function scene(m, k) {
    var stars = m.night ? '<g fill="#fff" opacity=".85"><circle data-an="tw" cx="40" cy="22" r="1.3"/><circle data-an="tw" cx="110" cy="40" r="1"/><circle data-an="tw" cx="170" cy="16" r="1.2"/><circle data-an="tw" cx="250" cy="34" r="1"/><circle data-an="tw" cx="330" cy="20" r="1.3"/><circle data-an="tw" cx="380" cy="50" r="1"/><circle data-an="tw" cx="70" cy="62" r=".9"/></g>' : "";
    var orb = m.night ? '<circle cx="340" cy="40" r="14" fill="#eef3ff"/><circle cx="346" cy="36" r="12" fill="#1a3470"/>' : '<g data-an="sun"><circle cx="340" cy="' + (k === "evening" ? 92 : k === "morning" ? 84 : 36) + '" r="34" fill="' + m.sun + '" opacity=".3"/><circle cx="340" cy="' + (k === "evening" ? 92 : k === "morning" ? 84 : 36) + '" r="17" fill="' + m.sun + '"/></g>';
    var clouds = m.night ? "" : '<g data-an="cloud" fill="#fff" opacity=".8"><ellipse cx="90" cy="34" rx="26" ry="8"/><ellipse cx="108" cy="29" rx="16" ry="8"/></g><g data-an="cloud2" fill="#fff" opacity=".65"><ellipse cx="240" cy="52" rx="22" ry="6"/><ellipse cx="254" cy="48" rx="13" ry="6"/></g>';
    var lamp = m.night || k === "evening" ? '<g><circle data-an="blink" cx="110" cy="40" r="3" fill="#ff4d4d"/><path d="M60 118 L40 150 L80 150Z" fill="#ffe9a8" opacity=".25"/><circle cx="60" cy="116" r="3" fill="#ffe9a8"/></g>' : "";
    var worker = m.night
      ? '<g transform="translate(300,132)"><rect x="-5" y="8" width="10" height="20" rx="2" fill="#26323f"/><circle cx="0" cy="3" r="5" fill="#c58c5e"/><path d="M-6 0 Q0 -8 6 0Z" fill="#f2c230"/><g data-an="lantern" style="transform-origin:8px 12px"><line x1="8" y1="12" x2="14" y2="22" stroke="#555"/><circle cx="14" cy="24" r="4" fill="#ffd36a"/><circle cx="14" cy="24" r="10" fill="#ffd36a" opacity=".25"/></g></g>'
      : '<g transform="translate(300,132)"><rect x="-5" y="8" width="10" height="20" rx="2" fill="#e0683a"/><circle cx="0" cy="3" r="5" fill="#c58c5e"/><path d="M-6 0 Q0 -8 6 0Z" fill="#f2c230"/><g data-an="hammer" style="transform-origin:5px 14px"><rect x="5" y="4" width="3" height="16" fill="#8a5a2b"/><rect x="2" y="2" width="9" height="5" fill="#777"/></g></g>';
    return '<svg viewBox="0 0 400 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="gk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + m.a + '"/><stop offset="1" stop-color="' + m.b + '"/></linearGradient><linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".4"/></linearGradient></defs>' +
      '<rect width="400" height="170" fill="url(#gk)"/>' + stars + orb + clouds +
      '<rect y="146" width="400" height="24" fill="#5a4630"/><rect y="146" width="400" height="4" fill="#7a6044"/>' +
      '<g fill="#8b99a8" opacity=".55"><rect x="0" y="110" width="30" height="36"/><rect x="34" y="96" width="22" height="50"/><rect x="60" y="116" width="26" height="30"/></g>' +
      '<g transform="translate(150,0)"><rect x="40" y="30" width="5" height="116" fill="#f2c230"/><g stroke="#c99a12" stroke-width="1"><path d="M40 146 L45 130 L40 114 L45 98 L40 82 L45 66 L40 50 L45 34"/></g>' +
      '<g data-an="crane" style="transform-origin:42px 32px"><rect x="-30" y="28" width="120" height="5" fill="#f2c230"/><rect x="62" y="22" width="14" height="8" fill="#555"/><line x1="-10" y1="33" x2="-10" y2="70" stroke="#222"/><rect x="-18" y="70" width="16" height="9" fill="#d65a2b"/></g></g>' +
      '<g transform="translate(250,100)"><rect width="70" height="46" fill="#c98b63"/><g stroke="#a86d49" stroke-width="1"><path d="M0 12H70M0 24H70M0 36H70"/></g><rect x="0" y="-10" width="70" height="10" fill="#d9d2c4"/><path d="M-6 -10 L35 -34 L76 -10Z" fill="#8f2d2d"/></g>' +
      '<g transform="translate(40,128)"><circle data-an="spin" cx="12" cy="10" r="12" fill="#e0683a" style="transform-origin:12px 10px"/><rect x="2" y="16" width="20" height="4" fill="#444"/></g>' +
      lamp + worker +
      '<g data-an="barrow"><rect x="170" y="136" width="18" height="8" fill="#555"/><circle cx="192" cy="146" r="4" fill="#222"/></g>' +
      '<rect y="110" width="400" height="60" fill="url(#gg)"/></svg>';
  }
  function play(box) {
    var an = function (sel, kf, o) { var e = box.querySelectorAll(sel); for (var i = 0; i < e.length; i++) { e[i].style.transformBox = e[i].style.transformOrigin ? "" : "fill-box"; try { e[i].animate(kf, o); } catch (x) {} } };
    an('[data-an=sun]', [{ transform: "translateY(10px)" }, { transform: "translateY(0)" }], { duration: 9000, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
    an('[data-an=cloud]', [{ transform: "translateX(-30px)" }, { transform: "translateX(260px)" }], { duration: 70000, iterations: Infinity });
    an('[data-an=cloud2]', [{ transform: "translateX(-60px)" }, { transform: "translateX(160px)" }], { duration: 90000, iterations: Infinity });
    an('[data-an=crane]', [{ transform: "rotate(-3deg)" }, { transform: "rotate(3deg)" }], { duration: 7000, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
    an('[data-an=hammer]', [{ transform: "rotate(-35deg)" }, { transform: "rotate(25deg)", offset: .35 }, { transform: "rotate(-35deg)" }], { duration: 1500, iterations: Infinity, easing: "cubic-bezier(.5,0,.8,.6)" });
    an('[data-an=lantern]', [{ transform: "rotate(-9deg)" }, { transform: "rotate(9deg)" }], { duration: 2400, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
    an('[data-an=spin]', [{ transform: "rotate(0)" }, { transform: "rotate(360deg)" }], { duration: 3600, iterations: Infinity, easing: "linear" });
    an('[data-an=barrow]', [{ transform: "translateX(0)" }, { transform: "translateX(60px)" }], { duration: 9000, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
    an('[data-an=blink]', [{ opacity: 1 }, { opacity: .1 }], { duration: 1400, iterations: Infinity, easing: "steps(1)" });
    an('[data-an=tw]', [{ opacity: .9 }, { opacity: .25 }], { duration: 2600, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
  }
  window.hkGreet = function (hour) {
    var k = partOf(hour == null ? new Date().getHours() : hour), m = MOODS[k], old = document.getElementById("greetBanner");
    if (old) old.remove();
    var ph = document.querySelector(".ph"); if (!ph) return k;
    var box = document.createElement("div"); box.id = "greetBanner"; box.className = "greet greet-" + k;
    box.innerHTML = scene(m, k) + '<div class="greet-txt"><span class="greet-tag"></span><p></p></div>';
    box.querySelector(".greet-tag").textContent = m.tag; box.querySelector("p").textContent = m.line;
    ph.parentNode.insertBefore(box, ph.nextSibling); play(box); return k;
  };
  /* real figures from the client's own account, drawn as a strip on the banner */
  window.hkGreetStats = function (items, line) {
    var box = document.getElementById("greetBanner"); if (!box) return;
    var old = box.querySelector(".greet-stats"); if (old) old.remove();
    if (line) box.querySelector("p").textContent = line;
    if (!items || !items.length) return;
    var row = document.createElement("div"); row.className = "greet-stats";
    items.forEach(function (it) { var d = document.createElement("div"), b = document.createElement("b"), sp = document.createElement("span"); b.textContent = it[0]; sp.textContent = it[1]; d.appendChild(b); d.appendChild(sp); row.appendChild(d); });
    box.querySelector(".greet-txt").appendChild(row);
  };
})();
