/* Client portal greeting banner: a construction scene that follows the time of day */
(function () {
  "use strict";
  var NS = "http://www.w3.org/2000/svg";
  var MOODS = {
    morning: { a: "#5e7fb8", b: "#ffd2a1", sun: "#ffb774", night: false, line: "Crews arrive, the foreman briefs the team and materials are checked.", tag: "Sunrise on site" },
    afternoon: { a: "#3f9bee", b: "#e3f3ff", sun: "#fff3c4", night: false, line: "Masons, carpenters and roofers are at work across the site.", tag: "Work in full swing" },
    evening: { a: "#46306e", b: "#f08a5d", sun: "#ffc08a", night: false, line: "The crew packs up, sweeps the site and heads home.", tag: "Golden hour" },
    night: { a: "#070f2c", b: "#1a3470", sun: "#eef3ff", night: true, line: "The site is locked down and the watchman is on patrol. Rest well.", tag: "Site secured" }
  };
  function partOf(h) { return h < 12 ? "morning" : h < 17 ? "afternoon" : h < 21 ? "evening" : "night"; }
  /* a site worker: feet at (x,y). arm is the working arm drawn from the shoulder; walk makes the whole worker move */
  function man(x, y, shirt, o) {
    o = o || {};
    var legs = '<rect data-an="leg" x="-3.5" y="-10" width="3" height="10" fill="#2b3340"/><rect data-an="leg2" x="0.5" y="-10" width="3" height="10" fill="#2b3340"/>';
    var arm = o.arm || '<rect x="-7" y="-21" width="3" height="10" fill="' + shirt + '"/><rect x="4" y="-21" width="3" height="10" fill="' + shirt + '"/>';
    var body = legs + '<rect x="-5" y="-22" width="10" height="12" rx="2" fill="' + shirt + '"/><rect x="-5" y="-14" width="10" height="2" fill="#f2c230" opacity=".8"/><circle cx="0" cy="-27" r="4.3" fill="#a86f48"/><path d="M-5.2 -28 Q0 -35 5.2 -28Z" fill="' + (o.helm || "#f2c230") + '"/><rect x="-6" y="-28.5" width="12" height="1.6" fill="' + (o.helm || "#f2c230") + '"/>' + arm + (o.extra || "");
    var inner = o.walk ? '<g data-an="bob">' + body + '</g>' : body;
    return '<g transform="translate(' + x + ',' + y + ')"><g' + (o.walk ? ' data-an="walk" data-dx="' + o.walk + '" data-dur="' + (o.dur || 9000) + '"' : "") + '>' + inner + '</g></g>';
  }
  var hammerArm = function (c) { return '<g data-an="hammer" style="transform-origin:0px -21px"><rect x="2" y="-21" width="3" height="10" fill="' + c + '"/><rect x="4" y="-12" width="2" height="12" fill="#8a5a2b"/><rect x="1.5" y="-14" width="8" height="4" fill="#777"/></g><rect x="-7" y="-21" width="3" height="10" fill="' + c + '"/>'; };
  var sawArm = function (c) { return '<g data-an="saw"><rect x="2" y="-20" width="3" height="9" fill="' + c + '"/><rect x="3" y="-14" width="16" height="3" fill="#b9c2cc"/></g><rect x="-7" y="-21" width="3" height="10" fill="' + c + '"/>'; };
  var broomArm = function (c) { return '<g data-an="sweep" style="transform-origin:0px -21px"><rect x="3" y="-21" width="3" height="9" fill="' + c + '"/><rect x="5" y="-14" width="2" height="14" fill="#8a5a2b"/><path d="M2 0 L10 0 L8 -3 L4 -3Z" fill="#d9b266"/></g><rect x="-7" y="-21" width="3" height="10" fill="' + c + '"/>'; };
  var clipArm = function (c) { return '<rect x="-7" y="-21" width="3" height="10" fill="' + c + '"/><g data-an="note"><rect x="3" y="-21" width="3" height="9" fill="' + c + '"/><rect x="5" y="-19" width="8" height="10" fill="#fff"/><rect x="5" y="-19" width="8" height="2" fill="#333"/></g>'; };
  var waveArm = function (c) { return '<rect x="-7" y="-21" width="3" height="10" fill="' + c + '"/><g data-an="wave" style="transform-origin:5px -21px"><rect x="4" y="-31" width="3" height="11" fill="' + c + '"/></g>'; };
  var blockArm = function (c) { return '<rect x="-7" y="-21" width="3" height="10" fill="' + c + '"/><rect x="4" y="-17" width="3" height="8" fill="' + c + '"/><rect x="2" y="-24" width="11" height="7" fill="#b9805a"/>'; };
  var sackArm = function (c) { return '<rect x="-7" y="-21" width="3" height="10" fill="' + c + '"/><rect x="2" y="-20" width="9" height="12" rx="2" fill="#d8c9a3"/>'; };
  var lanternArm = function () { return '<rect x="-7" y="-21" width="3" height="10" fill="#26323f"/><g data-an="lantern" style="transform-origin:5px -20px"><rect x="4" y="-21" width="3" height="8" fill="#26323f"/><line x1="8" y1="-14" x2="8" y2="-9" stroke="#555"/><circle cx="8" cy="-7" r="3.2" fill="#ffd36a"/><circle cx="8" cy="-7" r="11" fill="#ffd36a" opacity=".22"/></g>'; };
  function scene(m, k) {
    var stars = m.night ? '<g fill="#fff" opacity=".85"><circle data-an="tw" cx="40" cy="22" r="1.3"/><circle data-an="tw" cx="110" cy="40" r="1"/><circle data-an="tw" cx="170" cy="16" r="1.2"/><circle data-an="tw" cx="250" cy="34" r="1"/><circle data-an="tw" cx="330" cy="20" r="1.3"/><circle data-an="tw" cx="380" cy="50" r="1"/><circle data-an="tw" cx="70" cy="62" r=".9"/></g>' : "";
    var sy = k === "evening" ? 92 : k === "morning" ? 84 : 36;
    var orb = m.night ? '<circle cx="340" cy="40" r="14" fill="#eef3ff"/><circle cx="346" cy="36" r="12" fill="#1a3470"/>' : '<g data-an="sun"><circle cx="340" cy="' + sy + '" r="34" fill="' + m.sun + '" opacity=".3"/><circle cx="340" cy="' + sy + '" r="17" fill="' + m.sun + '"/></g>';
    var clouds = m.night ? "" : '<g data-an="cloud" fill="#fff" opacity=".8"><ellipse cx="90" cy="34" rx="26" ry="8"/><ellipse cx="108" cy="29" rx="16" ry="8"/></g><g data-an="cloud2" fill="#fff" opacity=".65"><ellipse cx="240" cy="52" rx="22" ry="6"/><ellipse cx="254" cy="48" rx="13" ry="6"/></g>';
    var house = '<g transform="translate(262,92)"><rect width="76" height="54" fill="#c98b63"/><g stroke="#a86d49" stroke-width="1"><path d="M0 9H76M0 18H76M0 27H76M0 36H76M0 45H76"/></g><rect x="14" y="26" width="14" height="20" fill="#3a2a1f"/><rect x="46" y="22" width="16" height="14" fill="#8fc0e8" opacity=".8"/><rect x="0" y="-8" width="76" height="8" fill="#d9d2c4"/><g stroke="#8a6a3a" stroke-width="2"><path d="M-6 54V-12M82 54V-12M-6 -4H82M-6 20H82"/></g></g>';
    var roof = (k === "afternoon") ? '' : '<path d="M254 84 L300 56 L346 84Z" fill="#8f2d2d"/>';
    var crane = '<g transform="translate(150,0)"><rect x="40" y="30" width="5" height="116" fill="#f2c230"/><g stroke="#c99a12" stroke-width="1"><path d="M40 146 L45 130 L40 114 L45 98 L40 82 L45 66 L40 50 L45 34"/></g><g data-an="crane" style="transform-origin:42px 32px"><rect x="-30" y="28" width="120" height="5" fill="#f2c230"/><rect x="62" y="22" width="14" height="8" fill="#555"/><line x1="-10" y1="33" x2="-10" y2="70" stroke="#222"/><rect x="-18" y="70" width="16" height="9" fill="#d65a2b"/><circle data-an="blink" cx="88" cy="28" r="2.5" fill="#ff4d4d"/></g></g>';
    var mixer = '<g transform="translate(60,126)"><circle data-an="spin" cx="12" cy="10" r="12" fill="#e0683a" style="transform-origin:12px 10px"/><rect x="2" y="16" width="20" height="4" fill="#444"/></g>';
    var crew = "";
    if (k === "morning") {
      crew = man(120, 146, "#2e86c1", { walk: 70, dur: 11000 }) + man(70, 146, "#e0683a", { walk: 90, dur: 13000 }) +
        man(205, 146, "#1e8449", { arm: waveArm("#1e8449") }) + man(222, 146, "#8e44ad", { arm: clipArm("#8e44ad"), helm: "#ffffff" }) + man(240, 146, "#e0683a", { arm: hammerArm("#e0683a") }) +
        man(180, 146, "#2c3e50", { arm: blockArm("#2c3e50"), walk: 60, dur: 10000 });
    } else if (k === "afternoon") {
      crew = man(310, 92, "#e0683a", { arm: hammerArm("#e0683a") }) + man(274, 92, "#1e8449", { arm: hammerArm("#1e8449"), helm: "#ff7a2f" }) +
        man(150, 146, "#2e86c1", { arm: sawArm("#2e86c1") }) + '<rect x="130" y="134" width="40" height="4" fill="#9b6b3a"/><rect x="134" y="138" width="3" height="8" fill="#6b4a26"/><rect x="164" y="138" width="3" height="8" fill="#6b4a26"/>' +
        man(190, 146, "#8e44ad", { arm: blockArm("#8e44ad"), walk: 62, dur: 8000 }) + man(100, 146, "#2c3e50", { arm: sackArm("#2c3e50"), walk: 70, dur: 9500 }) +
        '<g data-an="barrow"><rect x="215" y="136" width="18" height="8" fill="#555"/><circle cx="237" cy="146" r="4" fill="#222"/></g>' + man(214, 146, "#c0392b", { walk: 0 });
    } else if (k === "evening") {
      crew = man(230, 146, "#2e86c1", { arm: sackArm("#2e86c1"), walk: -150, dur: 14000 }) + man(250, 146, "#e0683a", { arm: sackArm("#e0683a"), walk: -170, dur: 16000 }) +
        man(205, 146, "#1e8449", { arm: broomArm("#1e8449") }) + man(180, 146, "#8e44ad", { arm: clipArm("#8e44ad"), helm: "#ffffff" }) +
        '<g><path d="M60 118 L40 150 L84 150Z" fill="#ffe9a8" opacity=".2"/><circle cx="60" cy="116" r="3" fill="#ffe9a8"/></g>';
    } else {
      crew = man(110, 146, "#26323f", { arm: lanternArm(), walk: 120, dur: 16000, helm: "#1c2a44" }) +
        '<g transform="translate(228,146)"><rect x="-10" y="-8" width="20" height="8" fill="#3a3f48"/><path data-an="flame" d="M-4 -8 Q0 -20 4 -8Z" fill="#ff9d2e" style="transform-origin:0px -8px"/><circle cx="0" cy="-12" r="16" fill="#ff9d2e" opacity=".18"/></g>' + man(246, 146, "#26323f", { arm: waveArm("#26323f"), helm: "#1c2a44" }) +
        '<g><path d="M60 40 L20 150 L110 150Z" fill="#ffe9a8" opacity=".16"/><rect x="54" y="34" width="12" height="8" fill="#555"/></g>';
    }
    var tint = k === "evening" ? '<rect width="400" height="170" fill="#e8743b" opacity=".12"/>' : k === "night" ? '<rect width="400" height="170" fill="#0a1a4a" opacity=".3"/>' : "";
    return '<svg viewBox="0 0 400 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="gk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + m.a + '"/><stop offset="1" stop-color="' + m.b + '"/></linearGradient><linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".4"/></linearGradient></defs>' +
      '<rect width="400" height="170" fill="url(#gk)"/>' + stars + orb + clouds +
      '<g fill="#8b99a8" opacity=".5"><rect x="0" y="110" width="30" height="36"/><rect x="34" y="96" width="22" height="50"/><rect x="62" y="116" width="26" height="30"/></g>' +
      '<rect y="146" width="400" height="24" fill="#5a4630"/><rect y="146" width="400" height="4" fill="#7a6044"/>' + crane + house + roof + mixer + crew + tint + '<rect y="110" width="400" height="60" fill="url(#gg)"/></svg>';
  }
  function play(box) {
    var an = function (sel, kf, o, fn) { var e = box.querySelectorAll(sel); for (var i = 0; i < e.length; i++) { e[i].style.transformBox = e[i].style.transformOrigin ? "" : "fill-box"; try { e[i].animate(typeof kf === "function" ? kf(e[i]) : kf, typeof o === "function" ? o(e[i]) : o); } catch (x) {} } };
    an('[data-an=sun]', [{ transform: "translateY(10px)" }, { transform: "translateY(0)" }], { duration: 9000, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
    an('[data-an=cloud]', [{ transform: "translateX(-30px)" }, { transform: "translateX(260px)" }], { duration: 70000, iterations: Infinity });
    an('[data-an=cloud2]', [{ transform: "translateX(-60px)" }, { transform: "translateX(160px)" }], { duration: 90000, iterations: Infinity });
    an('[data-an=crane]', [{ transform: "rotate(-3deg)" }, { transform: "rotate(3deg)" }], { duration: 7000, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
    an('[data-an=hammer]', [{ transform: "rotate(-35deg)" }, { transform: "rotate(25deg)", offset: .35 }, { transform: "rotate(-35deg)" }], { duration: 1500, iterations: Infinity, easing: "cubic-bezier(.5,0,.8,.6)" });
    an('[data-an=saw]', [{ transform: "translateX(-4px)" }, { transform: "translateX(5px)" }], { duration: 650, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
    an('[data-an=sweep]', [{ transform: "rotate(-18deg)" }, { transform: "rotate(18deg)" }], { duration: 1300, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
    an('[data-an=note]', [{ transform: "translateY(0)" }, { transform: "translateY(-2px)" }], { duration: 2200, iterations: Infinity, direction: "alternate" });
    an('[data-an=wave]', [{ transform: "rotate(-25deg)" }, { transform: "rotate(25deg)" }], { duration: 900, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
    an('[data-an=lantern]', [{ transform: "rotate(-9deg)" }, { transform: "rotate(9deg)" }], { duration: 2400, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
    an('[data-an=flame]', [{ transform: "scale(1,1)", opacity: 1 }, { transform: "scale(.85,1.2)", opacity: .8 }, { transform: "scale(1,.95)", opacity: 1 }], { duration: 700, iterations: Infinity, easing: "ease-in-out" });
    an('[data-an=spin]', [{ transform: "rotate(0)" }, { transform: "rotate(360deg)" }], { duration: 3600, iterations: Infinity, easing: "linear" });
    an('[data-an=barrow]', [{ transform: "translateX(0)" }, { transform: "translateX(40px)" }], { duration: 9000, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
    an('[data-an=blink]', [{ opacity: 1 }, { opacity: .1 }], { duration: 1400, iterations: Infinity, easing: "steps(1)" });
    an('[data-an=tw]', [{ opacity: .9 }, { opacity: .25 }], { duration: 2600, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
    /* walking: out, turn, back, with a stride and a small bob */
    an('[data-an=walk]', function (e) { var d = Number(e.dataset.dx || 0), f = d < 0 ? -1 : 1; return [{ transform: "translateX(0) scaleX(" + f + ")", offset: 0 }, { transform: "translateX(" + d + "px) scaleX(" + f + ")", offset: .47 }, { transform: "translateX(" + d + "px) scaleX(" + -f + ")", offset: .5 }, { transform: "translateX(0) scaleX(" + -f + ")", offset: .97 }, { transform: "translateX(0) scaleX(" + f + ")", offset: 1 }]; }, function (e) { return { duration: Number(e.dataset.dur || 9000), iterations: Infinity, easing: "linear" }; });
    an('[data-an=bob]', [{ transform: "translateY(0)" }, { transform: "translateY(-1.4px)" }], { duration: 380, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
    an('[data-an=leg]', [{ transform: "rotate(-22deg)" }, { transform: "rotate(22deg)" }], { duration: 760, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
    an('[data-an=leg2]', [{ transform: "rotate(22deg)" }, { transform: "rotate(-22deg)" }], { duration: 760, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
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
})();
