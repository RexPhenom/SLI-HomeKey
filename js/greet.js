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
  /* ---- realistic site workers: jointed limbs, boots, hi vis vest, helmet and a soft shadow ---- */
  var SKIN = ["#a86f48", "#7a4a2c", "#c58c5e", "#5b3a22"];
  var TOOL = {
    hammer: '<rect x="-.8" y="6" width="1.6" height="9" fill="#8a5a2b"/><rect x="-3" y="13" width="6" height="3.6" rx=".6" fill="#6f7782"/>',
    trowel: '<rect x="-.7" y="6" width="1.4" height="4" fill="#5a4630"/><rect x="-5.5" y="9.5" width="11" height="1.8" fill="#aab3bd"/>',
    roller: '<rect x="-.7" y="6" width="1.4" height="7" fill="#777"/><rect x="-5" y="12.5" width="10" height="3.6" rx="1.6" fill="#3d8fd9"/>',
    saw: '<rect x="-1.4" y="5" width="2.8" height="4" fill="#8a5a2b"/><path d="M-1.2 9 L1.2 9 L1.2 23 L-1.2 21Z" fill="#c6ced6"/>',
    broom: '<rect x="-.7" y="6" width="1.4" height="17" fill="#8a5a2b"/><path d="M-3 23 L3 23 L4.5 29 L-4.5 29Z" fill="#d9b266"/>',
    clip: '<rect x="-1" y="6" width="8" height="10" fill="#fff"/><rect x="-1" y="6" width="8" height="2" fill="#444"/>',
    block: '<rect x="-5" y="6" width="10" height="6" fill="#b9805a"/><path d="M-5 9H5" stroke="#9b6644" stroke-width=".6"/>',
    sack: '<rect x="-5" y="5" width="10" height="13" rx="2.5" fill="#d8c9a3"/><path d="M-5 9H5" stroke="#b5a57d" stroke-width=".6"/>',
    lantern: '<g transform="translate(0,8)"><g data-sw="-9,9,2400"><line x1="0" y1="0" x2="0" y2="6" stroke="#666" stroke-width=".7"/><rect x="-2.4" y="6" width="4.8" height="6" rx="1" fill="#ffd36a"/><circle cx="0" cy="9" r="12" fill="#ffd36a" opacity=".22"/></g></g>'
  };
  var POSE = {
    none: [4, 2, 0, 0, 0, 0, ""], hammer: [-75, -30, -5, 0, 800, 0, "hammer"], trowel: [-80, -15, -55, -10, 1000, 0, "trowel"],
    roller: [-100, -5, -70, 8, 1200, 0, "roller"], saw: [-52, -38, -52, -5, 560, 0, "saw"], broom: [-30, -8, -6, -6, 1400, 0, "broom"],
    clip: [-35, -82, 0, 0, 0, 0, "clip"], wave: [-150, -10, -122, 18, 520, 0, ""], carry: [-58, -42, 0, 0, 0, 0, "block"], sack: [-58, -42, 0, 0, 0, 0, "sack"], lantern: [-28, -52, 0, 0, 0, 0, "lantern"]
  };
  function arm(x, c, sk, kind) {
    var p = POSE[kind] || POSE.none, ua = p[2] !== p[0] && p[4] ? ' data-sw="' + p[0] + "," + p[2] + "," + p[4] + '"' : "", fa = p[3] !== p[1] && p[4] ? ' data-sw="' + p[1] + "," + p[3] + "," + p[4] + '"' : "";
    return '<g transform="translate(' + x + ',-29)"><g transform="rotate(' + p[0] + ')"' + ua + '><rect x="-1.7" y="-.5" width="3.4" height="8.6" rx="1.5" fill="' + c + '"/><g transform="translate(0,8)"><g transform="rotate(' + p[1] + ')"' + fa + '><rect x="-1.4" y="0" width="2.8" height="7.6" rx="1.2" fill="' + sk + '"/><circle cx="0" cy="8" r="1.7" fill="' + sk + '"/>' + (TOOL[p[6]] || "") + '</g></g></g></g>';
  }
  /* o: shirt, skin 0-3, helm, kind (tool pose), walk dx, dur, flip, mode (enter | inside), del */
  function man(x, y, o) {
    var sk = SKIN[o.skin || 0], c = o.shirt, tr = o.pants || "#3b4a5e", hm = o.helm || "#f2c230", wk = o.walk != null || o.mode === "enter";
    var leg = function (lx, ph) { return '<g transform="translate(' + lx + ',-17)"><g' + (wk ? ' data-sw="' + (ph ? "24,-24" : "-24,24") + ',760"' : ' transform="rotate(' + (ph ? 3 : -3) + ')"') + '><path d="M-2.2 0 L2.2 0 L1.7 8 L1.5 14.6 L-1.5 14.6 L-1.8 8Z" fill="' + tr + '"/><rect x="-2.2" y="14.2" width="5" height="2.8" rx="1.1" fill="#2a2220"/></g></g>'; };
    var body = '<ellipse cx="0" cy=".4" rx="8" ry="1.8" fill="#000" opacity=".3"/>' + leg(-1.6, 1) + arm(-.6, c, sk, "none").replace('rotate(4)', 'rotate(' + (o.kind === "carry" || o.kind === "sack" ? -58 : 6) + ')') +
      '<path d="M-5.6 -30 Q0 -32 5.6 -30 L4.7 -17 L-4.7 -17Z" fill="' + c + '"/><path d="M-5.2 -30 L-2.2 -30 L-1.6 -17 L-4.7 -17Z" fill="#ff7a1a" opacity=".92"/><path d="M5.2 -30 L2.2 -30 L1.6 -17 L4.7 -17Z" fill="#ff7a1a" opacity=".92"/><rect x="-4.8" y="-22.6" width="9.6" height="1.5" fill="#e4e8ec" opacity=".9"/><rect x="-4.8" y="-26.4" width="9.6" height="1.2" fill="#e4e8ec" opacity=".7"/><rect x="-4.7" y="-18.2" width="9.4" height="1.4" fill="#2a2220"/>' +
      leg(1.8, 0) + '<rect x="-1.4" y="-33" width="2.8" height="3.4" fill="' + sk + '"/><ellipse cx=".5" cy="-36" rx="3.6" ry="4.2" fill="' + sk + '"/><ellipse cx="-.4" cy="-35.4" rx="1" ry="1.5" fill="#000" opacity=".16"/><circle cx="3.3" cy="-36" r=".42" fill="#1c1410"/><path d="M-3.9 -37 Q.4 -45 4.6 -37Z" fill="' + hm + '"/><rect x="-4.5" y="-37.6" width="10.4" height="1.7" rx=".7" fill="' + hm + '"/><path d="M-3.6 -38.4 Q.4 -43.4 3 -40" stroke="#fff" stroke-opacity=".45" fill="none" stroke-width=".8"/>' +
      arm(1.4, c, sk, o.kind || "none");
    var inner = wk ? '<g data-sw="0,-1.5,380,v">' + body + '</g>' : body;
    var attr = "";
    if (o.mode === "enter") attr = ' data-an="enter" data-dx="' + (o.walk || 60) + '" data-dur="' + (o.dur || 14000) + '" data-del="' + (o.del || 0) + '"';
    else if (o.mode === "inside") attr = ' data-an="inside" data-dur="' + (o.dur || 14000) + '" data-del="' + (o.del || 0) + '"';
    else if (o.walk != null) attr = ' data-an="walk" data-dx="' + o.walk + '" data-dur="' + (o.dur || 9000) + '"';
    return '<g transform="translate(' + x + ',' + y + ') scale(' + (o.flip ? -.86 : .86) + ',.86)"><g' + attr + '>' + inner + '</g></g>';
  }
  function scene(m, k) {
    var stars = m.night ? '<g fill="#fff" opacity=".85"><circle data-an="tw" cx="40" cy="22" r="1.3"/><circle data-an="tw" cx="110" cy="40" r="1"/><circle data-an="tw" cx="170" cy="16" r="1.2"/><circle data-an="tw" cx="250" cy="34" r="1"/><circle data-an="tw" cx="330" cy="20" r="1.3"/><circle data-an="tw" cx="380" cy="50" r="1"/><circle data-an="tw" cx="70" cy="62" r=".9"/></g>' : "";
    var sy = k === "evening" ? 92 : k === "morning" ? 84 : 36;
    var orb = m.night ? '<circle cx="360" cy="30" r="12" fill="#eef3ff"/><circle cx="366" cy="26" r="10" fill="#1a3470"/>' : '<g data-an="sun"><circle cx="372" cy="' + sy + '" r="30" fill="' + m.sun + '" opacity=".3"/><circle cx="372" cy="' + sy + '" r="15" fill="' + m.sun + '"/></g>';
    var clouds = m.night ? "" : '<g data-an="cloud" fill="#fff" opacity=".8"><ellipse cx="90" cy="34" rx="26" ry="8"/><ellipse cx="108" cy="29" rx="16" ry="8"/></g><g data-an="cloud2" fill="#fff" opacity=".65"><ellipse cx="240" cy="52" rx="22" ry="6"/><ellipse cx="254" cy="48" rx="13" ry="6"/></g>';
    var lit = k === "evening" || k === "night";
    /* a house in section: front wall with a door on the left, the rooms open so you can see the crew working inside */
    var house = '<g><rect x="240" y="78" width="112" height="68" fill="#cfc3ad"/>' +
      '<rect x="262" y="86" width="84" height="56" fill="' + (m.night ? "#2a2f3a" : "#efe5cf") + '"/><rect x="262" y="86" width="84" height="5" fill="#8c7a5a"/><rect x="262" y="140" width="84" height="6" fill="#b9a98c"/><path d="M262 140H346" stroke="#9a8a6c" stroke-width=".8"/>' +
      '<rect x="318" y="96" width="22" height="24" fill="' + (m.night ? "#1a2540" : "#8fc0e8") + '" opacity=".75"/><path d="M329 96V120M318 108H340" stroke="#efe5cf" stroke-width="1.2"/>' +
      '<rect x="300" y="88" width="46" height="52" fill="#3d8fd9" opacity=".35"/><rect x="244" y="116" width="15" height="30" fill="#4a3322"/><circle cx="256" cy="132" r="1" fill="#d8b24a"/>' +
      '<g stroke="#8a6a3a" stroke-width="1.6" opacity=".9"><path d="M236 146V70M356 146V70M236 100H356M236 124H356"/></g>' +
      (k === "afternoon" ? '<g stroke="#9b6b3a" stroke-width="2.4"><path d="M240 78 L296 50 L352 78M296 50V78M268 64V78M324 64V78"/></g>' : '<path d="M234 80 L296 46 L358 80Z" fill="#8f2d2d"/><path d="M234 80 L296 46" stroke="#b64545" stroke-width="1.5"/>') +
      (lit ? '<rect x="262" y="86" width="84" height="56" fill="#ffd36a" opacity="' + (m.night ? ".1" : ".22") + '"/><circle cx="304" cy="92" r="3" fill="#fff3c4"/><path d="M304 92 L286 142 L322 142Z" fill="#ffe9a8" opacity=".18"/>' : '') + '</g>';
    var crane = '<g transform="translate(150,0)"><rect x="40" y="30" width="5" height="116" fill="#f2c230"/><g stroke="#c99a12" stroke-width="1"><path d="M40 146 L45 130 L40 114 L45 98 L40 82 L45 66 L40 50 L45 34"/></g><g data-sw="-2.5,2.5,7000,c" style="transform-origin:42px 32px"><rect x="-30" y="28" width="120" height="5" fill="#f2c230"/><rect x="62" y="22" width="14" height="8" fill="#555"/><line x1="-10" y1="33" x2="-10" y2="70" stroke="#222"/><rect x="-18" y="70" width="16" height="9" fill="#d65a2b"/><circle data-an="blink" cx="88" cy="28" r="2.5" fill="#ff4d4d"/></g></g>';
    var mixer = '<g transform="translate(40,126)"><circle data-an="spin" cx="12" cy="10" r="12" fill="#e0683a" style="transform-origin:12px 10px"/><rect x="2" y="16" width="20" height="4" fill="#444"/></g>';
    var crew = "";
    var IN = { painter: [326, 142, { shirt: "#2e86c1", kind: "roller", skin: 2, helm: "#ffffff" }], plaster: [284, 142, { shirt: "#8e44ad", kind: "trowel", flip: true, skin: 1, helm: "#ff7a2f" }], carp: [304, 142, { shirt: "#1e8449", kind: "saw", skin: 0 }] };
    var inside = function (n, extra) { var d = IN[n]; return man(d[0], d[1], Object.assign({}, d[2], extra || {})); };
    var bench = '<rect x="298" y="132" width="24" height="3" fill="#9b6b3a"/><rect x="300" y="135" width="2.5" height="7" fill="#6b4a26"/><rect x="318" y="135" width="2.5" height="7" fill="#6b4a26"/>';
    if (k === "morning") {
      crew = man(205, 146, { shirt: "#1e8449", kind: "wave", skin: 3 }) + man(222, 146, { shirt: "#c0392b", kind: "clip", helm: "#ffffff", skin: 2 }) + man(240, 146, { shirt: "#2c3e50", skin: 0, flip: true }) +
        man(125, 146, { shirt: "#e0683a", kind: "hammer", skin: 1 }) + '<rect x="108" y="140" width="18" height="6" fill="#b9805a"/>' +
        inside("painter", { mode: "inside", dur: 15000, del: 0 }) + inside("plaster", { mode: "inside", dur: 15000, del: 2500 }) +
        man(150, 146, { shirt: "#2e86c1", kind: "carry", skin: 2, mode: "enter", walk: 98, dur: 15000, del: 0 }) + man(100, 146, { shirt: "#8e44ad", skin: 1, mode: "enter", walk: 146, dur: 15000, del: 2500 });
    } else if (k === "afternoon") {
      crew = man(316, 78, { shirt: "#e0683a", kind: "hammer", skin: 1, helm: "#ff7a2f" }) + man(268, 78, { shirt: "#1e8449", kind: "hammer", skin: 3 }) +
        inside("painter") + inside("plaster") + bench + inside("carp") +
        man(138, 146, { shirt: "#2e86c1", kind: "saw", skin: 2 }) + '<rect x="118" y="133" width="36" height="3.4" fill="#9b6b3a"/><rect x="122" y="136" width="3" height="10" fill="#6b4a26"/><rect x="148" y="136" width="3" height="10" fill="#6b4a26"/>' +
        man(170, 146, { shirt: "#c0392b", kind: "sack", skin: 0, mode: "enter", walk: 78, dur: 12000, del: 0 }) + man(70, 146, { shirt: "#2c3e50", kind: "carry", skin: 1, walk: 60, dur: 9000 });
    } else if (k === "evening") {
      crew = inside("painter") + bench + inside("carp") +
        man(250, 146, { shirt: "#e0683a", kind: "sack", skin: 1, flip: true, walk: -190, dur: 17000 }) + man(236, 146, { shirt: "#2e86c1", kind: "sack", skin: 2, flip: true, walk: -170, dur: 20000 }) +
        man(205, 146, { shirt: "#1e8449", kind: "broom", skin: 0 }) + man(176, 146, { shirt: "#8e44ad", kind: "clip", helm: "#ffffff", skin: 3 }) +
        '<g><path d="M60 118 L40 150 L84 150Z" fill="#ffe9a8" opacity=".2"/><circle cx="60" cy="116" r="3" fill="#ffe9a8"/></g>';
    } else {
      crew = '<rect x="262" y="86" width="84" height="56" fill="#000" opacity=".45"/><circle cx="330" cy="104" r="22" fill="#ffd36a" opacity=".22"/><rect x="326" y="92" width="8" height="3" fill="#ffd36a"/>' + inside("painter", { shirt: "#3b78a8" }) +
        man(110, 146, { shirt: "#26323f", kind: "lantern", skin: 1, helm: "#1c2a44", walk: 120, dur: 18000 }) +
        '<g transform="translate(200,146)"><rect x="-10" y="-8" width="20" height="8" fill="#3a3f48"/><path data-sw="-4,4,500,f" d="M-4 -8 Q0 -21 4 -8Z" fill="#ff9d2e"/><circle cx="0" cy="-12" r="18" fill="#ff9d2e" opacity=".18"/></g>' + man(222, 146, { shirt: "#26323f", kind: "wave", skin: 0, helm: "#1c2a44" }) +
        '<g><path d="M60 40 L20 150 L110 150Z" fill="#ffe9a8" opacity=".16"/><rect x="54" y="34" width="12" height="8" fill="#555"/></g>';
    }
    var tint = k === "evening" ? '<rect width="400" height="170" fill="#e8743b" opacity=".12"/>' : k === "night" ? '<rect width="400" height="170" fill="#0a1a4a" opacity=".28"/>' : "";
    return '<svg viewBox="0 0 400 170" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><linearGradient id="gk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + m.a + '"/><stop offset="1" stop-color="' + m.b + '"/></linearGradient><linearGradient id="gg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".4"/></linearGradient></defs>' +
      '<rect width="400" height="170" fill="url(#gk)"/>' + stars + orb + clouds +
      '<g fill="#8b99a8" opacity=".5"><rect x="0" y="110" width="30" height="36"/><rect x="34" y="96" width="22" height="50"/><rect x="62" y="116" width="26" height="30"/></g>' +
      '<rect y="146" width="400" height="24" fill="#5a4630"/><rect y="146" width="400" height="4" fill="#7a6044"/>' + crane + house + mixer + crew + tint + '<rect y="110" width="400" height="60" fill="url(#gg)"/></svg>';
  }
  function play(box) {
    var all = function (sel, fn) { var e = box.querySelectorAll(sel); for (var i = 0; i < e.length; i++) { try { fn(e[i]); } catch (x) {} } };
    var A = function (e, kf, o) { e.animate(kf, o); };
    all('[data-an=sun]', function (e) { A(e, [{ transform: "translateY(10px)" }, { transform: "translateY(0)" }], { duration: 9000, iterations: Infinity, direction: "alternate", easing: "ease-in-out" }); });
    all('[data-an=cloud]', function (e) { A(e, [{ transform: "translateX(-30px)" }, { transform: "translateX(260px)" }], { duration: 70000, iterations: Infinity }); });
    all('[data-an=cloud2]', function (e) { A(e, [{ transform: "translateX(-60px)" }, { transform: "translateX(160px)" }], { duration: 90000, iterations: Infinity }); });
    all('[data-an=blink]', function (e) { A(e, [{ opacity: 1 }, { opacity: .1 }], { duration: 1400, iterations: Infinity, easing: "steps(1)" }); });
    all('[data-an=tw]', function (e) { A(e, [{ opacity: .9 }, { opacity: .25 }], { duration: 2600, iterations: Infinity, direction: "alternate", easing: "ease-in-out" }); });
    all('[data-an=spin]', function (e) { A(e, [{ transform: "rotate(0)" }, { transform: "rotate(360deg)" }], { duration: 3600, iterations: Infinity, easing: "linear" }); });
    /* every joint: a swing between two angles, pivoting at the joint's own origin */
    all('[data-sw]', function (e) {
      var p = e.dataset.sw.split(","), v = p[3] === "v", f = p[3] === "f";
      if (v) A(e, [{ transform: "translateY(0)" }, { transform: "translateY(" + p[1] + "px)" }], { duration: Number(p[2]), iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
      else A(e, [{ transform: "rotate(" + p[0] + "deg)" }, { transform: "rotate(" + p[1] + "deg)" }], { duration: Number(p[2]), iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
    });
    /* walkers: out, turn, back */
    all('[data-an=walk]', function (e) {
      e.style.transformBox = "fill-box"; e.style.transformOrigin = "center";
      var d = Number(e.dataset.dx), f = d < 0 ? -1 : 1;
      A(e, [{ transform: "translateX(0) scaleX(1)", offset: 0 }, { transform: "translateX(" + d + "px) scaleX(1)", offset: .47 }, { transform: "translateX(" + d + "px) scaleX(-1)", offset: .5 }, { transform: "translateX(0) scaleX(-1)", offset: .97 }, { transform: "translateX(0) scaleX(1)", offset: 1 }], { duration: Number(e.dataset.dur), iterations: Infinity, easing: "linear" });
    });
    /* a worker walks to the door, goes inside, and the matching worker appears inside at work */
    all('[data-an=enter]', function (e) {
      var d = Number(e.dataset.dx);
      A(e, [{ transform: "translateX(0)", opacity: 0, offset: 0 }, { transform: "translateX(0)", opacity: 1, offset: .04 }, { transform: "translateX(" + d + "px)", opacity: 1, offset: .36 }, { transform: "translateX(" + d + "px)", opacity: 0, offset: .39 }, { transform: "translateX(0)", opacity: 0, offset: 1 }], { duration: Number(e.dataset.dur), delay: Number(e.dataset.del), iterations: Infinity, easing: "linear", fill: "backwards" });
    });
    all('[data-an=inside]', function (e) {
      A(e, [{ opacity: 0, offset: 0 }, { opacity: 0, offset: .37 }, { opacity: 1, offset: .41 }, { opacity: 1, offset: .9 }, { opacity: 0, offset: .95 }, { opacity: 0, offset: 1 }], { duration: Number(e.dataset.dur), delay: Number(e.dataset.del), iterations: Infinity, fill: "backwards" });
    });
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
