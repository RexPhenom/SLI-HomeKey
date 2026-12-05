/* Wavy headline: every letter rides a gentle wave, one after another. Web Animations API, so it always runs. */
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
    root.querySelectorAll(".wv").forEach(function (l) {
      var i = Number(l.dataset.i);
      try { l.animate([{ transform: "translateY(0)" }, { transform: "translateY(-.14em)" }, { transform: "translateY(0)" }, { transform: "translateY(.1em)" }, { transform: "translateY(0)" }], { duration: 2600, delay: i * 70, iterations: Infinity, easing: "ease-in-out" }); } catch (e) {}
    });
  });
})();
