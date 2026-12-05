/* Every craft card moves in its own way: painters swing, carpenters hammer, electricians flicker, plumbers drip.
   Uses the Web Animations API, pauses off screen, runs in every browser setting. */
(function () {
  const grid = document.getElementById("craftGrid");
  if (!grid) return;
  const EASE = "ease-in-out", INF = Infinity;
  const P = (o) => Object.assign({ iterations: INF, easing: EASE }, o);
  /* name: [icon keyframes, icon options, photo keyframes] */
  /* Real motion: things fall with gravity, tools strike and rebound, pendulums lose energy, water drips and splashes. */
  const G = "cubic-bezier(.55,0,1,.45)";            /* falling: speeds up */
  const UP = "cubic-bezier(0,.55,.45,1)";           /* rising: slows down */
  const FX = {
    pendulum: [[{ transform: "rotate(0)", offset: 0, easing: "ease-in-out" }, { transform: "rotate(-24deg)", offset: .2, easing: "ease-in-out" }, { transform: "rotate(17deg)", offset: .45, easing: "ease-in-out" }, { transform: "rotate(-10deg)", offset: .65, easing: "ease-in-out" }, { transform: "rotate(5deg)", offset: .82, easing: "ease-in-out" }, { transform: "rotate(0)", offset: 1 }], P({ duration: 4200, easing: "linear" }), [{ transform: "scale(1.06) translateX(-1.6%)" }, { transform: "scale(1.06) translateX(1.6%)" }]],
    hammer: [[{ transform: "rotate(0)", offset: 0, easing: UP }, { transform: "rotate(-48deg)", offset: .55, easing: G }, { transform: "rotate(8deg)", offset: .66 }, { transform: "rotate(-9deg)", offset: .72, easing: "ease-out" }, { transform: "rotate(0)", offset: .8 }, { transform: "rotate(0)", offset: 1 }], P({ duration: 2200, easing: "linear" }), [{ transform: "scale(1.05)" }, { transform: "scale(1.05)", offset: .55 }, { transform: "scale(1.065) translateY(.6%)", offset: .66 }, { transform: "scale(1.05)", offset: .8 }, { transform: "scale(1.05)" }]],
    flicker: [[{ opacity: 1, filter: "brightness(1)" }, { opacity: .6, filter: "brightness(.7)", offset: .04 }, { opacity: 1, filter: "brightness(1.6)", offset: .07 }, { opacity: .75, filter: "brightness(.85)", offset: .12 }, { opacity: 1, filter: "brightness(1.25)", offset: .16 }, { opacity: 1, filter: "brightness(1)", offset: .24 }, { opacity: 1, offset: 1 }], P({ duration: 3600, easing: "linear" }), [{ filter: "brightness(1)" }, { filter: "brightness(1.35)", offset: .07 }, { filter: "brightness(.85)", offset: .12 }, { filter: "brightness(1)", offset: .24 }, { filter: "brightness(1)" }]],
    drip: [[{ transform: "translateY(-12px) scale(.85,1.2)", opacity: 0, offset: 0 }, { transform: "translateY(-6px) scale(.9,1.15)", opacity: 1, offset: .08, easing: G }, { transform: "translateY(14px) scale(.9,1.2)", opacity: 1, offset: .5 }, { transform: "translateY(16px) scale(1.25,.55)", opacity: .8, offset: .56, easing: "ease-out" }, { transform: "translateY(15px) scale(1.5,.3)", opacity: 0, offset: .7 }, { transform: "translateY(-12px) scale(.85,1.2)", opacity: 0, offset: 1 }], P({ duration: 2400, easing: "linear" }), [{ transform: "scale(1.05) translateY(-1.5%)" }, { transform: "scale(1.05) translateY(1.5%)" }]],
    spin: [[{ transform: "rotate(0)" }, { transform: "rotate(360deg)" }], P({ duration: 2600, easing: "linear" }), [{ transform: "scale(1.1) rotate(0)" }, { transform: "scale(1.1) rotate(1.5deg)" }]],
    trowel: [[{ transform: "translateX(-14px) rotate(-4deg)", easing: "ease-in-out" }, { transform: "translateX(14px) rotate(4deg)", easing: "ease-in-out" }, { transform: "translateX(-14px) rotate(-4deg)" }], P({ duration: 3000, easing: "linear" }), [{ transform: "scale(1.08) translateX(-2%)" }, { transform: "scale(1.08) translateX(2%)" }]],
    saw: [[{ transform: "translateX(-9px) rotate(-3deg)", easing: "ease-in-out" }, { transform: "translateX(9px) rotate(3deg)", easing: "ease-in-out" }, { transform: "translateX(-9px) rotate(-3deg)" }], P({ duration: 900, easing: "linear" }), [{ transform: "scale(1.07) translateX(-.8%)" }, { transform: "scale(1.07) translateX(.8%)" }]],
    crane: [[{ transform: "translateY(16px) rotate(0)", easing: UP, offset: 0 }, { transform: "translateY(-10px) rotate(-5deg)", easing: "ease-in-out", offset: .4 }, { transform: "translateY(-10px) rotate(4deg)", easing: "ease-in-out", offset: .6 }, { transform: "translateY(-10px) rotate(-1.5deg)", offset: .75 }, { transform: "translateY(-10px) rotate(0)", easing: G, offset: .85 }, { transform: "translateY(16px) rotate(0)", offset: 1 }], P({ duration: 5200, easing: "linear" }), [{ transform: "scale(1.02) translateY(2%)" }, { transform: "scale(1.09) translateY(-2%)" }]],
    vibrate: [[{ transform: "translate(0,0)" }, { transform: "translate(-1.5px,1px)", offset: .05 }, { transform: "translate(1.5px,-1px)", offset: .1 }, { transform: "translate(-1px,-1.5px)", offset: .15 }, { transform: "translate(1px,1px)", offset: .2 }, { transform: "translate(0,0)", offset: .25 }, { transform: "translate(0,0)" }], P({ duration: 2600, easing: "linear" }), [{ transform: "scale(1.06)" }, { transform: "scale(1.06) translate(.4%,.4%)", offset: .1 }, { transform: "scale(1.06) translate(-.4%,0)", offset: .2 }, { transform: "scale(1.06)", offset: .25 }, { transform: "scale(1.06)" }]],
    settle: [[{ transform: "translateY(-26px)", offset: 0, easing: G, opacity: 0 }, { transform: "translateY(0)", offset: .22, easing: UP, opacity: 1 }, { transform: "translateY(-7px)", offset: .32, easing: G }, { transform: "translateY(0)", offset: .4, easing: UP }, { transform: "translateY(-2px)", offset: .46, easing: G }, { transform: "translateY(0)", offset: .5 }, { transform: "translateY(0)", offset: .92, opacity: 1 }, { transform: "translateY(0)", offset: 1, opacity: 1 }], P({ duration: 6500, easing: "linear" }), [{ transform: "scale(1.04)" }, { transform: "scale(1.1)" }]],
    sway: [[{ transform: "rotate(-3deg) translateX(-2px)", easing: "ease-in-out" }, { transform: "rotate(3deg) translateX(2px)", easing: "ease-in-out" }, { transform: "rotate(-3deg) translateX(-2px)" }], P({ duration: 5200, easing: "linear" }), [{ transform: "scale(1.07) translateX(-1.2%)" }, { transform: "scale(1.07) translateX(1.2%)" }]]
  };
  const ORDER = Object.keys(FX);
  /* craft names to the effect that fits the trade */
  const RULES = [
    [/paint|pop|screed|plaster/, "pendulum"], [/carpent|wood|door|furnitur|cabinet|joiner|ceiling|roof/, "hammer"],
    [/electri|light|solar|cctv|alarm|inverter|wiring/, "flicker"], [/plumb|water|tank|borehole|septic|pipe|drain/, "drip"],
    [/weld|iron|steel|gate|burglar|metal|rail/, "vibrate"], [/tile|floor|pavement|interlock|block|brick|mason/, "trowel"],
    [/saw|cut|timber|aluminium|glass|window|louver/, "saw"], [/excavat|dig|foundation|survey|concret|engineer|architect|rebar|bend/, "crane"],
    [/air.?con|fan|vent|generator|hvac|cool/, "spin"], [/lock|key|security|fence|wall/, "sway"], [/decor|curtain|interior|landscap|garden|clean|fumigat/, "settle"],
    [/design|draught|plan|quantity|supervis|project|manage/, "sway"], [/lift|elevator|crane|haul|transport|truck|movers?/, "crane"], [/stone|rock|sand|gravel|quarry|pile/, "vibrate"]
  ];
  const pick = (name, slug, i, prev) => {
    const key = (slug + " " + name).toLowerCase();
    for (const [re, fx] of RULES) if (re.test(key) && fx !== prev) return fx;
    let k = i % ORDER.length; if (ORDER[k] === prev) k = (k + 5) % ORDER.length; return ORDER[k];
  };
  const live = new Map();
  const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => es.forEach((e) => (live.get(e.target) || []).forEach((a) => { try { e.isIntersecting ? a.play() : a.pause(); } catch (x) {} })), { rootMargin: "80px" }) : null;
  let busy = false;
  const run = () => {
    if (busy) return; busy = true;
    let prev = "";
    [...grid.querySelectorAll(".craft:not([data-fx])")].forEach((card, i) => {
      const fx = pick(card.dataset.name || "", card.dataset.slug || "", i, prev); prev = fx;
      card.dataset.fx = fx;
      const def = FX[fx], anims = [];
      const ico = card.querySelector(".ico"), img = card.querySelector(".craft-art img");
      try {
        if (ico && getComputedStyle(ico).display !== "none") anims.push(ico.animate(def[0], def[1]));
        if (img) anims.push(img.animate(def[2], Object.assign({}, def[1], { duration: Math.max(def[1].duration * 3, 5000), easing: "ease-in-out", direction: "alternate" })));
      } catch (e) {}
      live.set(card, anims);
      if (io) io.observe(card);
    });
    busy = false;
  };
  new MutationObserver(run).observe(grid, { childList: true });
  run();
})();
