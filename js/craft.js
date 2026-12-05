/* SLI Craft page: every trade, with a different animation for each (see crafts-fx.js). */
(async function () {
  $("#yr").textContent = new Date().getFullYear();
  initNav(); loadBanners(); addWhatsApp();
  const phaseLabel = Object.fromEntries(HK.PHASES.map(p => [p.key, p.label]));
  let crafts = [], counts = {}, filter = "all";
  const sess = await sb.auth.getSession();
  const member = !!(sess.data && sess.data.session);
  function lockedCrafts() {
    $("#craftsSub").textContent = "Create a free account to see all the crafts, with a picture for each and how many craftsmen are ready for it. Craftsmen details are managed by SLI HomeKey for your protection.";
    clear($("#chips"));
    clear($("#craftGrid")).append(h("div", { class: "locked reveal" },
      h("div", { class: "lock-ico", text: "🔒" }),
      h("h3", { text: "Crafts are for registered clients" }),
      h("p", { class: "note", text: "Sign up in under a minute to browse every craft, see availability and build your request." }),
      h("div", { style: { display: "flex", gap: ".7rem", flexWrap: "wrap", justifyContent: "center", marginTop: "1.2rem" } },
        h("a", { class: "btn btn-gold", href: "client.html", text: "Create free account →" }),
        h("a", { class: "btn btn-ghost", href: "client.html?mode=in", text: "I have an account" }))));
    initReveal();
  }

  if (!member) { lockedCrafts(); return; }
  const [cr, ct] = await Promise.all([
    sb.from("hk_crafts").select("*").order("sort_order").order("name"),
    sb.rpc("hk_craft_counts")
  ]);
  if (cr.error) { clear($("#craftGrid")).append(h("div", { class: "empty", text: "We couldn't load the crafts right now. Please refresh." })); return; }
  crafts = cr.data || [];
  (ct.data || []).forEach(r => counts[r.craft_id] = Number(r.total));
    const chipsEl = $("#chips");
    const present = HK.PHASES.filter(p => crafts.some(c => c.phase === p.key));
    [["all", "All crafts"], ...present.map(p => [p.key, p.label])].forEach(([k, l]) => {
      const b = h("button", { class: "chip" + (k === filter ? " on" : ""), role: "tab", text: l });
      b.addEventListener("click", () => { filter = k; $$(".chip").forEach(c => c.classList.remove("on")); b.classList.add("on"); render(); });
      chipsEl.append(b);
    });

    function render() {
      const grid = clear($("#craftGrid"));
      const list = crafts.filter(c => filter === "all" || c.phase === filter);
      if (!list.length) { grid.append(h("div", { class: "empty", text: "No crafts here yet." })); return; }
      list.forEach((c, i) => {
        const n = counts[c.id] || 0;
        const img = artFor(c);
        const card = h("a", {
          class: "craft reveal" + (img ? " has-img" : ""), href: "client.html", "data-slug": c.slug || "", "data-name": c.name || "",
          "aria-label": c.name + ", request this craft", style: { "--d": Math.min(i * 0.04, 0.5) + "s", "--i": String(i % 8) }
        },
          h("div", { class: "craft-art" },
            img ? h("img", { src: img, alt: "", loading: "lazy", onerror: function () { this.remove(); card.classList.remove("has-img"); } }) : null,
            h("div", { class: "ico", text: c.icon || "🛠️" })),
          h("span", { class: "num", text: String(crafts.indexOf(c) + 1).padStart(2, "0") }),
          h("span", { class: "tag", text: phaseLabel[c.phase] || c.phase }),
          h("div", { class: "craft-body" },
            h("h3", { text: c.name }),
            h("p", { text: c.description || "" }),
            h("div", { class: "craft-foot" },
              h("span", { class: "cnt", text: n ? n + (n === 1 ? " craftsman available" : " craftsmen available") : "Matched on request" }),
              h("span", { class: "go", text: "Request this →" }))));
        grid.append(card);
      });
      initReveal();
    }
    render();
})();
