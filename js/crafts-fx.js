/* Every craft card moves in its own way: painters swing, carpenters hammer, electricians flicker, plumbers drip.
   Uses the Web Animations API, pauses off screen, runs in every browser setting. */
(function () {
  const grid = document.getElementById("craftGrid");
  if (!grid) return;
  const EASE = "ease-in-out", INF = Infinity;
  const P = (o) => Object.assign({ iterations: INF, easing: EASE }, o);
  /* name: [icon keyframes, icon options, photo keyframes] */
  const FX = {
    swing:  [[{ transform: "rotate(-22deg)" }, { transform: "rotate(22deg)" }], P({ duration: 1100, direction: "alternate" }), [{ transform: "scale(1.06) translateX(-2%)" }, { transform: "scale(1.06) translateX(2%)" }]],
    hammer: [[{ transform: "rotate(-40deg)", offset: 0 }, { transform: "rotate(10deg)", offset: .35 }, { transform: "rotate(-40deg)", offset: 1 }], P({ duration: 900, easing: "cubic-bezier(.6,0,.2,1)" }), [{ transform: "scale(1)" }, { transform: "scale(1.08)", offset: .35 }, { transform: "scale(1)" }]],
    flicker:[[{ opacity: 1, filter: "brightness(1)" }, { opacity: .55, filter: "brightness(.7)", offset: .08 }, { opacity: 1, filter: "brightness(1.5)", offset: .14 }, { opacity: .8, offset: .2 }, { opacity: 1, filter: "brightness(1)", offset: .3 }, { opacity: 1, offset: 1 }], P({ duration: 2400, easing: "linear" }), [{ filter: "brightness(1)" }, { filter: "brightness(1.35)", offset: .12 }, { filter: "brightness(.85)", offset: .2 }, { filter: "brightness(1)", offset: .3 }, { filter: "brightness(1)" }]],
    drip:   [[{ transform: "translateY(-14px) scaleY(1.1)", offset: 0 }, { transform: "translateY(10px) scaleY(.85)", offset: .5, easing: "ease-in" }, { transform: "translateY(0) scaleY(1)", offset: .62 }, { transform: "translateY(-14px) scaleY(1.1)", offset: 1 }], P({ duration: 1500 }), [{ transform: "scale(1.05) translateY(-2%)" }, { transform: "scale(1.05) translateY(2%)" }]],
    spin:   [[{ transform: "rotate(0)" }, { transform: "rotate(360deg)" }], P({ duration: 6000, easing: "linear" }), [{ transform: "scale(1.12) rotate(0)" }, { transform: "scale(1.12) rotate(3deg)" }]],
    slide:  [[{ transform: "translateX(-22px)" }, { transform: "translateX(22px)" }], P({ duration: 1400, direction: "alternate" }), [{ transform: "scale(1.12) translateX(-4%)" }, { transform: "scale(1.12) translateX(4%)" }]],
    saw:    [[{ transform: "translateX(-16px) rotate(-6deg)" }, { transform: "translateX(16px) rotate(6deg)" }], P({ duration: 380, direction: "alternate" }), [{ transform: "scale(1.08) translateX(-1%)" }, { transform: "scale(1.08) translateX(1%)" }]],
    rise:   [[{ transform: "translateY(18px)", opacity: .35 }, { transform: "translateY(-8px)", opacity: 1, offset: .6 }, { transform: "translateY(-8px)", opacity: 1, offset: .85 }, { transform: "translateY(18px)", opacity: .35 }], P({ duration: 2800 }), [{ transform: "scale(1.02) translateY(3%)" }, { transform: "scale(1.1) translateY(-3%)" }]],
    flip:   [[{ transform: "perspective(400px) rotateY(0)" }, { transform: "perspective(400px) rotateY(360deg)" }], P({ duration: 3600, easing: "cubic-bezier(.5,0,.3,1)" }), [{ transform: "scale(1.1)" }, { transform: "scale(1.1) rotate(-2deg)" }]],
    pulse:  [[{ transform: "scale(.9)" }, { transform: "scale(1.2)" }], P({ duration: 900, direction: "alternate" }), [{ transform: "scale(1)" }, { transform: "scale(1.14)" }]],
    tilt:   [[{ transform: "perspective(300px) rotateX(-22deg) rotateY(-22deg)" }, { transform: "perspective(300px) rotateX(22deg) rotateY(22deg)" }], P({ duration: 2200, direction: "alternate" }), [{ transform: "scale(1.1) translate(-3%,2%)" }, { transform: "scale(1.1) translate(3%,-2%)" }]],
    bounce: [[{ transform: "translateY(0) scale(1,1)" }, { transform: "translateY(-22px) scale(.94,1.08)", offset: .45 }, { transform: "translateY(0) scale(1.12,.88)", offset: .72 }, { transform: "translateY(0) scale(1,1)" }], P({ duration: 1300, easing: "cubic-bezier(.3,0,.3,1)" }), [{ transform: "scale(1)" }, { transform: "scale(1.1)" }]],
    wobble: [[{ transform: "rotate(-9deg) translateX(-4px)" }, { transform: "rotate(9deg) translateX(4px)" }], P({ duration: 700, direction: "alternate" }), [{ transform: "scale(1.08) rotate(-1.2deg)" }, { transform: "scale(1.08) rotate(1.2deg)" }]],
    shake:  [[{ transform: "translate(0,0)" }, { transform: "translate(-3px,2px)", offset: .1 }, { transform: "translate(3px,-2px)", offset: .2 }, { transform: "translate(-2px,-3px)", offset: .3 }, { transform: "translate(0,0)", offset: .4 }, { transform: "translate(0,0)" }], P({ duration: 1800, easing: "linear" }), [{ transform: "scale(1.06)" }, { transform: "scale(1.06) translate(.6%,.6%)", offset: .1 }, { transform: "scale(1.06) translate(-.6%,0)", offset: .2 }, { transform: "scale(1.06)", offset: .4 }, { transform: "scale(1.06)" }]]
  };
  const ORDER = Object.keys(FX);
  /* craft names to the effect that fits the trade */
  const RULES = [
    [/paint|pop|screed|plaster/, "swing"], [/carpent|wood|door|furnitur|cabinet|joiner|ceiling|roof/, "hammer"],
    [/electri|light|solar|cctv|alarm|inverter|wiring/, "flicker"], [/plumb|water|tank|borehole|septic|pipe|drain/, "drip"],
    [/weld|iron|steel|gate|burglar|metal|rail/, "shake"], [/tile|floor|pavement|interlock|block|brick|mason/, "slide"],
    [/saw|cut|timber|aluminium|glass|window|louver/, "saw"], [/excavat|dig|foundation|survey|concret|engineer|architect|rebar|bend/, "rise"],
    [/air.?con|fan|vent|generator|hvac|cool/, "spin"], [/lock|key|security|fence|wall/, "flip"], [/decor|curtain|interior|landscap|garden|clean|fumigat/, "bounce"],
    [/design|draught|plan|quantity|supervis|project|manage/, "tilt"], [/lift|elevator|crane|haul|transport|truck|movers?/, "pulse"], [/stone|rock|sand|gravel|quarry|pile/, "wobble"]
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
        const tag = card.querySelector(".num");
        if (tag) anims.push(tag.animate([{ opacity: 1 }, { opacity: .45 }, { opacity: 1 }], { duration: 2400 + (i % 5) * 300, iterations: INF }));
      } catch (e) {}
      live.set(card, anims);
      if (io) io.observe(card);
      /* the card answers touch and hover with its own twist */
      const quick = (on) => anims.forEach((a) => { try { a.playbackRate = on ? 2.4 : 1; } catch (e) {} });
      card.addEventListener("pointerenter", () => quick(true)); card.addEventListener("pointerleave", () => quick(false));
      card.addEventListener("focus", () => quick(true)); card.addEventListener("blur", () => quick(false));
    });
    busy = false;
  };
  new MutationObserver(run).observe(grid, { childList: true });
  run();
})();
