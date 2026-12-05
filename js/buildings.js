/* Building types page. */
(function () {
  $("#yr").textContent = new Date().getFullYear();
  initNav(); loadBanners(); addWhatsApp();
  sb.from("hk_building_types").select("slug,name,floors,description,image_url").eq("is_active", true).order("sort_order").then(function (r) {
    const g = clear($("#bgrid"));
    if (r.error || !(r.data || []).length) { g.append(h("div", { class: "empty", text: "Building types are not available right now. Please refresh." })); return; }
    r.data.forEach(function (b, i) {
      const src = artFor(b, "building");
      g.append(h("a", { class: "bcard reveal", href: "index.html?type=" + encodeURIComponent(b.name) + "#request", style: { "--d": Math.min(i * 0.07, 0.5) + "s" }, "aria-label": "Request a " + b.name },
        src ? h("img", { src: src, alt: "", loading: "lazy" }) : null,
        h("div", { class: "bb" }, h("small", { text: b.floors || "" }), h("h3", { text: b.name }), h("p", { text: b.description || "" }), h("span", { class: "go", text: "Request this \u2192" }))));
    });
    initReveal();
  });
})();
