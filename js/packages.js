/* Packages page. */
(function () {
  $("#yr").textContent = new Date().getFullYear();
  initNav(); loadBanners(); addWhatsApp();
  sb.from("hk_packages").select("*").order("sort_order").then(function (r) {
    const g = clear($("#pkgs"));
    if (r.error || !(r.data || []).length) { g.append(h("div", { class: "empty", text: "Packages are not available right now. Please refresh." })); return; }
    r.data.forEach(function (p, i) {
      g.append(h("div", { class: "pkg reveal" + (p.slug === "turnkey" ? " best" : ""), style: { "--d": i * 0.12 + "s" } },
        h("h3", { text: p.name }), h("div", { class: "tl", text: p.tagline || "" }),
        h("ul", null, (Array.isArray(p.features) ? p.features : []).map(function (f) { return h("li", { text: String(f) }); })),
        h("a", { class: "btn " + (p.slug === "turnkey" ? "btn-gold" : "btn-ghost"), href: "index.html?pkg=" + encodeURIComponent(p.name) + "#request", text: "Choose " + p.name })));
    });
    initReveal();
  });
})();
