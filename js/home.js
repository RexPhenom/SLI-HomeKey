(async function () {
  $("#yr").textContent = new Date().getFullYear();
  initNav(); loadBanners(); addWhatsApp();

  const phaseLabel = Object.fromEntries(HK.PHASES.map(p => [p.key, p.label]));
  let crafts = [], counts = {}, filter = "all";

  sb.from("hk_building_types").select("slug,name,floors,description,image_url").eq("is_active", true).order("sort_order").then(function (r) {
    const g = clear($("#bgrid"));
    (r.data || []).forEach(function (b, i) {
      const src = artFor(b, "building");
      g.append(h("a", { class: "bcard reveal", href: "client.html", style: { "--d": Math.min(i * 0.07, 0.5) + "s" }, "aria-label": "Request a " + b.name },
        src ? h("img", { src: src, alt: "", loading: "lazy" }) : null,
        h("div", { class: "bb" }, h("small", { text: b.floors || "" }), h("h3", { text: b.name }), h("p", { text: b.description || "" }), h("span", { class: "go", text: "Request this →" }))));
    });
    initReveal();
  });

  const sess = await sb.auth.getSession();
  const member = !!(sess.data && sess.data.session);
  const pk = await sb.from("hk_packages").select("*").order("sort_order");

  function lockedCrafts() {
    $("#craftsHead").textContent = "SLI Craft: every trade your home needs";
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

  if (!member) {
    lockedCrafts();
    $("#statCrafts").hidden = true; $("#statMen").hidden = true;
    $("#statLock").hidden = false;
    const names = ["Bungalow", "Story Building", "Duplex", "Mansion", "Block of Flats", "Terrace Houses", "Commercial Building", "Fence & Gate", "Foundation to Finishing", "Furniture Included", "House Key at Handover"];
    const track = $("#marquee"); [...names, ...names].forEach(n => track.append(h("span", { text: n })));
  } else {
    const [cr, ct] = await Promise.all([
      sb.from("hk_crafts").select("*").order("sort_order").order("name"),
      sb.rpc("hk_craft_counts")
    ]);
    if (cr.error) {
      clear($("#craftGrid")).append(h("div", { class: "empty", text: "We couldn't load the crafts right now. Please refresh." }));
    } else {
      crafts = cr.data || [];
      (ct.data || []).forEach(r => counts[r.craft_id] = Number(r.total));
    }
    countUp($("#stCrafts"), crafts.length);
    countUp($("#stMen"), Object.values(counts).reduce((a, b) => a + b, 0));
    const track = $("#marquee");
    [...crafts.map(c => c.name), ...crafts.map(c => c.name)].forEach(n => track.append(h("span", { text: n })));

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
  }

  // Packages
  const sel = $("#f_pkg");
  const pgrid = clear($("#pkgs"));
  (pk.data || []).forEach((p, i) => {
    sel.append(h("option", { value: p.name, text: p.name + (p.tagline ? ": " + p.tagline : "") }));
    pgrid.append(h("div", { class: "pkg reveal" + (p.slug === "turnkey" ? " best" : ""), style: { "--d": i * 0.12 + "s" } },
      h("h3", { text: p.name }), h("div", { class: "tl", text: p.tagline || "" }),
      h("ul", null, (Array.isArray(p.features) ? p.features : []).map(f => h("li", { text: String(f) }))),
      h("a", { class: "btn " + (p.slug === "turnkey" ? "btn-gold" : "btn-ghost"), href: "#request", text: "Choose " + p.name,
        onclick: () => { sel.value = p.name; } })));
  });
  initReveal();

  // Form
  $("#reqForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    if ($("#f_site").value) return; // honeypot
    const name = $("#f_name").value.trim(), email = $("#f_email").value.trim(), details = $("#f_details").value.trim();
    if (name.length < 2) return toast("Please enter your name.", "err");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) return toast("Please enter a valid email.", "err");
    if (details.length < 10) return toast("Please tell us a little about the house.", "err");
    const last = Number(localStorage.getItem("hk_last") || 0);
    if (Date.now() - last < 60000) return toast("Please wait a minute before sending another request.", "err");

    const btn = $("#f_btn"); btn.disabled = true; btn.textContent = "Sending…";
    const row = {
      full_name: name, email, details,
      whatsapp: $("#f_wa").value.trim() || null, country: $("#f_country").value.trim() || null,
      package: $("#f_pkg").value || null, site_location: $("#f_loc").value.trim() || null,
      budget: $("#f_budget").value.trim() || null, status: "new"
    };
    const { error } = await sb.from("hk_requests").insert(row);
    if (error) { btn.disabled = false; btn.textContent = "Send my request →"; return toast("Could not send. Please try again or use WhatsApp.", "err"); }
    localStorage.setItem("hk_last", String(Date.now()));
    clear($("#formCard")).append(h("div", { class: "success" },
      h("div", { class: "tick", text: "✓" }), h("h3", { text: "Request received!" }),
      h("p", { class: "note", style: { marginTop: ".5rem" }, text: "Thank you, " + name.split(" ")[0] + ". We will contact you soon with a plan and quote." })));
  });
})();
