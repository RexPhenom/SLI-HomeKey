(async function () {
  $("#yr").textContent = new Date().getFullYear();
  initNav(); loadBanners(); addWhatsApp();

  const app = $("#app");
  const STATUSES = [["new", "Received"], ["contacted", "Contacted"], ["quoted", "Quoted"], ["in_progress", "Building"], ["completed", "Completed"]];
  const phaseLabel = Object.fromEntries(HK.PHASES.map(p => [p.key, p.label]));
  let user = null, catalog = null;
  let wiz = null;

  const setHead = (t, s) => { $("#ptitle").textContent = t; $("#psub").textContent = s; };
  const say = (box, t, ok) => { box.hidden = false; box.className = "msg " + (ok ? "ok" : "err"); box.textContent = t; };
  const friendly = (m) => {
    m = String(m || "");
    if (/signups? (are )?(not allowed|disabled)|signup is disabled/i.test(m)) return "New sign ups are switched off right now. Please contact us on WhatsApp and we will open your account.";
    if (/invalid login/i.test(m)) return "Wrong email or password. Check them, or use Forgot password.";
    if (/email not confirmed/i.test(m)) return "Please confirm your email first. Open the message we sent you and tap the link.";
    if (/rate limit|too many/i.test(m)) return "Too many attempts. Please wait a few minutes and try again.";
    if (/password.*(short|least|weak)/i.test(m)) return "Choose a stronger password of at least 8 characters.";
    return m || "Something went wrong. Please try again.";
  };
  const field = (id, label, attrs, tag) => h("div", { class: "field" + (attrs && attrs.full ? " full" : "") },
    h("label", { for: id, text: label }), h(tag || "input", Object.assign({ id: id }, attrs && attrs.a)));

  /* ---------- catalog ---------- */
  async function loadCatalog() {
    if (catalog) return catalog;
    const [b, c, l, p, ct] = await Promise.all([
      sb.from("hk_building_types").select("id,slug,name,floors,description,image_url,sort_order").eq("is_active", true).order("sort_order"),
      sb.from("hk_crafts").select("id,slug,name,phase,icon,image_url,description,sort_order").eq("is_active", true).order("sort_order"),
      sb.from("hk_building_crafts").select("building_id,craft_id"),
      sb.from("hk_packages").select("slug,name,tagline").eq("is_active", true).order("sort_order"),
      sb.rpc("hk_craft_counts")
    ]);
    if (b.error || c.error || l.error) throw (b.error || c.error || l.error);
    catalog = { buildings: b.data || [], crafts: c.data || [], links: l.data || [], packages: p.data || [] };
    catalog.counts = {}; (ct.data || []).forEach(r => { catalog.counts[r.craft_id] = Number(r.total); });
    catalog.craftById = Object.fromEntries(catalog.crafts.map(x => [x.id, x]));
    catalog.craftBySlug = Object.fromEntries(catalog.crafts.map(x => [x.slug, x]));
    catalog.buildBySlug = Object.fromEntries(catalog.buildings.map(x => [x.slug, x]));
    return catalog;
  }
  const recommended = (bt) => new Set(catalog.links.filter(x => x.building_id === bt.id).map(x => catalog.craftById[x.craft_id]).filter(Boolean).map(x => x.slug));

  /* ---------- auth views ---------- */
  function viewAuth(mode, notice) {
    setHead("Welcome", "Create an account to request your build and track it from anywhere in the world.");
    $("#signOut").hidden = true;
    mode = mode || "up";
    const box = h("div", { class: "msg", hidden: true, role: "alert" });
    const card = h("div", { class: "auth-card reveal in" });
    const tabs = h("div", { class: "tabs", role: "tablist" },
      h("button", { type: "button", class: mode === "up" ? "on" : "", text: "Create account", onclick: () => viewAuth("up") }),
      h("button", { type: "button", class: mode === "in" ? "on" : "", text: "Sign in", onclick: () => viewAuth("in") }));
    card.append(tabs);
    const f = h("form", { novalidate: true });
    if (mode === "up") {
      f.append(
        field("s_name", "Full name *", { a: { maxlength: 100, required: true, autocomplete: "name" } }),
        field("s_email", "Email *", { a: { type: "email", maxlength: 160, required: true, autocomplete: "email" } }),
        field("s_wa", "WhatsApp number *", { a: { maxlength: 30, placeholder: "+1 555 000 0000", required: true, autocomplete: "tel" } }),
        field("s_country", "Country you live in", { a: { maxlength: 80, autocomplete: "country-name" } }),
        field("s_pw", "Password * (8 characters or more)", { a: { type: "password", minlength: 8, required: true, autocomplete: "new-password" } }),
        h("label", { class: "checkrow" }, h("input", { type: "checkbox", id: "s_ok" }),
          h("span", null, "I agree to the ", h("a", { href: "terms.html", target: "_blank", rel: "noopener", text: "Terms" }), " and ", h("a", { href: "privacy.html", target: "_blank", rel: "noopener", text: "Privacy Policy" }), ".")),
        h("input", { class: "hp", id: "s_site", tabindex: "-1", autocomplete: "off", "aria-hidden": "true" }),
        h("button", { class: "btn btn-gold", id: "s_btn", type: "submit", text: "Create my account →" }));
      f.addEventListener("submit", async (e) => {
        e.preventDefault();
        if ($("#s_site").value) return;
        const name = $("#s_name").value.trim(), email = $("#s_email").value.trim(), wa = $("#s_wa").value.trim(), pw = $("#s_pw").value;
        if (name.length < 2) return say(box, "Please enter your full name.");
        if (!/^\S+@\S+\.\S+$/.test(email)) return say(box, "Please enter a valid email address.");
        if (wa.replace(/\D/g, "").length < 7) return say(box, "Please enter a valid WhatsApp number with country code.");
        if (pw.length < 8) return say(box, "Your password must be at least 8 characters.");
        if (!$("#s_ok").checked) return say(box, "Please accept the Terms and Privacy Policy to continue.");
        const b = $("#s_btn"); b.disabled = true;
        const r = await sb.auth.signUp({ email, password: pw, options: { data: { full_name: name, whatsapp: wa, country: $("#s_country").value.trim() }, emailRedirectTo: location.origin + location.pathname } });
        b.disabled = false;
        if (r.error) return say(box, friendly(r.error.message));
        if (r.data.user && r.data.user.identities && r.data.user.identities.length === 0) return say(box, "An account with this email already exists. Please sign in instead.");
        if (r.data.session) { user = r.data.user; return viewDash(); }
        say(box, "Account created. We sent a confirmation link to " + email + ". Open it, then come back here and sign in.", true);
      });
    } else {
      f.append(
        field("l_email", "Email", { a: { type: "email", required: true, autocomplete: "username" } }),
        field("l_pw", "Password", { a: { type: "password", required: true, autocomplete: "current-password" } }),
        h("button", { class: "btn btn-gold", id: "l_btn", type: "submit", text: "Sign in →" }),
        h("div", null, h("button", { class: "linkbtn", type: "button", text: "Forgot password?", onclick: async () => {
          const em = $("#l_email").value.trim();
          if (!/^\S+@\S+\.\S+$/.test(em)) return say(box, "Type your email above first, then tap Forgot password.");
          const r = await sb.auth.resetPasswordForEmail(em, { redirectTo: location.origin + location.pathname });
          say(box, r.error ? friendly(r.error.message) : "If that email has an account, a reset link is on its way.", !r.error);
        } })));
      f.addEventListener("submit", async (e) => {
        e.preventDefault();
        const b = $("#l_btn"); b.disabled = true;
        const r = await sb.auth.signInWithPassword({ email: $("#l_email").value.trim(), password: $("#l_pw").value });
        b.disabled = false;
        if (r.error) return say(box, friendly(r.error.message));
        user = r.data.user; viewDash();
      });
    }
    card.append(f, box);
    if (notice) say(box, notice, true);
    clear(app).append(card);
  }

  function viewNewPassword() {
    setHead("Reset password", "Choose a new password for your account.");
    const box = h("div", { class: "msg", hidden: true });
    const f = h("form", null, field("n_pw", "New password (8 characters or more)", { a: { type: "password", minlength: 8, required: true, autocomplete: "new-password" } }),
      h("button", { class: "btn btn-gold", type: "submit", text: "Save new password" }));
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const r = await sb.auth.updateUser({ password: $("#n_pw").value });
      if (r.error) return say(box, friendly(r.error.message));
      user = r.data.user; viewDash();
    });
    clear(app).append(h("div", { class: "auth-card" }, f, box));
  }

  /* real figures for the greeting banner, from this client's own records only */
  async function liveStats() {
    try {
      const [pr, sr, pay, rq, rep] = await Promise.all([
        sb.from("hk_projects").select("id,ref,contract_value,status").eq("client_id", user.id).neq("status", "cancelled"),
        sb.from("hk_project_stages").select("project_id,status"),
        sb.from("hk_payments").select("project_id,amount").eq("direction", "in"),
        sb.from("hk_requests").select("id,status,created_at").eq("user_id", user.id),
        sb.from("hk_site_reports").select("project_id,created_at").order("created_at", { ascending: false }).limit(1)
      ]);
      const P = pr.data || [], ids = P.map((x) => x.id), items = [];
      let line = "";
      if (P.length) {
        const st = (sr.data || []).filter((x) => ids.indexOf(x.project_id) > -1), done = st.filter((x) => x.status === "done").length;
        const paid = (pay.data || []).filter((x) => ids.indexOf(x.project_id) > -1).reduce((t, x) => t + Number(x.amount || 0), 0), total = P.reduce((t, x) => t + Number(x.contract_value || 0), 0);
        items.push([String(P.length), P.length === 1 ? "Active build" : "Active builds"]);
        if (st.length) items.push([done + " of " + st.length, "Stages done"]);
        if (total) { items.push([Math.round(100 * paid / total) + "%", "Paid"]); items.push([naira(Math.max(0, total - paid)), "Balance"]); }
        const last = (rep.data || [])[0];
        if (last) { const d = Math.floor((Date.now() - new Date(last.created_at).getTime()) / 86400000); items.push([d <= 0 ? "Today" : d + (d === 1 ? " day ago" : " days ago"), "Last site report"]); line = "Real figures from your own build records."; }
      } else {
        const R = rq.data || [];
        if (R.length) { items.push([String(R.length), R.length === 1 ? "Request sent" : "Requests sent"]); items.push([String(R.filter((x) => x.status === "new").length), "Awaiting review"]); line = "Real figures from your own requests."; }
      }
      if (window.hkGreetStats) window.hkGreetStats(items, line);
    } catch (e) { /* the banner still shows without figures */ }
  }

  /* ---------- dashboard ---------- */
  async function viewDash(tab, flash) {
    $("#signOut").hidden = false;
    const meta = user.user_metadata || {};
    const hr = new Date().getHours(), part = hr < 12 ? "Good morning" : hr < 17 ? "Good afternoon" : hr < 21 ? "Good evening" : "Good night";
    let who = String(meta.full_name || "").trim().split(/\s+/)[0];
    if (!who) who = String(user.email || "").split("@")[0].replace(/[0-9]+/g, " ").replace(/[._-]+/g, " ").trim().replace(/\b\w/g, (c) => c.toUpperCase());
    setHead(part + (who ? ", " + who : ""), "Choose what you want built, or follow the requests you have already sent.");
    if (window.hkGreet) { window.hkGreet(hr); liveStats(); }
    tab = tab || "new";
    try { await loadCatalog(); } catch (e) { return clear(app).append(h("div", { class: "empty", text: "Could not load the catalog. Please refresh." })); }
    const head = h("div", { class: "dash-head" },
      h("div", { class: "tabs", style: { maxWidth: "420px", margin: "0" } },
        h("button", { class: tab === "new" ? "on" : "", type: "button", text: "New request", onclick: () => viewDash("new") }),
        h("button", { class: tab === "mine" ? "on" : "", type: "button", text: "My requests", onclick: () => viewDash("mine") })));
    clear(app).append(head);
    if (flash) app.append(h("div", { class: "msg ok", text: flash }));
    app.append(h("div", { id: "dbody" }));
    if (tab === "mine") return viewMine();
    if (!wiz) wiz = { step: 1, type: null, crafts: new Set(), pkg: "", loc: "", budget: "", details: "", wa: meta.whatsapp || "", country: meta.country || "", name: meta.full_name || "" };
    viewWiz();
  }

  /* ---------- request wizard ---------- */
  function stepper() {
    const names = ["Building", "Crafts", "Details", "Review"];
    return h("div", { class: "wiz-steps" }, names.map((n, i) => h("span", { class: i + 1 === wiz.step ? "on" : i + 1 < wiz.step ? "done" : "", text: (i + 1) + ". " + n })));
  }
  function pickCard(row, kind, selected, onclick, small) {
    const src = artFor(row, kind);
    return h("button", { type: "button", class: "pick" + (selected ? " sel" : "") + (small ? " small" : ""), "aria-pressed": selected ? "true" : "false", onclick },
      src ? h("img", { src, alt: "", loading: "lazy", onerror: function () { this.remove(); } }) : null,
      h("span", { class: "tick", text: "✓" }),
      h("div", { class: "pb" }, row.floors ? h("small", { text: row.floors }) : null, h("h4", { text: row.name }), small && kind === "craft" ? h("p", { text: (catalog.counts[row.id] ? catalog.counts[row.id] + " available" : "Matched on request") }) : null, !small && row.description ? h("p", { text: row.description }) : null));
  }
  function viewWiz() {
    const wrap = h("div", { class: "reveal in" }, stepper());
    const nav = h("div", { class: "wiz-nav" });
    const back = (to) => h("button", { class: "btn btn-ghost", type: "button", text: "← Back", onclick: () => { wiz.step = to; viewWiz(); } });
    const err = h("div", { class: "msg err", hidden: true, role: "alert" });
    if (wiz.step === 1) {
      wrap.append(h("h3", { text: "What kind of building do you want?" }), h("p", { class: "note", style: { margin: ".4rem 0 1.2rem" }, text: "Pick one. We will pre select the crafts that building normally needs, and you can change them next." }));
      const grid = h("div", { class: "pick-grid" });
      catalog.buildings.forEach(b => grid.append(pickCard(b, "building", wiz.type === b.slug, () => {
        if (wiz.type !== b.slug) { wiz.type = b.slug; wiz.crafts = recommended(b); }
        viewWiz();
      })));
      wrap.append(grid);
      nav.append(h("span"), h("button", { class: "btn btn-gold", type: "button", text: "Next: choose crafts →", onclick: () => { if (!wiz.type) { say(err, "Please choose a building type first."); return; } wiz.step = 2; viewWiz(); } }));
    } else if (wiz.step === 2) {
      const bt = catalog.buildBySlug[wiz.type];
      wrap.append(h("h3", { text: "Choose the crafts for your " + bt.name }), h("p", { class: "note", style: { margin: ".4rem 0 .8rem" }, text: "Tap a picture to add or remove that craft. Gold means included." }));
      const counter = h("p", { class: "note", style: { color: "var(--gold)", fontWeight: "600" } });
      const upd = () => { counter.textContent = wiz.crafts.size + " of " + catalog.crafts.length + " crafts selected"; };
      upd();
      wrap.append(h("div", { style: { display: "flex", gap: ".6rem", flexWrap: "wrap", alignItems: "center", marginBottom: ".4rem" } }, counter,
        h("button", { class: "linkbtn", type: "button", text: "Reset to recommended", onclick: () => { wiz.crafts = recommended(bt); viewWiz(); } }),
        h("button", { class: "linkbtn", type: "button", text: "Select all", onclick: () => { wiz.crafts = new Set(catalog.crafts.map(c => c.slug)); viewWiz(); } }),
        h("button", { class: "linkbtn", type: "button", text: "Clear", onclick: () => { wiz.crafts = new Set(); viewWiz(); } })));
      HK.PHASES.forEach(p => {
        const list = catalog.crafts.filter(c => c.phase === p.key);
        if (!list.length) return;
        const n = list.filter(c => wiz.crafts.has(c.slug)).length;
        wrap.append(h("div", { class: "phase-h" }, h("h3", { text: p.label }), h("span", { class: "cnt", text: n + " of " + list.length })));
        const grid = h("div", { class: "pick-grid" });
        list.forEach(c => grid.append(pickCard(c, "craft", wiz.crafts.has(c.slug), function () {
          if (wiz.crafts.has(c.slug)) wiz.crafts.delete(c.slug); else wiz.crafts.add(c.slug);
          this.classList.toggle("sel"); this.setAttribute("aria-pressed", wiz.crafts.has(c.slug)); upd();
        }, true)));
        wrap.append(grid);
      });
      nav.append(back(1), h("button", { class: "btn btn-gold", type: "button", text: "Next: details →", onclick: () => { if (!wiz.crafts.size) { say(err, "Please select at least one craft."); err.scrollIntoView({ block: "center" }); return; } wiz.step = 3; viewWiz(); } }));
    } else if (wiz.step === 3) {
      wrap.append(h("h3", { text: "Tell us about the site" }), h("p", { class: "note", style: { margin: ".4rem 0 1.2rem" }, text: "No payment is taken here. We reply with a plan and a quote." }));
      const g = h("div", { class: "grid2", style: { maxWidth: "820px" } },
        field("w_name", "Full name *", { a: { maxlength: 100, value: wiz.name } }),
        field("w_wa", "WhatsApp number *", { a: { maxlength: 30, value: wiz.wa, placeholder: "+1 555 000 0000" } }),
        field("w_country", "Country you live in", { a: { maxlength: 80, value: wiz.country } }),
        h("div", { class: "field" }, h("label", { for: "w_pkg", text: "Package" }), h("select", { id: "w_pkg" }, h("option", { value: "", text: "Not sure yet" }), catalog.packages.map(p => h("option", { value: p.slug, text: p.name, selected: wiz.pkg === p.slug })))),
        field("w_loc", "Where is the plot? (city and state) *", { a: { maxlength: 160, value: wiz.loc, placeholder: "e.g. Uyo, Akwa Ibom" } }),
        field("w_budget", "Budget (optional)", { a: { maxlength: 60, value: wiz.budget, placeholder: "e.g. ₦25,000,000 or $30,000" } }),
        h("div", { class: "field full" }, h("label", { for: "w_det", text: "Anything else we should know?" }), h("textarea", { id: "w_det", maxlength: 2000, placeholder: "Bedrooms, style, do you own the land, preferred craftsmen…", text: wiz.details })));
      const keep = () => { wiz.name = $("#w_name").value.trim(); wiz.wa = $("#w_wa").value.trim(); wiz.country = $("#w_country").value.trim(); wiz.pkg = $("#w_pkg").value; wiz.loc = $("#w_loc").value.trim(); wiz.budget = $("#w_budget").value.trim(); wiz.details = $("#w_det").value.trim(); };
      wrap.append(g);
      nav.append(h("button", { class: "btn btn-ghost", type: "button", text: "← Back", onclick: () => { keep(); wiz.step = 2; viewWiz(); } }),
        h("button", { class: "btn btn-gold", type: "button", text: "Next: review →", onclick: () => {
          keep();
          if (wiz.name.length < 2) return say(err, "Please enter your full name.");
          if (wiz.wa.replace(/\D/g, "").length < 7) return say(err, "Please enter a valid WhatsApp number.");
          if (wiz.loc.length < 3) return say(err, "Please tell us where the plot is.");
          wiz.step = 4; viewWiz();
        } }));
    } else {
      const bt = catalog.buildBySlug[wiz.type];
      const pk = catalog.packages.filter(p => p.slug === wiz.pkg)[0];
      const rows = [["Building type", bt.name], ["Crafts", wiz.crafts.size + " selected"], ["Package", pk ? pk.name : "Not sure yet"], ["Plot location", wiz.loc], ["Budget", wiz.budget || "Not stated"], ["Name", wiz.name], ["WhatsApp", wiz.wa], ["Country", wiz.country || "Not stated"], ["Email", user.email]];
      wrap.append(h("h3", { text: "Review your request" }), h("div", { class: "form-card", style: { margin: "1rem 0" } },
        rows.map(r => h("div", { class: "sumline" }, h("span", { text: r[0] }), h("b", { text: r[1] }))),
        h("div", { class: "tags", style: { marginTop: "1rem" } }, catalog.crafts.filter(c => wiz.crafts.has(c.slug)).map(c => h("span", { text: c.name }))),
        wiz.details ? h("p", { class: "note", style: { marginTop: "1rem" }, text: wiz.details }) : null));
      const send = h("button", { class: "btn btn-gold", type: "button", text: "Send my request" });
      send.addEventListener("click", async () => {
        const last = Number(localStorage.getItem("hk_last_req") || 0);
        if (Date.now() - last < 30000) return say(err, "Please wait a few seconds before sending another request.");
        send.disabled = true;
        const row = { full_name: wiz.name, email: user.email, whatsapp: wiz.wa, country: wiz.country || null, package: wiz.pkg || null, site_location: wiz.loc, budget: wiz.budget || null, details: wiz.details || null, status: "new", user_id: user.id, building_type: wiz.type, crafts: Array.from(wiz.crafts) };
        const r = await sb.from("hk_requests").insert(row);
        send.disabled = false;
        if (r.error) return say(err, "We could not send your request. Please try again or message us on WhatsApp.");
        try { localStorage.setItem("hk_last_req", String(Date.now())); } catch (e) { /* ignore */ }
        wiz = null;
        viewDash("mine", "Request sent. We will contact you on WhatsApp or email with a plan and a quote.");
      });
      nav.append(back(3), send);
    }
    wrap.append(err, nav);
    clear($("#dbody")).append(wrap);
    if (wiz._seen !== wiz.step) window.scrollTo({ top: Math.max(0, $("#dbody").getBoundingClientRect().top + scrollY - 140), behavior: "smooth" });
    wiz._seen = wiz.step;
  }


  /* ---------- my build: stages, payments and approved craft work ---------- */
  const naira = (n) => "₦" + Number(n || 0).toLocaleString("en-NG");
  async function renderBuilds(holder) {
    const [pr, sr, pay, wk] = await Promise.all([
      sb.from("hk_projects").select("id,ref,title,site_location,status,contract_value,start_date,target_date").eq("client_id", user.id).neq("status", "cancelled").order("created_at", { ascending: false }),
      sb.from("hk_project_stages").select("project_id,phase,status,amount_due,due_date,sort_order").order("sort_order"),
      sb.from("hk_payments").select("project_id,amount").eq("direction", "in"),
      sb.rpc("hk_my_completed_work")
    ]);
    if (pr.error || !pr.data || !pr.data.length) return;
    const work = Array.isArray(wk.data) ? wk.data : [];
    const stText = { pending: "Not started", in_progress: "In progress", done: "Completed" };
    const [rep, ck] = await Promise.all([
      sb.from("hk_site_reports").select("id,project_id,title,body,created_at,hk_site_report_media(url,caption)").order("created_at", { ascending: false }).limit(40),
      sb.from("hk_checklist").select("project_id,label,done,sort_order").order("sort_order")
    ]);
    const sset = await sb.from("hk_settings").select("key,value");
    const pv = {}; (sset.data || []).forEach(x => { pv[x.key] = x.value; });
    pr.data.forEach(p => {
      const st = (sr.data || []).filter(x => x.project_id === p.id);
      const paid = (pay.data || []).filter(x => x.project_id === p.id).reduce((t, x) => t + Number(x.amount), 0);
      const mine = work.filter(w => w.project_id === p.id);
      const done = st.filter(x => x.status === "done").length;
      holder.append(h("article", { class: "req reveal in build-card" },
        h("div", { class: "req-top" }, h("span", { class: "ref", text: p.ref }), h("span", { class: "badge", text: p.status === "handed_over" ? "Handed over" : p.status === "completed" ? "Completed" : p.status === "on_hold" ? "On hold" : "Building" })),
        h("h3", { style: { margin: ".5rem 0 .2rem", fontSize: "1.15rem" }, text: p.title }),
        h("p", { class: "note", text: [p.site_location, p.target_date ? "Target " + new Date(p.target_date).toLocaleDateString() : ""].filter(Boolean).join(" · ") }),
        h("div", { class: "build-money" },
          h("div", null, h("b", { text: naira(p.contract_value) }), h("span", { text: "Contract value" })),
          h("div", null, h("b", { text: naira(paid) }), h("span", { text: "Paid so far" })),
          h("div", null, h("b", { text: naira(Math.max(0, Number(p.contract_value) - paid)) }), h("span", { text: "Balance" }))),
        (pv.pay_number ? h("div", { class: "pay-box" }, h("b", { text: "How to pay" }),
          h("p", { text: [pv.pay_bank, pv.pay_name, pv.pay_number].filter(Boolean).join(" · ") }),
          h("p", { class: "note", text: "Reference: " + p.ref + (pv.pay_note ? ". " + pv.pay_note : "") })) : null),
        h("div", { class: "build-bar" }, h("i", { style: { width: (st.length ? Math.round(100 * done / st.length) : 0) + "%" } })),
        h("div", { class: "build-stages" }, st.map(x => h("div", { class: "bs " + x.status },
          h("b", { text: phaseLabel[x.phase] || x.phase }), h("span", { text: stText[x.status] || x.status })))),
        (() => { const items = (ck.data || []).filter(x => x.project_id === p.id); return items.length ? h("div", null, h("h4", { class: "build-sub", text: "Getting started: " + items.filter(x => x.done).length + " of " + items.length + " done" }),
          h("ul", { class: "ck-list" }, items.map(x => h("li", { class: x.done ? "done" : "", text: (x.done ? "✓ " : "○ ") + x.label })))) : null; })(),
        (() => { const rs = (rep.data || []).filter(x => x.project_id === p.id); return rs.length ? h("div", null, h("h4", { class: "build-sub", text: "Site updates" }),
          rs.slice(0, 6).map(x => h("div", { class: "work msg" }, h("b", { text: x.title }), h("small", { text: new Date(x.created_at).toLocaleDateString() }), x.body ? h("p", { text: x.body }) : null,
            (x.hk_site_report_media || []).length ? h("div", { class: "work-photos" }, x.hk_site_report_media.map(m => { const u = safeImg(m.url); return u ? h("a", { href: u, target: "_blank", rel: "noopener" }, h("img", { src: u, alt: x.title, loading: "lazy" })) : null; })) : null))) : null; })(),
        h("h4", { class: "build-sub", text: "Completed craft work" }),
        mine.length ? h("div", { class: "work-grid" }, mine.map(w => h("div", { class: "work" },
          h("b", { text: w.craft }), h("small", { class: "by-sli", text: "Done by SLI HomeKey" }), h("small", { text: (phaseLabel[w.phase] || "") + (w.approved_at ? " · approved " + new Date(w.approved_at).toLocaleDateString() : "") }),
          w.note ? h("p", { text: w.note }) : null,
          (w.photos || []).length ? h("div", { class: "work-photos" }, w.photos.map(ph => { const u = safeImg(ph.url); return u ? h("a", { href: u, target: "_blank", rel: "noopener" }, h("img", { src: u, alt: ph.caption || w.craft + " finished work", loading: "lazy" })) : null; })) : null)))
        : h("p", { class: "note", text: "Finished and checked craft work will appear here once we have inspected and approved it on site." })));
    });
  }


  /* ---------- messages and documents from SLI HomeKey ---------- */
  async function renderInbox(holder) {
    const [m, d] = await Promise.all([
      sb.from("hk_client_messages").select("id,title,body,created_at").order("created_at", { ascending: false }).limit(5),
      sb.from("hk_client_documents").select("id,title,kind,url,created_at").eq("client_id", user.id).order("created_at", { ascending: false })
    ]);
    const msgs = m.data || [], docs = d.data || [];
    if (msgs.length) holder.append(h("section", { class: "inbox" }, h("h4", { class: "build-sub", text: "Messages from SLI HomeKey" }),
      msgs.map(x => h("div", { class: "work msg" }, h("b", { text: x.title }), h("small", { text: new Date(x.created_at).toLocaleDateString() }), x.body ? h("p", { text: x.body }) : null))));
    if (docs.length) holder.append(h("section", { class: "inbox" }, h("h4", { class: "build-sub", text: "Your documents" }),
      h("div", { class: "work-grid" }, docs.map(x => { const u = safeUrl(x.url); return h("a", { class: "work doc", href: u, target: "_blank", rel: "noopener" }, h("b", { text: x.title }), h("small", { text: x.kind + " · " + new Date(x.created_at).toLocaleDateString() }), h("span", { class: "by-sli", text: "Open" })); }))));
  }
  async function blockedNotice(holder) {
    const f = await sb.from("hk_client_flags").select("blocked").eq("client_id", user.id).maybeSingle();
    if (!f.data || !f.data.blocked) return false;
    holder.append(h("div", { class: "empty" }, h("p", { text: "Your account is paused. Please contact SLI HomeKey on WhatsApp to continue." }),
      h("a", { class: "btn btn-gold btn-sm", style: { marginTop: "1rem" }, href: "https://wa.me/" + HK.WHATSAPP, target: "_blank", rel: "noopener", text: "Chat on WhatsApp" })));
    return true;
  }

  /* ---------- my requests ---------- */
  async function viewMine() {
    const holder = h("div", null, h("div", { class: "skeleton", style: { height: "140px" } }));
    $("#dbody").append(holder);
    const r = await sb.from("hk_requests").select("id,ref,status,building_type,crafts,package,site_location,budget,created_at,admin_note").eq("user_id", user.id).order("created_at", { ascending: false });
    clear(holder);
    if (r.error) return holder.append(h("div", { class: "empty", text: "Could not load your requests. Please refresh." }));
    if (await blockedNotice(holder)) return;
    await renderInbox(holder);
    await renderBuilds(holder);
    if (!r.data.length) return holder.append(h("div", { class: "empty" }, h("p", { text: "You have not sent a request yet." }), h("button", { class: "btn btn-gold btn-sm", style: { marginTop: "1rem" }, type: "button", text: "Make my first request", onclick: () => viewDash("new") })));
    r.data.forEach(q => {
      const bt = catalog.buildBySlug[q.building_type];
      const idx = Math.max(0, STATUSES.findIndex(s => s[0] === q.status));
      const closed = q.status === "closed";
      const wa = "https://wa.me/" + HK.WHATSAPP + "?text=" + encodeURIComponent("Hello SLI HomeKey, I am asking about my request " + q.ref);
      holder.append(h("article", { class: "req reveal in" },
        h("div", { class: "req-top" }, h("span", { class: "ref", text: q.ref }), h("span", { class: "badge", text: closed ? "Closed" : (STATUSES[idx] || STATUSES[0])[1] })),
        h("h3", { style: { margin: ".5rem 0 .2rem", fontSize: "1.1rem" }, text: bt ? bt.name : "Custom build" }),
        h("p", { class: "note", text: [q.site_location, new Date(q.created_at).toLocaleDateString()].filter(Boolean).join(" · ") }),
        closed ? null : h("div", { class: "timeline" }, STATUSES.map((s, i) => h("span", { class: i <= idx ? "done" : "", text: s[1] }))),
        h("div", { class: "tags" }, (q.crafts || []).map(s => h("span", { text: (catalog.craftBySlug[s] || { name: s }).name }))),
        q.admin_note ? h("p", { class: "note", style: { marginTop: ".8rem" }, text: "Message from SLI HomeKey: " + q.admin_note }) : null,
        h("div", { style: { marginTop: "1rem" } }, h("a", { class: "btn btn-ghost btn-sm", href: wa, target: "_blank", rel: "noopener", text: "Chat on WhatsApp" }))));
    });
  }

  /* ---------- boot ---------- */
  $("#signOut").addEventListener("click", async () => { await sb.auth.signOut(); user = null; wiz = null; viewAuth("in", "You have signed out."); });
  sb.auth.onAuthStateChange((ev) => { if (ev === "PASSWORD_RECOVERY") viewNewPassword(); });
  const s = await sb.auth.getSession();
  if (s.data.session && !/type=recovery/.test(location.hash)) { user = s.data.session.user; viewDash(); }
  else if (!/type=recovery/.test(location.hash)) viewAuth(new URLSearchParams(location.search).get("mode") === "in" ? "in" : "up");
})();
