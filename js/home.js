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

  if (!member) {
    $("#statCrafts").hidden = true; $("#statMen").hidden = true;
    $("#statLock").hidden = false;
    const names = ["Bungalow", "Story Building", "Duplex", "Mansion", "Block of Flats", "Terrace Houses", "Commercial Building", "Fence & Gate", "Foundation to Finishing", "Furniture Included", "House Key at Handover"];
    const track = $("#marquee"); [...names, ...names].forEach(n => track.append(h("span", { text: n })));
  } else {
    const [cr, ct] = await Promise.all([
      sb.from("hk_crafts").select("*").order("sort_order").order("name"),
      sb.rpc("hk_craft_counts")
    ]);
    if (!cr.error) {
      crafts = cr.data || [];
      (ct.data || []).forEach(r => counts[r.craft_id] = Number(r.total));
    }
    countUp($("#stCrafts"), crafts.length);
    countUp($("#stMen"), Object.values(counts).reduce((a, b) => a + b, 0));
    const track = $("#marquee");
    [...crafts.map(c => c.name), ...crafts.map(c => c.name)].forEach(n => track.append(h("span", { text: n })));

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
    if (error) { btn.disabled = false; btn.textContent = "Send my request →"; return toast(/too many|busy|too long/i.test(error.message || "") ? error.message : "Could not send. Please try again or use WhatsApp.", "err"); }
    localStorage.setItem("hk_last", String(Date.now()));
    clear($("#formCard")).append(h("div", { class: "success" },
      h("div", { class: "tick", text: "✓" }), h("h3", { text: "Request received!" }),
      h("p", { class: "note", style: { marginTop: ".5rem" }, text: "Thank you, " + name.split(" ")[0] + ". We will contact you soon with a plan and quote." })));
  });
})();
