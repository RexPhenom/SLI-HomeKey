/* Headline: every letter bounces into its place when the page opens, then the words stand still for 60 seconds,
   then the letters ride a slow wave for 20 seconds, for ever. Nothing else in the headline moves. */
(function () {
  var STAND = 60000, WORK = 20000;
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
              var l = document.createElement("span"); l.textContent = ch; l.style.display = "inline-block"; l.className = "hl"; l.dataset.i = n++; word.appendChild(l);
            });
            frag.appendChild(word);
          });
          node.replaceChild(frag, c);
        } else if (c.nodeType === 1) walk(c);
      });
    })(root);
    root.setAttribute("aria-label", root.textContent.replace(/\s+/g, " ").trim());
    var letters = root.querySelectorAll(".hl");
    /* 1. bounce into place, one letter after another */
    letters.forEach(function (l) {
      var i = Number(l.dataset.i);
      try { l.animate([
        { transform: "translateY(-1.4em)", opacity: 0, offset: 0 },
        { transform: "translateY(0)", opacity: 1, offset: .45, easing: "ease-out" },
        { transform: "translateY(-.35em)", offset: .62, easing: "ease-in" },
        { transform: "translateY(0)", offset: .78, easing: "ease-out" },
        { transform: "translateY(-.1em)", offset: .9, easing: "ease-in" },
        { transform: "translateY(0)", opacity: 1, offset: 1 }
      ], { duration: 1500, delay: i * 45, fill: "backwards", easing: "ease-in" }); } catch (e) {}
    });
    /* 2. wave for 20 seconds after every minute of standing still */
    function wave() {
      letters.forEach(function (l) {
        var i = Number(l.dataset.i);
        try { l.animate([{ transform: "translateY(0)" }, { transform: "translateY(-.14em)", offset: .25 }, { transform: "translateY(0)", offset: .5 }, { transform: "translateY(.1em)", offset: .75 }, { transform: "translateY(0)" }], { duration: 4000, delay: i * 60, iterations: 2, easing: "ease-in-out" }); } catch (e) {}
      });
      setTimeout(wave, STAND + WORK);
    }
    setTimeout(wave, STAND + 3000);
  });
})();
