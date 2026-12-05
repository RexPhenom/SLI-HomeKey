/* The page is a building site. As you scroll, a house is built beside the page, one course for each stage,
   from survey to the key. Sections carry drawing sheet labels, and each package shows how far up the house it goes. */
(function () {
  var STAGES = ["Survey and plans", "Foundation", "Walls", "Roof", "Services", "Finishing", "Your key"];
  var NS = "http://www.w3.org/2000/svg";
  /* 1. the rising house */
  var rail = document.createElement("aside");
  rail.className = "rise"; rail.setAttribute("aria-hidden", "true");
  rail.innerHTML = '<div class="rise-roof"></div><div class="rise-stack">' + STAGES.slice().reverse().map(function (s, i) {
    return '<i data-i="' + (STAGES.length - 1 - i) + '" title="' + s + '"></i>';
  }).join("") + '</div><div class="rise-cap"><small>Stage <b id="riseN">1</b> of 7</small><span id="riseName">' + STAGES[0] + "</span></div>";
  document.body.appendChild(rail);
  var blocks = rail.querySelectorAll(".rise-stack i"), n = rail.querySelector("#riseN"), nm = rail.querySelector("#riseName"), cap = rail.querySelector(".rise-cap");
  var tick = false;
  function update() {
    tick = false;
    var max = document.documentElement.scrollHeight - innerHeight, p = max > 0 ? Math.min(1, Math.max(0, scrollY / max)) : 0;
    var done = Math.min(STAGES.length, Math.floor(p * STAGES.length + 0.0001) + (p > 0.003 ? 1 : 0));
    blocks.forEach(function (b) { b.classList.toggle("on", Number(b.dataset.i) < done); });
    rail.classList.toggle("roofed", done >= 4); rail.classList.toggle("keyed", p > 0.985);
    var cur = Math.max(1, Math.min(7, done)); n.textContent = cur; nm.textContent = STAGES[cur - 1]; cap.setAttribute("data-n", cur);
    document.documentElement.style.setProperty("--rise", p.toFixed(3));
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
