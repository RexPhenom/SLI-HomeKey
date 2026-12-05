/* Construction headline: every letter is laid, hung, hammered or lifted into place, slowly and at random. Web Animations API, so it always runs. */
(function () {
  document.querySelectorAll("[data-wave]").forEach(function (root) {
    var n = 0;
    (function walk(node) {
      Array.prototype.slice.call(node.childNodes).forEach(function (c) {
        if (c.nodeType === 3) {
          var frag = document.createDocumentFragment();
          c.textContent.split(/(\s+)/).forEach(function (w) {
            if (!w) return;
            if (/^\s+$/.test(w)) { frag.appendChild(document.createTextNode(" ")); return; }
            var word = document.createElement("span"); word.style.display = "inline-block"; word.style.whiteSpace = "nowrap"; word.setAttribute("aria-hidden", "true");
            w.split("").forEach(function (ch) {
              var l = document.createElement("span"); l.textContent = ch; l.style.display = "inline-block"; l.className = "wv";
              l.style.animationDelay = ""; l.dataset.i = n++; word.appendChild(l);
            });
            frag.appendChild(word);
          });
          node.replaceChild(frag, c);
        } else if (c.nodeType === 1) walk(c);
      });
    })(root);
    root.setAttribute("aria-label", root.textContent.replace(/\s+/g, " ").trim());
    /* construction: each letter is a site worker with its own job, all slow, all random */
    var rest = function (o) { return o; };
    var FX = [
      function () { return [[{ transform: "translateY(-1.1em)", opacity: .08, offset: 0 }, { transform: "translateY(0)", opacity: 1, offset: .12, easing: "cubic-bezier(.4,0,.7,1)" }, { transform: "translateY(-.12em) scaleY(1.05)", offset: .16 }, { transform: "translateY(0) scaleY(.92)", offset: .2 }, { transform: "none", offset: .26 }, { transform: "none", opacity: 1 }], 7000]; },   /* bricks laid from the crane */
      function () { return [[{ transform: "rotate(0)", offset: 0 }, { transform: "rotate(-14deg)", offset: .15 }, { transform: "rotate(10deg)", offset: .3 }, { transform: "rotate(-5deg)", offset: .42 }, { transform: "rotate(0)", offset: .52 }, { transform: "rotate(0)" }], 6000, "50% 0%"]; }, /* hanging load swings */
      function () { return [[{ transform: "none" }, { transform: "scale(1.18,.8)", offset: .06 }, { transform: "scale(.94,1.1)", offset: .12 }, { transform: "none", offset: .2 }, { transform: "none" }], 4600, "50% 100%"]; }, /* hammered into place */
      function () { return [[{ transform: "translateY(.6em)", opacity: .08, offset: 0 }, { transform: "none", opacity: 1, offset: .18 }, { transform: "none", opacity: 1 }], 6500]; }, /* scaffold lift */
      function () { return [[{ transform: "translateX(-.9em)", opacity: .08, offset: 0 }, { transform: "none", opacity: 1, offset: .16 }, { transform: "none", opacity: 1 }], 7500]; }, /* wheelbarrow slide */
      function () { return [[{ transform: "none" }, { transform: "translate(.03em,.02em)", offset: .04 }, { transform: "translate(-.03em,-.02em)", offset: .08 }, { transform: "translate(.03em,-.03em)", offset: .12 }, { transform: "none", offset: .16 }, { transform: "none" }], 4200]; }, /* jackhammer buzz */
      function () { return [[{ transform: "rotateX(0)" }, { transform: "rotateX(90deg)", offset: .1 }, { transform: "rotateX(0)", offset: .2 }, { transform: "rotateX(0)" }], 5200, "50% 100%"]; }  /* wall tilted up */
    ];
    root.querySelectorAll(".wv").forEach(function (l) {
      var f = FX[Math.floor(Math.random() * FX.length)](), kf = f[0];
      if (f[2]) l.style.transformOrigin = f[2];
      try { l.animate(kf, { duration: f[1] * (0.9 + Math.random() * 0.5), delay: Math.random() * 5000, iterations: Infinity, easing: "ease-in-out" }); } catch (e) {}
    });
    /* the site signs: a crane on one side, a barrier on the other */
    var crane = document.createElement("span"), bar = document.createElement("span");
    crane.textContent = "🏗️"; bar.textContent = "🚧"; [crane, bar].forEach(function (x) { x.setAttribute("aria-hidden", "true"); x.style.cssText = "display:inline-block;font-size:.7em;margin:0 .25em;-webkit-text-fill-color:initial;text-transform:none"; });
    crane.style.transformOrigin = "50% 0%"; root.insertBefore(crane, root.firstChild); root.appendChild(bar);
    try {
      crane.animate([{ transform: "rotate(-12deg)" }, { transform: "rotate(12deg)" }], { duration: 3800, iterations: Infinity, direction: "alternate", easing: "ease-in-out" });
      bar.animate([{ opacity: 1, transform: "scale(1)" }, { opacity: .35, transform: "scale(.92)" }, { opacity: 1, transform: "scale(1)" }], { duration: 1800, iterations: Infinity });
    } catch (e) {}
  });
})();
