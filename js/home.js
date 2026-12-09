(async function () {
  $("#yr").textContent = new Date().getFullYear();
  initNav(); loadBanners(); addWhatsApp();

  const phaseLabel = Object.fromEntries(HK.PHASES.map(p => [p.key, p.label]));
  let crafts = [], counts = {}, filter = "all";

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
  sb.from("hk_building_types").select("name").eq("is_active", true).order("sort_order").then(r => (r.data || []).forEach(b => $("#f_bt").append(h("option", { value: b.name, text: b.name }))));
  const wantBt = new URLSearchParams(location.search).get("type");
  (pk.data || []).forEach(p => sel.append(h("option", { value: p.name, text: p.name + (p.tagline ? ": " + p.tagline : "") })));
  if (wantBt) setTimeout(() => { const o = [...$("#f_bt").options].find(x => x.value === wantBt); if (o) $("#f_bt").value = wantBt; }, 800);
  const want = new URLSearchParams(location.search).get("pkg");
  if (want && [...sel.options].some(o => o.value === want)) sel.value = want;
  initReveal();

  // Form
  $("#reqForm").addEventListener("submit", async (e) => {
    e.preventDefault();
    const name = $("#f_name").value.trim(), email = $("#f_email").value.trim(), details = $("#f_details").value.trim();
    if (name.length < 2) return toast("Please enter your name.", "err");
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(email)) return toast("Please enter a valid email.", "err");
    if (details.length < 10) return toast("Please tell us a little about the house.", "err");
    const last = Number(localStorage.getItem("hk_last") || 0);
    if (Date.now() - last < 60000) return toast("Please wait a minute before sending another request.", "err");

    const btn = $("#f_btn"); btn.disabled = true; btn.textContent = "Sending…";
    const when = $("#f_when").value;
    const row = {
      full_name: name, email, details: (when ? "Wants to start: " + when + ". " : "") + details,
      whatsapp: $("#f_wa").value.trim() || null, country: $("#f_country").value.trim() || null,
      package: $("#f_pkg").value || null, site_location: $("#f_loc").value.trim() || null,
      building_type: $("#f_bt").value || null, budget: $("#f_budget").value.trim() || null, status: "new"
    };
    // Honeypot: people never see this field. The database drops the request, logs the sender and blocks them.
    if ($("#f_site").value) row.website = $("#f_site").value.slice(0, 200);
    const { error } = await sb.from("hk_requests").insert(row);
    if (error) { btn.disabled = false; btn.textContent = "Send my request →"; return toast(/too many|busy|too long|could not accept/i.test(error.message || "") ? error.message : "Could not send. Please try again or use WhatsApp.", "err"); }
    localStorage.setItem("hk_last", String(Date.now()));
    clear($("#formCard")).append(h("div", { class: "success" },
      h("div", { class: "tick", text: "✓" }), h("h3", { text: "Request received!" }),
      h("p", { class: "note", style: { marginTop: ".5rem" }, text: "Thank you, " + name.split(" ")[0] + ". We will contact you soon with a plan and quote." })));
  });
})();
