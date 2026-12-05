/* The page is a building site. As you scroll, a house is built beside the page, one course for each stage,
   from survey to the key. Sections carry drawing sheet labels, and each package shows how far up the house it goes. */
(function () {
  var STAGES = ["Survey and plans", "Foundation", "Walls", "Roof", "Services", "Finishing", "Your key"];
  var NS = "http://www.w3.org/2000/svg";
  /* 1. the rising house: a drawn, shaded house that is built stage by stage as you scroll */
  var HOUSE = '<svg viewBox="0 0 120 140" class="rh" aria-hidden="true" focusable="false"><defs>' +
    '<pattern id="rhBrick" width="12" height="6" patternUnits="userSpaceOnUse"><rect width="12" height="6" fill="#b0593c"/><rect width="5.5" height="2.6" x=".3" y=".3" fill="#bf6a49"/><rect width="5.5" height="2.6" x="6.3" y=".3" fill="#a54f35"/><rect width="5.5" height="2.6" x="-5.7" y="3.3" fill="#b4603f"/><rect width="5.5" height="2.6" x=".3" y="3.3" fill="#a9523a"/><rect width="5.5" height="2.6" x="6.3" y="3.3" fill="#bd6644"/><path d="M0 3H12M0 0H12M6 0V3M0 3V6M12 3V6" stroke="#d8c7b5" stroke-width=".55" opacity=".85"/></pattern>' +
    '<pattern id="rhTile" width="8" height="5" patternUnits="userSpaceOnUse"><rect width="8" height="5" fill="#9b3a22"/><path d="M0 5Q4 1.5 8 5" fill="#b44a2e" stroke="#6f2616" stroke-width=".5"/><path d="M-4 2.5Q0 -1 4 2.5M4 2.5Q8 -1 12 2.5" fill="none" stroke="#7a2c19" stroke-width=".4"/></pattern>' +
    '<linearGradient id="rhRoof" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient>' +
    '<linearGradient id="rhWall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#000" stop-opacity=".22"/><stop offset=".35" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity=".32"/></linearGradient>' +
    '<linearGradient id="rhPlaster" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f4ead7"/><stop offset="1" stop-color="#d9c9ae"/></linearGradient>' +
    '<linearGradient id="rhGlass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#bfe3f7"/><stop offset=".5" stop-color="#5f9bc4"/><stop offset="1" stop-color="#2c5d86"/></linearGradient>' +
    '<linearGradient id="rhConc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b9bcc0"/><stop offset="1" stop-color="#85888d"/></linearGradient>' +
    '<linearGradient id="rhGround" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a8a3f"/><stop offset="1" stop-color="#4b3a26"/></linearGradient>' +
    '<linearGradient id="rhGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe9a0"/><stop offset=".5" stop-color="#f5c542"/><stop offset="1" stop-color="#b58612"/></linearGradient>' +
    '<filter id="rhShadow" x="-20%" y="-20%" width="150%" height="150%"><feDropShadow dx="1.5" dy="2.5" stdDeviation="2" flood-color="#000" flood-opacity=".55"/></filter></defs>' +
    /* ground and survey */
    '<ellipse cx="60" cy="124" rx="56" ry="6" fill="#000" opacity=".35"/><rect x="4" y="118" width="112" height="9" rx="2" fill="url(#rhGround)"/>' +
    '<g class="s s1"><path d="M16 121L104 121L98 125L22 125Z" fill="none" stroke="#f3efe2" stroke-width=".7" stroke-dasharray="2 1.5"/>' +
    '<g stroke="#a22" stroke-width="1.6" stroke-linecap="round"><path d="M16 121v-7M104 121v-7M22 125v-5M98 125v-5"/></g><path d="M16 114L104 114" stroke="#f3efe2" stroke-width=".5"/></g>' +
    /* foundation */
    '<g class="s s2" filter="url(#rhShadow)"><rect x="12" y="109" width="96" height="10" fill="url(#rhConc)"/><path d="M12 109H108" stroke="#d6d8db" stroke-width=".8"/><path d="M16 114h8M40 112h10M70 115h9M92 113h8" stroke="#6d7075" stroke-width=".5" opacity=".7"/></g>' +
    /* walls */
    '<g class="s s3"><rect x="20" y="62" width="80" height="47" fill="url(#rhBrick)"/><rect x="20" y="62" width="80" height="47" fill="url(#rhWall)"/></g>' +
    /* scaffold */
    '<g class="scaf" stroke="#c7a56a" stroke-width="1.1" fill="none" stroke-linecap="round"><path d="M13 118V60M107 118V60M13 100H27M13 82H27M13 64H27M93 100H107M93 82H107M93 64H107M13 118L27 100M107 118L93 100"/></g>' +
    /* plaster and paint */
    '<g class="s s6 plaster"><rect x="20" y="62" width="80" height="47" fill="url(#rhPlaster)"/><rect x="20" y="62" width="80" height="47" fill="url(#rhWall)"/><rect x="20" y="104" width="80" height="5" fill="#8c6a4e" opacity=".6"/></g>' +
    /* openings */
    '<g class="s s5"><rect x="28" y="74" width="19" height="19" fill="#20262d"/><rect x="73" y="74" width="19" height="19" fill="#20262d"/><rect x="52" y="82" width="16" height="27" fill="#20262d"/></g>' +
    /* windows, door */
    '<g class="s s6 fin"><g><rect x="28" y="74" width="19" height="19" fill="url(#rhGlass)" stroke="#f1f1ee" stroke-width="1.6"/><path d="M37.5 74V93M28 83.5H47" stroke="#f1f1ee" stroke-width="1.1"/><path d="M30 91L45 76" stroke="#fff" stroke-width="1.6" opacity=".35"/></g>' +
    '<g><rect x="73" y="74" width="19" height="19" fill="url(#rhGlass)" stroke="#f1f1ee" stroke-width="1.6"/><path d="M82.5 74V93M73 83.5H92" stroke="#f1f1ee" stroke-width="1.1"/><path d="M75 91L90 76" stroke="#fff" stroke-width="1.6" opacity=".35"/></g>' +
    '<rect x="52" y="82" width="16" height="27" fill="#6b3f22" stroke="#40240f" stroke-width="1"/><rect x="55" y="86" width="10" height="9" fill="#7b4a29" stroke="#40240f" stroke-width=".5"/><rect x="55" y="98" width="10" height="8" fill="#7b4a29" stroke="#40240f" stroke-width=".5"/><circle cx="65" cy="97" r="1" fill="#f5c542"/><rect x="49" y="108" width="22" height="3" fill="#a9a9a4"/></g>' +
    /* roof */
    '<g class="s s4" filter="url(#rhShadow)"><path d="M8 66L60 24L112 66Z" fill="url(#rhTile)"/><path d="M8 66L60 24L112 66Z" fill="url(#rhRoof)"/><path d="M8 66L60 24L112 66" fill="none" stroke="#4a1a0e" stroke-width="1.4" stroke-linejoin="round"/><path d="M6 66.5H114" stroke="#3a2a22" stroke-width="2.2"/><rect x="82" y="30" width="9" height="16" fill="url(#rhBrick)" stroke="#5c2c1d" stroke-width=".6"/><rect x="81" y="28.5" width="11" height="3" fill="#8f8f8b"/></g>' +
    /* services: gutter and wire */
    '<g class="s s5"><path d="M20 70V108" stroke="#8d949a" stroke-width="2"/><path d="M100 62Q108 70 112 86" fill="none" stroke="#222" stroke-width=".7"/></g>' +
    /* lit windows and key */
    '<g class="s s7"><rect x="28" y="74" width="19" height="19" fill="#ffd978" opacity=".38"/><rect x="73" y="74" width="19" height="19" fill="#ffd978" opacity=".38"/>' +
    '<g stroke="#b8b8b2" stroke-width="1" fill="#e8e6dc"><path d="M2 118V98M9 118V98M16 118V98M104 118V98M111 118V98M118 118V98" stroke-width="2.4" stroke="#cfcdc3"/><path d="M0 104H22M98 104H120" stroke="#9a9890" stroke-width="1.2"/></g>' +
    '<g class="keybadge"><circle cx="60" cy="48" r="8" fill="#0b1427" stroke="url(#rhGold)" stroke-width="1.6"/><circle cx="56.5" cy="48" r="2.4" fill="none" stroke="url(#rhGold)" stroke-width="1.4"/><path d="M59 48H66M64 48V51M66 48V50.5" stroke="url(#rhGold)" stroke-width="1.4" stroke-linecap="round"/></g></g>' +
    '</svg>';
  var rail = document.createElement("aside");
  rail.className = "rise"; rail.setAttribute("aria-hidden", "true");
  rail.innerHTML = HOUSE + '<div class="rise-cap"><small>Stage <b id="riseN">1</b> of 7</small><span id="riseName">' + STAGES[0] + "</span></div>";
  document.body.appendChild(rail);
  var n = rail.querySelector("#riseN"), nm = rail.querySelector("#riseName"), cap = rail.querySelector(".rise-cap");
  var tick = false;
  function update() {
    tick = false;
    var max = document.documentElement.scrollHeight - innerHeight, p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    var done = Math.min(STAGES.length, Math.floor(p * STAGES.length + 0.0001) + (p > 0.003 ? 1 : 0));
    var cls = "rise"; for (var i = 1; i <= done; i++) cls += " d" + i;
    if (rail.className !== cls) rail.className = cls;
    var cur = Math.max(1, Math.min(7, done)); n.textContent = cur; nm.textContent = STAGES[cur - 1]; cap.setAttribute("data-n", cur);
  }
  addEventListener("scroll", function () { if (!tick) { tick = true; requestAnimationFrame(update); } }, { passive: true });
  addEventListener("resize", update); update();

  /* 2. drawing sheet labels on sections */
  var SHEETS = { how: "Sheet A1: Plan", buildings: "Sheet A2: Elevations", estimate: "Sheet A3: Bill of quantities", crafts: "Sheet A4: Trades", packages: "Sheet A5: Scope of works", request: "Sheet A6: Site instruction" };
  Object.keys(SHEETS).forEach(function (id) { var w = document.querySelector("#" + id + " > .wrap"); if (w) w.setAttribute("data-sheet", SHEETS[id]); });

  /* 3. each package is a taller house */
  function house(level) {
    var s = '<svg viewBox="0 0 120 70" class="pk-house" aria-hidden="true" fill="none" stroke="#f5c542" stroke-width="1.6" stroke-linejoin="round"><path d="M6 64H114"/>';
    s += '<path d="M24 64V34H96V64"/><path d="M18 36L60 10L102 36"/>';
    if (level >= 1) s += '<path d="M24 50H96M60 34V64" stroke-opacity=".55"/>';
    if (level >= 2) s += '<path d="M32 40h14v10H32zM74 40h14v10H74z"/><path d="M52 64V50h16v14"/>';
    if (level >= 3) s += '<path d="M2 64V54M118 64V54M2 56H14M106 56H118"/><circle cx="60" cy="22" r="3" fill="#f5c542"/>';
    return s + "</svg>";
  }
  function stamp() {
    document.querySelectorAll("#pkgs .pkg:not([data-lv])").forEach(function (c, i) {
      c.setAttribute("data-lv", String(i + 1)); c.insertAdjacentHTML("afterbegin", house(i + 1));
    });
  }
  var host = document.getElementById("pkgs"); if (host) { new MutationObserver(stamp).observe(host, { childList: true }); stamp(); }
})();
