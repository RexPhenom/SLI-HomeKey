(function () {
  "use strict";
  var cfg = window.HK;
  var sb = window.supabase.createClient(cfg.SUPABASE_URL, cfg.SUPABASE_KEY);
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var esc = function (s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  };
  var safeUrl = function (u) { u = String(u || "").trim(); return /^(https?:\/\/|#|\/)/i.test(u) ? u : ""; };
  var PHASES = [
    ["pre-build", "Plans & Approvals"], ["structure", "Foundation to Roof"], ["services", "Power & Water"],
    ["finishing", "Finishing"], ["furniture", "Furniture & Comfort"], ["exterior", "Fence, Gate & Compound"], ["handover", "Handover"]
  ];
  var STATUSES = ["new", "contacted", "quoted", "in_progress", "completed", "closed"];
  var S = { user: null, tab: "projects", crafts: [], counts: {}, mPage: 0, mCraft: "", mTerm: "", rPage: 0 };
  var MPAGE = 30, RPAGE = 25;

  function toast(t, bad) {
    var d = document.createElement("div"); d.className = "toast" + (bad ? " err" : ""); d.textContent = t;
    document.body.appendChild(d); setTimeout(function () { d.remove(); }, 3200);
  }
  function fail(err) { console.error(err); toast((err && err.message) || "Something went wrong", true); }

  /* ---------- modal + generic form ---------- */
  function closeModal() { $("#modal").classList.remove("open"); $("#modalBox").innerHTML = ""; }
  $("#modal").addEventListener("mousedown", function (e) { if (e.target.id === "modal") closeModal(); });
  function openModal(html) {
    $("#modalBox").innerHTML = '<button class="modal-x" data-close>×</button>' + html;
    $("#modal").classList.add("open");
    $("#modalBox").querySelector("[data-close]").onclick = closeModal;
  }

  // fields: {name,label,type,options,value,hint,required}
  function openForm(o) {
    var html = "<h3 style='margin-bottom:1rem'>" + esc(o.title) + '</h3><form id="gform"><div class="form-grid">';
    o.fields.forEach(function (f) {
      var v = f.value == null ? "" : f.value, id = "g_" + f.name, h = "";
      if (f.type === "textarea") h = '<textarea id="' + id + '" name="' + f.name + '"' + (f.required ? " required" : "") + ">" + esc(v) + "</textarea>";
      else if (f.type === "select") h = '<select id="' + id + '" name="' + f.name + '">' + f.options.map(function (op) {
        return '<option value="' + esc(op[0]) + '"' + (String(op[0]) === String(v) ? " selected" : "") + ">" + esc(op[1]) + "</option>";
      }).join("") + "</select>";
      else if (f.type === "checkbox") h = '<input type="checkbox" id="' + id + '" name="' + f.name + '"' + (v ? " checked" : "") + ">";
      else if (f.type === "file") h = '<input type="file" id="' + id + '" name="' + f.name + '" accept="image/jpeg,image/png,image/webp">' + (v ? '<span class="hint">Current photo set. Choose a file to replace it.</span>' : "");
      else h = '<input id="' + id + '" name="' + f.name + '" type="' + (f.type || "text") + '" value="' + esc(v) + '"' + (f.required ? " required" : "") + (f.step ? ' step="' + f.step + '"' : "") + (f.min != null ? ' min="' + f.min + '"' : "") + (f.max != null ? ' max="' + f.max + '"' : "") + ">";
      html += '<div class="field ' + (f.full ? "full " : "") + (f.type === "checkbox" ? "check" : "") + '"><label for="' + id + '">' + esc(f.label) + "</label>" + h + (f.hint ? '<span class="hint">' + esc(f.hint) + "</span>" : "") + "</div>";
    });
    html += '</div><div style="margin-top:1.2rem;display:flex;gap:.6rem;flex-wrap:wrap"><button class="btn btn-gold" id="gsave" type="submit">' + esc(o.saveLabel || "Save") + "</button>" +
      (o.onDelete ? '<button class="btn btn-danger" id="gdel" type="button">Delete</button>' : "") + "</div></form>";
    openModal(html);
    var form = $("#gform");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var vals = {};
      o.fields.forEach(function (f) {
        var el = form.elements[f.name];
        if (f.type === "checkbox") vals[f.name] = el.checked;
        else if (f.type === "file") vals[f.name] = el.files[0] || null;
        else vals[f.name] = el.value.trim();
      });
      var b = $("#gsave"); b.disabled = true;
      Promise.resolve(o.onSave(vals)).then(function () { closeModal(); }).catch(function (err) { b.disabled = false; fail(err); });
    });
    if (o.onDelete) $("#gdel").onclick = function () {
      if (!confirm(o.confirmDelete || "Delete this? This cannot be undone.")) return;
      Promise.resolve(o.onDelete()).then(function () { closeModal(); }).catch(fail);
    };
  }

  function uploadImage(file, folder) {
    if (!file) return Promise.resolve(null);
    if (file.size > 5 * 1024 * 1024) return Promise.reject(new Error("Image must be under 5 MB"));
    var ext = ({ "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" })[file.type];
    if (!ext) return Promise.reject(new Error("Use a JPG, PNG or WebP image"));
    var path = folder + "/" + crypto.randomUUID() + "." + ext;
    return sb.storage.from("hk-media").upload(path, file, { contentType: file.type }).then(function (r) {
      if (r.error) throw r.error;
      return sb.storage.from("hk-media").getPublicUrl(path).data.publicUrl;
    });
  }
  var unwrap = function (r) { if (r.error) throw r.error; return r; };
  var slugify = function (s) { return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, ""); };
  var phaseName = function (k) { var p = PHASES.filter(function (x) { return x[0] === k; })[0]; return p ? p[1] : k; };

  /* ---------- auth ---------- */
  function viewLogin(msg) {
    $("#app").innerHTML = '<div class="login"><img src="assets/brand.png" alt=""><h2>Admin sign in</h2>' +
      '<p style="color:var(--muted);font-size:.85rem;margin-bottom:1rem">Sign in with your admin email and password. If you cannot remember it, tap Forgot password and open the email link on this same website address.</p><form id="lf">' +
      '<div class="field"><label for="le">Email</label><input id="le" type="email" required autocomplete="username"></div>' +
      '<div class="field"><label for="lp">Password</label><input id="lp" type="password" required minlength="6" autocomplete="current-password"></div>' +
      '<button class="btn btn-gold" id="lb" type="submit">Sign in</button>' +
      '<button class="btn btn-ghost btn-sm" id="lfp" type="button">Forgot password?</button></form>' +
      '<div id="lm" class="msg err" ' + (msg ? "" : "hidden") + ">" + esc(msg || "") + "</div></div>";
    var say = function (t, ok) { var m = $("#lm"); m.hidden = false; m.className = "msg " + (ok ? "ok" : "err"); m.textContent = t; };
    $("#lf").addEventListener("submit", function (e) {
      e.preventDefault();
      var lockUntil = Number(sessionStorage.getItem("hk_lock") || 0);
      if (Date.now() < lockUntil) return say("Too many wrong attempts. Wait " + Math.ceil((lockUntil - Date.now()) / 1000) + " seconds and try again.");
      $("#lb").disabled = true;
      sb.auth.signInWithPassword({ email: $("#le").value.trim(), password: $("#lp").value }).then(function (r) {
        $("#lb").disabled = false;
        if (r.error) {
          var fails = Number(sessionStorage.getItem("hk_fail") || 0) + 1; sessionStorage.setItem("hk_fail", String(fails));
          if (fails >= 5) { sessionStorage.setItem("hk_lock", String(Date.now() + Math.min(900, 30 * Math.pow(2, fails - 5)) * 1000)); }
          var m = /invalid login/i.test(r.error.message) ? "Wrong email or password. Check them, or tap Forgot password to reset." : r.error.message;
          return say(m);
        }
        sessionStorage.removeItem("hk_fail"); sessionStorage.removeItem("hk_lock"); boot();
      });
    });
    $("#lfp").onclick = function () {
      var email = $("#le").value.trim();
      if (!email) return say("Type your email above first, then tap Forgot password again.");
      var back = location.origin + location.pathname;
      sb.auth.resetPasswordForEmail(email, { redirectTo: back }).then(function (r) {
        if (r.error) return say(r.error.message);
        say("If that email has an account, a reset link is on its way. Open it on this device and you will be asked for a new password.", true);
      });
    };
  }

  function viewNewPassword() {
    $("#app").innerHTML = '<div class="login"><img src="assets/brand.png" alt=""><h2>Set a new password</h2><form id="nf">' +
      '<div class="field"><label for="np">New password (at least 8 characters)</label><input id="np" type="password" required minlength="8" autocomplete="new-password"></div>' +
      '<button class="btn btn-gold" id="nb" type="submit">Save password</button></form><div id="nm" class="msg err" hidden></div></div>';
    $("#nf").addEventListener("submit", function (e) {
      e.preventDefault(); $("#nb").disabled = true;
      sb.auth.updateUser({ password: $("#np").value }).then(function (r) {
        $("#nb").disabled = false;
        if (r.error) { var m = $("#nm"); m.hidden = false; m.textContent = r.error.message; return; }
        toast("Password updated");
        history.replaceState(null, "", location.pathname);
        boot();
      });
    });
  }

  function viewNoAccess(user) {
    $("#app").innerHTML = '<div class="login"><img src="assets/brand.png" alt=""><h2>No admin access yet</h2>' +
      "<p style='color:var(--muted);font-size:.9rem'>You are signed in as <b>" + esc(user.email) + "</b>, but this account is not an admin. " +
      "The site owner can grant access by running this in the Supabase SQL editor:</p>" +
      "<pre>insert into public.hk_admins (user_id) values ('" + esc(user.id) + "');</pre>" +
      '<button class="btn btn-ghost" id="so" type="button" style="width:100%">Sign out</button></div>';
    $("#so").onclick = function () { sb.auth.signOut().then(function () { viewLogin(); }); };
  }

  function boot() {
    sb.auth.getSession().then(function (r) {
      var s = r.data.session;
      if (!s) return viewLogin();
      S.user = s.user;
      sb.from("hk_admins").select("user_id").eq("user_id", s.user.id).maybeSingle().then(function (a) {
        if (a.error || !a.data) return viewNoAccess(s.user);
        sb.auth.mfa.getAuthenticatorAssuranceLevel().then(function (m) {
          if (m.data && m.data.nextLevel === "aal2" && m.data.currentLevel !== "aal2") return viewMfa();
          if (!sessionStorage.getItem("hk_signed")) { sessionStorage.setItem("hk_signed", "1"); logAct(null, "Admin signed in", s.user.email); }
          idleStart(); viewApp();
        });
      });
    });
  }

  /* ---------- shell ---------- */
  function viewApp() {
    $("#app").innerHTML = '<div class="ad-shell"><aside class="ad-side" id="side"><div class="brand"><img src="assets/brand.png" alt=""><span>SLI <span class="gold">HomeKey</span><small>Admin</small></span></div>' +
      '<nav class="side-nav" id="tabs"></nav>' +
      '<div class="side-foot"><a class="btn btn-ghost btn-sm" href="index.html" target="_blank" rel="noopener">View site</a><button class="btn btn-ghost btn-sm" id="pw">Change password</button><button class="btn btn-ghost btn-sm" id="out">Sign out</button></div></aside>' +
      '<div class="side-scrim" id="scrim"></div><main class="ad-main"><div class="ad-mobile"><button class="btn btn-ghost btn-sm" id="menu">☰ Menu</button><b id="curTab"></b></div><div class="kpis" id="kpis"></div><div id="pane"></div></main></div>';
    $("#menu").onclick = function () { document.body.classList.toggle("menu-open"); };
    $("#scrim").onclick = function () { document.body.classList.remove("menu-open"); };
    $("#out").onclick = function () { sb.auth.signOut().then(function () { viewLogin(); }); };
    $("#pw").onclick = function () {
      openModal("<h3 style='margin-bottom:1rem'>Change password</h3><form id=\"pf\"><div class=\"field\"><label for=\"p1\">New password (8 characters or more)</label><input id=\"p1\" type=\"password\" minlength=\"8\" required autocomplete=\"new-password\"></div>" +
        "<div class=\"field\"><label for=\"p2\">Repeat new password</label><input id=\"p2\" type=\"password\" minlength=\"8\" required autocomplete=\"new-password\"></div><button class=\"btn btn-gold\" id=\"psave\" type=\"submit\">Save password</button></form>");
      $("#pf").addEventListener("submit", function (e) {
        e.preventDefault();
        if ($("#p1").value !== $("#p2").value) return toast("The two passwords do not match", true);
        $("#psave").disabled = true;
        sb.auth.updateUser({ password: $("#p1").value }).then(function (r) {
          if (r.error) { $("#psave").disabled = false; return fail(r.error); }
          closeModal(); toast("Password changed");
        });
      });
    };
    $("#tabs").addEventListener("click", function (e) {
      var b = e.target.closest("button"); if (!b) return; S.tab = b.dataset.t; document.body.classList.remove("menu-open"); drawTabs(); route();
    });
    sb.rpc("hk_my_role").then(function (r) { S.role = r.data || "staff"; if (S.role !== "owner" && OWNER_TABS.indexOf(S.tab) > -1) S.tab = "projects"; drawTabs(); return loadCrafts(); }).then(route);
  }
  var TABS = [["projects", "Projects"], ["engaged", "Engaged work"], ["pays", "Payments"], ["reqs", "Requests"], ["alerts", "Alerts"], ["clients", "Clients"], ["rel", "Relationships"], ["days", "Important days"], ["land", "Land sellers"], ["msgs", "Messages"], ["men", "Craftsmen"], ["crafts", "Crafts"], ["btypes", "Building types"], ["pkgs", "Packages"], ["banners", "Banners"], ["settings", "Pricing and payment"], ["manual", "Manual tools"], ["data", "Backup and export"], ["security", "Security"], ["team", "Team"], ["log", "Activity"]];
  var OWNER_TABS = ["pays", "clients", "rel", "days", "msgs", "settings", "team", "data", "security"];
  function drawTabs() {
    $("#tabs").innerHTML = TABS.filter(function (t) { return S.role === "owner" || OWNER_TABS.indexOf(t[0]) < 0; }).map(function (t) { return '<button data-t="' + t[0] + '" class="' + (S.tab === t[0] ? "on" : "") + '">' + t[1] + "</button>"; }).join("");
    var cur = TABS.filter(function (t) { return t[0] === S.tab; })[0]; if ($("#curTab") && cur) $("#curTab").textContent = cur[1];
  }
  function route() { ({ alerts: paneAlerts, team: paneTeam, settings: paneSettings, clients: paneClients, rel: paneRelations, days: paneDays, land: paneLand, msgs: paneMessages, projects: paneProjects, engaged: paneEngaged, pays: panePayments, log: paneActivity, crafts: paneCrafts, men: paneMen, btypes: paneBtypes, pkgs: panePkgs, banners: paneBanners, reqs: paneReqs, manual: paneManual, data: paneData, security: paneSecurity })[S.tab](); }

  function loadCrafts() {
    return Promise.all([
      sb.from("hk_crafts").select("*").order("sort_order").order("name"),
      sb.rpc("hk_craft_counts"),
      sb.from("hk_requests").select("id", { count: "exact", head: true }).eq("status", "new"),
      sb.from("hk_craftsmen").select("id", { count: "exact", head: true }),
      sb.from("hk_projects").select("id", { count: "exact", head: true }).in("status", ["planning", "active"]),
      sb.from("hk_assignments").select("id", { count: "exact", head: true }).eq("status", "delivered"),
      sb.from("hk_snags").select("id", { count: "exact", head: true }).eq("status", "open")
    ]).then(function (r) {
      unwrap(r[0]);
      S.crafts = r[0].data; S.counts = {};
      (r[1].data || []).forEach(function (c) { S.counts[c.craft_id] = Number(c.total); });
      $("#kpis").innerHTML = [[r[4].count || 0, "Live projects"], [r[5].count || 0, "Awaiting approval"], [r[6].count || 0, "Open snags"], [r[2].count || 0, "New requests"], [r[3].count || 0, "Craftsmen"]]
        .map(function (k) { return '<div class="kpi"><b>' + k[0] + "</b><span>" + k[1] + "</span></div>"; }).join("");
    }).catch(fail);
  }

  /* ---------- crafts pane ---------- */
  function craftForm(c) {
    var isNew = !c;
    c = c || { icon: "🔨", phase: "structure", sort_order: (S.crafts.length ? Math.max.apply(null, S.crafts.map(function (x) { return x.sort_order; })) + 1 : 1), is_active: true };
    openForm({
      title: isNew ? "Add a craft" : "Edit craft",
      fields: [
        { name: "name", label: "Craft name *", required: true, full: true, value: c.name },
        { name: "icon", label: "Icon (emoji)", value: c.icon, hint: "Used when there is no photo" },
        { name: "phase", label: "Build stage", type: "select", options: PHASES, value: c.phase },
        { name: "sort_order", label: "Order on the page", type: "number", value: c.sort_order, hint: "Smaller numbers show first" },
        { name: "is_active", label: "Show on website", type: "checkbox", value: c.is_active },
        { name: "description", label: "Short description", type: "textarea", full: true, value: c.description },
        { name: "photo", label: "Photo (optional)", type: "file", full: true, value: c.image_url, hint: "Landscape or portrait both work. The photo fills the whole card." },
        { name: "image_link", label: "Or paste a photo link (https)", full: true, value: "", hint: "Used only if you do not choose a file above" }
      ],
      onSave: function (v) {
        if (v.name.length < 2) throw new Error("Enter a craft name");
        return uploadImage(v.photo, "crafts").then(function (url) {
          var row = { name: v.name, icon: v.icon || "🔨", phase: v.phase, sort_order: parseInt(v.sort_order, 10) || 0, is_active: v.is_active, description: v.description || null };
          if (!url && /^https:\/\//i.test(v.image_link || "")) url = v.image_link;
          if (url) row.image_url = url;
          if (isNew) { row.slug = slugify(v.name) + "-" + Math.random().toString(36).slice(2, 6); return sb.from("hk_crafts").insert(row).then(unwrap); }
          return sb.from("hk_crafts").update(row).eq("id", c.id).then(unwrap);
        }).then(function () { toast("Saved"); return loadCrafts(); }).then(route);
      },
      onDelete: isNew ? null : function () {
        return sb.from("hk_crafts").delete().eq("id", c.id).then(unwrap).then(function () { toast("Craft deleted"); return loadCrafts(); }).then(route);
      },
      confirmDelete: isNew ? "" : "Delete \"" + c.name + "\" and its " + (S.counts[c.id] || 0) + " craftsmen? This cannot be undone. (Tip: switch off \"Show on website\" to hide it instead.)"
    });
  }
  function paneCrafts() {
    $("#pane").innerHTML = '<div class="bar"><button class="btn btn-gold btn-sm" id="addC">+ Add craft</button></div><div class="rows">' +
      S.crafts.map(function (c) {
        var img = safeUrl(c.image_url) || (/^[a-z0-9-]+$/.test(c.slug || "") ? "assets/crafts/" + c.slug + ".svg" : "");
        return '<div class="row' + (c.is_active ? "" : " off") + '"><div class="ico"' + (img ? ' style="background-image:url(\'' + esc(encodeURI(img)) + '\')"' : "") + ">" + (img ? "" : esc(c.icon || "🔨")) + "</div>" +
          '<div class="grow"><b>' + esc(c.name) + (c.is_active ? "" : '<span class="badge">hidden</span>') + "</b><small>" + esc(phaseName(c.phase)) + " · " + (S.counts[c.id] || 0) + " craftsmen · order " + c.sort_order + "</small></div>" +
          '<div class="acts"><button class="btn btn-ghost btn-sm" data-edit="' + c.id + '">Edit</button><button class="btn btn-ghost btn-sm" data-men="' + c.id + '">Craftsmen</button></div></div>';
      }).join("") + "</div>";
    $("#addC").onclick = function () { craftForm(); };
    $("#pane").onclick = function (e) {
      var ed = e.target.closest("[data-edit]"), mn = e.target.closest("[data-men]");
      if (ed) craftForm(S.crafts.filter(function (c) { return c.id === ed.dataset.edit; })[0]);
      if (mn) { S.mCraft = mn.dataset.men; S.mPage = 0; S.mTerm = ""; S.tab = "men"; drawTabs(); route(); }
    };
  }

  /* ---------- craftsmen pane ---------- */
  var craftOptions = function (all) {
    return (all ? [["", "All crafts"]] : []).concat(S.crafts.map(function (c) { return [c.id, c.name]; }));
  };
  function paneMen() {
    $("#pane").innerHTML = '<div class="bar"><select id="mc">' + craftOptions(true).map(function (o) {
      return '<option value="' + esc(o[0]) + '"' + (o[0] === S.mCraft ? " selected" : "") + ">" + esc(o[1]) + "</option>";
    }).join("") + '</select><input class="search" id="mq" type="search" placeholder="Search name or city" value="' + esc(S.mTerm) + '">' +
      '<button class="btn btn-gold btn-sm" id="addM">+ Add</button><button class="btn btn-ghost btn-sm" id="bulkM">Bulk add</button></div>' +
      '<div class="rows" id="mrows"><p class="empty">Loading…</p></div><div class="pager" id="mpager"></div>';
    $("#mc").onchange = function (e) { S.mCraft = e.target.value; S.mPage = 0; drawMen(); };
    var t; $("#mq").oninput = function (e) { clearTimeout(t); var v = e.target.value; t = setTimeout(function () { S.mTerm = v.replace(/[^\p{L}\p{N} '\-]/gu, "").trim(); S.mPage = 0; drawMen(); }, 300); };
    $("#addM").onclick = function () { manForm(); };
    $("#bulkM").onclick = bulkForm;
    drawMen();
  }
  function drawMen() {
    var q = sb.from("hk_craftsmen").select("*", { count: "exact" }).order("created_at", { ascending: false }).range(S.mPage * MPAGE, S.mPage * MPAGE + MPAGE - 1);
    if (S.mCraft) q = q.eq("craft_id", S.mCraft);
    if (S.mTerm) q = q.or("full_name.ilike.%" + S.mTerm + "%,city.ilike.%" + S.mTerm + "%");
    q.then(function (r) {
      if (r.error) return fail(r.error);
      var names = {}; S.crafts.forEach(function (c) { names[c.id] = c.name; });
      $("#mrows").innerHTML = r.data.length ? r.data.map(function (m) {
        return '<div class="row' + (m.is_active ? "" : " off") + '"><div class="ico" style="font-size:1.1rem;font-weight:700;color:var(--gold)">' + esc(m.full_name.charAt(0).toUpperCase()) + "</div>" +
          '<div class="grow"><b>' + esc(m.full_name) + (m.is_verified ? '<span class="badge">✓ verified</span>' : "") + (m.is_active ? "" : '<span class="badge">hidden</span>') + "</b><small>" +
          esc(names[m.craft_id] || "") + (m.city ? " · " + esc(m.city) : "") + "</small></div>" +
          '<div class="acts"><button class="btn btn-ghost btn-sm" data-edit="' + m.id + '">Edit</button></div></div>';
      }).join("") : '<p class="empty">No craftsmen yet. Use Add or Bulk add.</p>';
      var pages = Math.max(1, Math.ceil((r.count || 0) / MPAGE));
      $("#mpager").innerHTML = '<button class="btn btn-ghost btn-sm" id="pp"' + (S.mPage === 0 ? " disabled" : "") + '>← Prev</button><span>Page ' + (S.mPage + 1) + " of " + pages + " · " + (r.count || 0) + ' total</span><button class="btn btn-ghost btn-sm" id="pn"' + (S.mPage + 1 >= pages ? " disabled" : "") + ">Next →</button>";
      $("#pp").onclick = function () { S.mPage--; drawMen(); };
      $("#pn").onclick = function () { S.mPage++; drawMen(); };
      $("#mrows").onclick = function (e) {
        var b = e.target.closest("[data-edit]"); if (!b) return;
        var m = r.data.filter(function (x) { return x.id === b.dataset.edit; })[0];
        sb.from("hk_craftsmen_private").select("phone,email,source,id_note").eq("craftsman_id", m.id).maybeSingle().then(function (p) { manForm(m, p.data || {}); });
      };
    });
  }
  function manForm(m, priv) {
    var isNew = !m; m = m || { craft_id: S.mCraft || (S.crafts[0] && S.crafts[0].id), is_active: true, rating: 0 }; priv = priv || {};
    openForm({
      title: isNew ? "Add craftsman" : "Edit craftsman",
      fields: [
        { name: "craft_id", label: "Craft *", type: "select", options: craftOptions(false), value: m.craft_id },
        { name: "full_name", label: "Full name *", required: true, value: m.full_name },
        { name: "phone", label: "Phone (private, admin only)", value: priv.phone },
        { name: "city", label: "City / town", value: m.city },
        { name: "state", label: "State", value: m.state },
        { name: "years_experience", label: "Years of experience", type: "number", min: 0, max: 70, value: m.years_experience },
        { name: "rating", label: "Rating (0 to 5)", type: "number", step: "0.1", min: 0, max: 5, value: m.rating },
        { name: "is_verified", label: "Verified", type: "checkbox", value: m.is_verified },
        { name: "is_active", label: "Show on website", type: "checkbox", value: m.is_active },
        { name: "bio", label: "Short bio", type: "textarea", full: true, value: m.bio },
        { name: "email", label: "Email (private)", type: "email", value: priv.email, hint: "Never shown to the public" },
        { name: "source", label: "Where this contact came from", value: priv.source, full: true },
        { name: "id_note", label: "Private note (ID checked, referee, etc.)", type: "textarea", full: true, value: priv.id_note, hint: "Never shown to the public" },
        { name: "photo", label: "Photo (optional)", type: "file", full: true, value: m.photo_url }
      ],
      onSave: function (v) {
        if (v.full_name.length < 2) throw new Error("Enter a name");
        return uploadImage(v.photo, "craftsmen").then(function (url) {
          var row = {
            craft_id: v.craft_id, full_name: v.full_name, city: v.city || null, state: v.state || null,
            years_experience: v.years_experience === "" ? null : parseInt(v.years_experience, 10),
            rating: Math.min(5, Math.max(0, parseFloat(v.rating) || 0)), is_verified: v.is_verified, is_active: v.is_active, bio: v.bio || null
          };
          if (url) row.photo_url = url;
          var id = isNew ? crypto.randomUUID() : m.id;
          var save = isNew ? sb.from("hk_craftsmen").insert(Object.assign({ id: id }, row)) : sb.from("hk_craftsmen").update(row).eq("id", id);
          return save.then(unwrap).then(function () {
            return sb.from("hk_craftsmen_private").upsert({ craftsman_id: id, phone: v.phone || null, email: v.email || null, source: v.source || null, id_note: v.id_note || null }).then(unwrap);
          });
        }).then(function () { toast("Saved"); return loadCrafts(); }).then(drawMen);
      },
      onDelete: isNew ? null : function () {
        return sb.from("hk_craftsmen").delete().eq("id", m.id).then(unwrap).then(function () { toast("Deleted"); return loadCrafts(); }).then(drawMen);
      },
      confirmDelete: isNew ? "" : "Delete " + m.full_name + "? This cannot be undone."
    });
  }
  function bulkForm() {
    openForm({
      title: "Bulk add craftsmen",
      saveLabel: "Add all",
      fields: [
        { name: "craft_id", label: "Craft *", type: "select", options: craftOptions(false), value: S.mCraft || (S.crafts[0] && S.crafts[0].id), full: true },
        { name: "lines", label: "One person per line", type: "textarea", full: true, required: true, hint: "Format: Name, Phone, City, State. Phone, city and state are optional. Up to 500 lines." }
      ],
      onSave: function (v) {
        var rows = v.lines.split(/\r?\n/).map(function (l) { return l.trim(); }).filter(Boolean).slice(0, 500).map(function (l) {
          var p = l.split(",").map(function (x) { return x.trim(); });
          return { id: crypto.randomUUID(), name: p[0], phone: p[1] || null, city: p[2] || null, state: p[3] || null };
        }).filter(function (r) { return r.name && r.name.length >= 2 && r.name.length <= 100; });
        if (!rows.length) throw new Error("No valid lines found");
        var chunks = [], i; for (i = 0; i < rows.length; i += 100) chunks.push(rows.slice(i, i + 100));
        return chunks.reduce(function (p, ch) {
          return p.then(function () {
            return sb.from("hk_craftsmen").insert(ch.map(function (r) { return { id: r.id, craft_id: v.craft_id, full_name: r.name, city: r.city, state: r.state }; })).then(unwrap).then(function () {
              var ph = ch.filter(function (r) { return r.phone; }).map(function (r) { return { craftsman_id: r.id, phone: r.phone }; });
              return ph.length ? sb.from("hk_craftsmen_private").insert(ph).then(unwrap) : null;
            });
          });
        }, Promise.resolve()).then(function () { toast(rows.length + " craftsmen added"); return loadCrafts(); }).then(drawMen);
      }
    });
  }

  /* ---------- packages pane ---------- */
  function pkgForm(p) {
    var isNew = !p;
    p = p || { features: [], sort_order: 0, is_active: true };
    openForm({
      title: isNew ? "Add package" : "Edit package",
      fields: [
        { name: "name", label: "Package name *", required: true, value: p.name },
        { name: "tagline", label: "Tagline", value: p.tagline },
        { name: "sort_order", label: "Order", type: "number", value: p.sort_order },
        { name: "is_active", label: "Show on website", type: "checkbox", value: p.is_active },
        { name: "features", label: "What is included (one per line)", type: "textarea", full: true, value: (p.features || []).join("\n") }
      ],
      onSave: function (v) {
        if (v.name.length < 2) throw new Error("Enter a package name");
        var row = { name: v.name, tagline: v.tagline || null, sort_order: parseInt(v.sort_order, 10) || 0, is_active: v.is_active,
          features: v.features.split(/\r?\n/).map(function (x) { return x.trim(); }).filter(Boolean).slice(0, 12) };
        if (isNew) row.slug = slugify(v.name) || ("pkg-" + Math.random().toString(36).slice(2, 6));
        var q = isNew ? sb.from("hk_packages").insert(row) : sb.from("hk_packages").update(row).eq("id", p.id);
        return q.then(unwrap).then(function () { toast("Saved"); panePkgs(); });
      },
      onDelete: isNew ? null : function () { return sb.from("hk_packages").delete().eq("id", p.id).then(unwrap).then(function () { toast("Deleted"); panePkgs(); }); },
      confirmDelete: "Delete this package?"
    });
  }
  function panePkgs() {
    $("#pane").innerHTML = '<div class="bar"><button class="btn btn-gold btn-sm" id="addP">+ Add package</button></div><div class="rows" id="prows"><p class="empty">Loading…</p></div>';
    $("#addP").onclick = function () { pkgForm(); };
    sb.from("hk_packages").select("*").order("sort_order").then(function (r) {
      if (r.error) return fail(r.error);
      $("#prows").innerHTML = r.data.length ? r.data.map(function (p) {
        return '<div class="row' + (p.is_active ? "" : " off") + '"><div class="grow"><b>' + esc(p.name) + (p.is_active ? "" : '<span class="badge">hidden</span>') + "</b><small>" + esc(p.tagline || "") + " · " + (p.features || []).length + ' items</small></div>' +
          '<div class="acts"><button class="btn btn-ghost btn-sm" data-edit="' + p.id + '">Edit</button></div></div>';
      }).join("") : '<p class="empty">No packages yet.</p>';
      $("#prows").onclick = function (e) {
        var x = e.target.closest("[data-edit]"); if (x) pkgForm(r.data.filter(function (y) { return y.id === x.dataset.edit; })[0]);
      };
    });
  }

  /* ---------- banners pane ---------- */
  var toLocal = function (iso) { if (!iso) return ""; var d = new Date(iso); d.setMinutes(d.getMinutes() - d.getTimezoneOffset()); return d.toISOString().slice(0, 16); };
  function bannerForm(b) {
    var isNew = !b; b = b || { position: "floating", is_active: true, sort_order: 0 };
    openForm({
      title: isNew ? "Add banner" : "Edit banner",
      fields: [
        { name: "message", label: "Headline *", required: true, full: true, value: b.message },
        { name: "eyebrow", label: "Small label above", value: b.eyebrow, hint: "e.g. Now building in Uyo" },
        { name: "subtitle", label: "Short line under the headline", full: true, value: b.subtitle },
        { name: "image", label: "Photo of real people building (optional)", type: "file", value: b.image_url, full: true },
        { name: "theme", label: "Colour", type: "select", value: b.theme || "gold", options: [["gold", "Gold"], ["navy", "Navy"], ["emerald", "Emerald"], ["royal", "Royal blue"], ["wine", "Wine"], ["sunset", "Sunset"]] },
        { name: "effect", label: "Effect", type: "select", value: b.effect || "slide", options: [["slide", "Slide in"], ["shine", "Gold shine"], ["float", "Float"], ["pulse", "Pulse button"], ["tilt", "3D tilt"], ["sparkle", "Sparkle"], ["zoom", "Slow zoom"]] },
        { name: "cta_label", label: "Button text", value: b.cta_label, hint: "e.g. Start my build" },
        { name: "link_url", label: "Button link", value: b.link_url, hint: "#request or https://…" },
        { name: "position", label: "Where", type: "select", options: [["floating", "Home banner stage (loops forever)"], ["top", "Top bar"], ["bottom", "Bottom bar"]], value: b.position },
        { name: "sort_order", label: "Order", type: "number", value: b.sort_order },
        { name: "starts_at", label: "Show from (optional)", type: "datetime-local", value: toLocal(b.starts_at) },
        { name: "ends_at", label: "Show until (optional)", type: "datetime-local", value: toLocal(b.ends_at) },
        { name: "is_active", label: "Active", type: "checkbox", value: b.is_active }
      ],
      onSave: function (v) {
        if (v.message.length < 3) throw new Error("Write a message");
        var link = v.link_url ? safeUrl(v.link_url) : "";
        if (v.link_url && !link) throw new Error("Link must start with #, / or https://");
        var row = { message: v.message, eyebrow: v.eyebrow || null, subtitle: v.subtitle || null, theme: v.theme, effect: v.effect, cta_label: v.cta_label || null, link_url: link || null, position: v.position, sort_order: parseInt(v.sort_order, 10) || 0, is_active: v.is_active,
          starts_at: v.starts_at ? new Date(v.starts_at).toISOString() : null, ends_at: v.ends_at ? new Date(v.ends_at).toISOString() : null };
        return uploadImage(v.image, "banners").then(function (url) {
          if (url) row.image_url = url;
          var p = isNew ? sb.from("hk_banners").insert(row) : sb.from("hk_banners").update(row).eq("id", b.id);
          return p.then(unwrap);
        }).then(function () { toast("Saved"); paneBanners(); });
      },
      onDelete: isNew ? null : function () { return sb.from("hk_banners").delete().eq("id", b.id).then(unwrap).then(function () { toast("Deleted"); paneBanners(); }); },
      confirmDelete: "Delete this banner?"
    });
  }
  function paneBanners() {
    $("#pane").innerHTML = '<div class="bar"><button class="btn btn-gold btn-sm" id="addB">+ Add banner</button></div><div class="rows" id="brows"><p class="empty">Loading…</p></div>';
    $("#addB").onclick = function () { bannerForm(); };
    sb.from("hk_banners").select("*").order("sort_order").then(function (r) {
      if (r.error) return fail(r.error);
      $("#brows").innerHTML = r.data.length ? r.data.map(function (b) {
        return '<div class="row' + (b.is_active ? "" : " off") + '"><div class="grow"><b>' + esc(b.message) + '</b><small>' + esc(b.position) + (b.cta_label ? " · button: " + esc(b.cta_label) : "") + (b.ends_at ? " · until " + new Date(b.ends_at).toLocaleDateString() : "") + "</small></div>" +
          '<div class="acts"><button class="btn btn-ghost btn-sm" data-edit="' + b.id + '">Edit</button></div></div>';
      }).join("") : '<p class="empty">No banners yet.</p>';
      $("#brows").onclick = function (e) {
        var x = e.target.closest("[data-edit]"); if (x) bannerForm(r.data.filter(function (y) { return y.id === x.dataset.edit; })[0]);
      };
    });
  }

  /* ---------- requests pane ---------- */
  /* ---------- building types ---------- */
  function loadBtypes() {
    return Promise.all([
      sb.from("hk_building_types").select("*").order("sort_order"),
      sb.from("hk_building_crafts").select("building_id,craft_id")
    ]).then(function (r) {
      if (r[0].error) throw r[0].error;
      if (r[1].error) throw r[1].error;
      S.btypes = r[0].data || []; S.blinks = r[1].data || [];
    });
  }
  function paneBtypes() {
    $("#pane").innerHTML = '<div class="bar"><button class="btn btn-gold btn-sm" id="addB">+ Add building type</button></div><div class="rows" id="brows"><p class="empty">Loading…</p></div>';
    $("#addB").onclick = function () { btypeForm(); };
    loadBtypes().then(function () {
      $("#brows").innerHTML = S.btypes.length ? S.btypes.map(function (b) {
        var n = S.blinks.filter(function (l) { return l.building_id === b.id; }).length;
        return '<div class="row"><div class="grow"><b>' + esc(b.name) + '</b> <small style="color:var(--muted)">' + esc(b.floors || "") + " · " + n + " crafts</small></div>" +
          '<span class="tag ' + (b.is_active ? "on" : "off") + '">' + (b.is_active ? "Active" : "Hidden") + '</span><button class="btn btn-ghost btn-sm" data-edit="' + b.id + '">Edit</button></div>';
      }).join("") : '<p class="empty">No building types yet.</p>';
      $("#brows").onclick = function (e) {
        var b = e.target.closest("[data-edit]"); if (!b) return;
        btypeForm(S.btypes.filter(function (x) { return x.id === b.dataset.edit; })[0]);
      };
    }).catch(fail);
  }
  function btypeForm(b) {
    var isNew = !b;
    b = b || { sort_order: (S.btypes && S.btypes.length ? Math.max.apply(null, S.btypes.map(function (x) { return x.sort_order; })) + 1 : 1), is_active: true };
    var sel = {}; (S.blinks || []).forEach(function (l) { if (b.id && l.building_id === b.id) sel[l.craft_id] = true; });
    var groups = PHASES.map(function (p) {
      var list = S.crafts.filter(function (c) { return c.phase === p[0]; });
      if (!list.length) return "";
      return '<div class="field full"><label>' + esc(p[1]) + '</label><div style="display:flex;flex-wrap:wrap;gap:.4rem .9rem">' + list.map(function (c) {
        return '<label style="display:flex;gap:.4rem;align-items:center;font-weight:400"><input type="checkbox" class="bc" value="' + c.id + '"' + (sel[c.id] ? " checked" : "") + "> " + esc(c.name) + "</label>";
      }).join("") + "</div></div>";
    }).join("");
    var html = "<h3 style='margin-bottom:1rem'>" + (isNew ? "Add building type" : "Edit " + esc(b.name)) + '</h3><form id="bf"><div class="form-grid">' +
      '<div class="field"><label>Name</label><input id="b_name" required maxlength="60" value="' + esc(b.name || "") + '"></div>' +
      '<div class="field"><label>Floors label</label><input id="b_floors" maxlength="60" value="' + esc(b.floors || "") + '"></div>' +
      '<div class="field full"><label>Description</label><textarea id="b_desc" maxlength="400">' + esc(b.description || "") + "</textarea></div>" +
      '<div class="field"><label>Sort order</label><input id="b_sort" type="number" value="' + esc(b.sort_order) + '"></div>' +
      '<div class="field"><label>Price is based on</label><select id="b_pm"><option value="sqm"' + (b.pricing_mode !== "perimeter" ? " selected" : "") + '>Floor area (per sqm)</option><option value="perimeter"' + (b.pricing_mode === "perimeter" ? " selected" : "") + '>Fence length (per metre)</option></select></div>' +
      '<div class="field"><label>Rate per sqm or per metre (NGN)</label><input id="b_rate" type="number" min="0" step="1000" value="' + esc(b.rate_main || 0) + '"></div>' +
      '<div class="field"><label>Extra rate per room (NGN, 0 if not charged per room)</label><input id="b_room" type="number" min="0" step="1000" value="' + esc(b.rate_room || 0) + '"></div>' +
      '<div class="field"><label>Fewest floors</label><input id="b_fmin" type="number" min="1" max="4" value="' + esc(b.floors_min || 1) + '"></div>' +
      '<div class="field"><label>Most floors</label><input id="b_fmax" type="number" min="1" max="4" value="' + esc(b.floors_max || 1) + '"></div>' +
      '<div class="field"><label>Staircase cost per upper floor (NGN)</label><input id="b_stair" type="number" min="0" step="100000" value="' + esc(b.stair_cost || 0) + '"></div>' +
      '<div class="field"><label>Built in extras allowance (NGN)</label><input id="b_extra" type="number" min="0" step="100000" value="' + esc(b.extra_cost || 0) + '"></div>' +
      '<div class="field full"><label>What this building needs (shown in the estimate)</label><input id="b_inc" maxlength="400" value="' + esc(b.includes || "") + '"></div>' +
      '<div class="field check"><label>Active</label><input id="b_act" type="checkbox"' + (b.is_active ? " checked" : "") + "></div>" +
      '<div class="field full"><label>Photo (optional, replaces the drawn picture)</label><input id="b_photo" type="file" accept="image/jpeg,image/png,image/webp"></div>' +
      '<div class="field full"><label>Crafts included by default</label></div>' + groups +
      '</div><div style="margin-top:1.2rem;display:flex;gap:.6rem;flex-wrap:wrap"><button class="btn btn-gold" id="b_save" type="submit">Save</button>' + (isNew ? "" : '<button class="btn btn-danger" id="b_del" type="button">Delete</button>') + "</div></form>";
    openModal(html);
    $("#bf").addEventListener("submit", function (e) {
      e.preventDefault();
      var name = $("#b_name").value.trim(); if (!name) return;
      var ids = Array.prototype.map.call(document.querySelectorAll("#bf .bc:checked"), function (x) { return x.value; });
      var btn = $("#b_save"); btn.disabled = true;
      uploadImage($("#b_photo").files[0] || null, "buildings").then(function (url) {
        var row = { name: name, floors: $("#b_floors").value.trim() || null, description: $("#b_desc").value.trim() || null, sort_order: Number($("#b_sort").value) || 0, is_active: $("#b_act").checked, pricing_mode: $("#b_pm").value, rate_main: Number($("#b_rate").value) || 0, rate_room: Number($("#b_room").value) || 0, floors_min: Math.max(1, Number($("#b_fmin").value) || 1), floors_max: Math.max(Number($("#b_fmin").value) || 1, Number($("#b_fmax").value) || 1), stair_cost: Number($("#b_stair").value) || 0, extra_cost: Number($("#b_extra").value) || 0, includes: $("#b_inc").value.trim() || null };
        if (url) row.image_url = url;
        if (isNew) row.slug = slugify(name);
        var q = isNew ? sb.from("hk_building_types").insert(row).select("id").single() : sb.from("hk_building_types").update(row).eq("id", b.id).select("id").single();
        return q.then(unwrap);
      }).then(function (r) {
        var id = r.data.id;
        return sb.from("hk_building_crafts").delete().eq("building_id", id).then(unwrap).then(function () {
          return ids.length ? sb.from("hk_building_crafts").insert(ids.map(function (cid) { return { building_id: id, craft_id: cid }; })).then(unwrap) : null;
        });
      }).then(function () { closeModal(); toast("Saved"); paneBtypes(); }).catch(function (err) { btn.disabled = false; fail(err); });
    });
    if (!isNew) $("#b_del").onclick = function () {
      if (!confirm("Delete this building type?")) return;
      sb.from("hk_building_types").delete().eq("id", b.id).then(unwrap).then(function () { closeModal(); toast("Deleted"); paneBtypes(); }).catch(fail);
    };
  }

  function paneReqs() {
    $("#pane").innerHTML = '<div class="rows" id="qrows"><p class="empty">Loading…</p></div><div class="pager" id="qpager"></div>';
    (S.btypes ? Promise.resolve() : loadBtypes()).catch(function () {}).then(function () { return sb.from("hk_requests").select("*", { count: "exact" }).order("created_at", { ascending: false }).range(S.rPage * RPAGE, S.rPage * RPAGE + RPAGE - 1); }).then(function (r) {
      if (r.error) return fail(r.error);
      $("#qrows").innerHTML = r.data.length ? r.data.map(function (q) {
        var wa = q.whatsapp ? String(q.whatsapp).replace(/\D/g, "") : "";
        var cn = {}; S.crafts.forEach(function (c) { cn[c.slug] = c.name; });
        var bt = (S.btypes || []).filter(function (b) { return b.slug === q.building_type; })[0];
        var dl = [["Ref", esc(q.ref)], ["Building", esc(bt ? bt.name : q.building_type)], ["Account", q.user_id ? "Signed in client" : "Guest form"],
          ["Crafts", (q.crafts || []).length ? esc((q.crafts || []).map(function (x) { return cn[x] || x; }).join(", ")) : ""], ["Email", '<a href="mailto:' + esc(q.email) + '" style="color:var(--gold)">' + esc(q.email) + "</a>"],
          ["WhatsApp", wa ? '<a href="https://wa.me/' + wa + '" target="_blank" rel="noopener" style="color:var(--gold)">' + esc(q.whatsapp) + "</a>" : ""],
          ["Country", esc(q.country)], ["Package", esc(q.package)], ["Plot", esc(q.site_location)], ["Budget", esc(q.budget)], ["Details", esc(q.details).replace(/\n/g, "<br>")]]
          .filter(function (x) { return x[1]; }).map(function (x) { return "<dt>" + x[0] + "</dt><dd>" + x[1] + "</dd>"; }).join("");
        return '<div class="req" data-id="' + q.id + '"><h4><span>' + esc(q.full_name) + ' <small style="color:var(--muted)">' + new Date(q.created_at).toLocaleString() + "</small></span>" +
          '<select class="st">' + STATUSES.map(function (s) { return '<option value="' + s + '"' + (s === q.status ? " selected" : "") + ">" + s.replace("_", " ") + "</option>"; }).join("") + "</select></h4>" +
          "<dl>" + dl + '</dl><div class="field"><label>Private note</label><textarea class="note" rows="2">' + esc(q.admin_note || "") + '</textarea></div>' +
          '<div><button class="btn btn-danger btn-sm del">Delete</button></div></div>';
      }).join("") : '<p class="empty">No requests yet.</p>';
      var pages = Math.max(1, Math.ceil((r.count || 0) / RPAGE));
      $("#qpager").innerHTML = '<button class="btn btn-ghost btn-sm" id="qp"' + (S.rPage === 0 ? " disabled" : "") + '>← Newer</button><span>Page ' + (S.rPage + 1) + " of " + pages + '</span><button class="btn btn-ghost btn-sm" id="qn"' + (S.rPage + 1 >= pages ? " disabled" : "") + ">Older →</button>";
      $("#qp").onclick = function () { S.rPage--; paneReqs(); };
      $("#qn").onclick = function () { S.rPage++; paneReqs(); };
      var host = $("#qrows");
      host.onchange = function (e) {
        var card = e.target.closest(".req"); if (!card || !e.target.classList.contains("st")) return;
        sb.from("hk_requests").update({ status: e.target.value }).eq("id", card.dataset.id).then(function (x) { if (x.error) fail(x.error); else { toast("Status updated"); loadCrafts(); } });
      };
      host.addEventListener("focusout", function (e) {
        var card = e.target.closest(".req"); if (!card || !e.target.classList.contains("note")) return;
        sb.from("hk_requests").update({ admin_note: e.target.value.trim() || null }).eq("id", card.dataset.id).then(function (x) { if (x.error) fail(x.error); else toast("Note saved"); });
      });
      host.onclick = function (e) {
        if (!e.target.classList.contains("del")) return;
        var card = e.target.closest(".req");
        if (!confirm("Delete this request?")) return;
        sb.from("hk_requests").delete().eq("id", card.dataset.id).then(function (x) { if (x.error) fail(x.error); else { toast("Deleted"); paneReqs(); loadCrafts(); } });
      };
    });
  }


  /* =====================================================================
     PROJECTS, ENGAGED CRAFTSMEN, DELIVERY APPROVAL, PAYMENTS, SNAGS, LOG
     ===================================================================== */
  var PSTATUS = [["planning", "Planning"], ["active", "Active"], ["on_hold", "On hold"], ["completed", "Completed"], ["handed_over", "Handed over"], ["cancelled", "Cancelled"]];
  var ASTATUS = { engaged: "Engaged", in_progress: "In progress", delivered: "Delivered, awaiting approval", approved: "Approved", rejected: "Rejected" };
  var money = function (n) { return "₦" + Number(n || 0).toLocaleString("en-NG"); };
  var dstr = function (d) { return d ? new Date(d).toLocaleDateString() : ""; };
  var optList = function (arr) { return arr.map(function (x) { return [x[0], x[1]]; }); };
  function actor() { return sb.auth.getSession().then(function (r) { return (r.data.session && r.data.session.user.email) || "admin"; }); }
  function logAct(pid, action, detail) {
    return actor().then(function (who) { return sb.from("hk_activity").insert({ project_id: pid || null, actor: who, action: action, detail: detail || null }); }).then(function () {}, function () {});
  }
  function tagFor(s) { return '<span class="tag ' + (s === "approved" || s === "done" || s === "verified" || s === "pass" ? "on" : s === "rejected" || s === "fail" || s === "critical" ? "off" : "mid") + '">' + esc(ASTATUS[s] || s.replace("_", " ")) + "</span>"; }

  /* ----- project list ----- */
  function paneProjects() {
    S.proj = null;
    $("#pane").innerHTML = '<div class="bar"><button class="btn btn-gold btn-sm" id="addPj">+ New project</button><select id="pjf"><option value="">All projects</option>' +
      PSTATUS.map(function (s) { return '<option value="' + s[0] + '"' + (S.pjF === s[0] ? " selected" : "") + ">" + s[1] + "</option>"; }).join("") + '</select></div><div class="rows" id="pjrows"><p class="empty">Loading…</p></div>';
    $("#addPj").onclick = function () { projectForm(); };
    $("#pjf").onchange = function () { S.pjF = this.value; paneProjects(); };
    var q = sb.from("hk_projects").select("*").order("created_at", { ascending: false }).limit(200);
    if (S.pjF) q = q.eq("status", S.pjF);
    Promise.all([q, sb.from("hk_assignments").select("project_id,status"), sb.from("hk_payments").select("project_id,direction,amount")]).then(function (r) {
      unwrap(r[0]); unwrap(r[1]); unwrap(r[2]);
      var tot = {}, ok = {}, paid = {};
      r[1].data.forEach(function (a) { tot[a.project_id] = (tot[a.project_id] || 0) + 1; if (a.status === "approved") ok[a.project_id] = (ok[a.project_id] || 0) + 1; });
      r[2].data.forEach(function (p) { if (p.direction === "in") paid[p.project_id] = (paid[p.project_id] || 0) + Number(p.amount); });
      $("#pjrows").innerHTML = r[0].data.length ? r[0].data.map(function (p) {
        var pct = tot[p.id] ? Math.round(100 * (ok[p.id] || 0) / tot[p.id]) : 0;
        return '<div class="row"><div class="grow"><b>' + esc(p.title) + ' <small>' + esc(p.ref) + "</small></b><small>" + esc(p.client_name) + (p.site_location ? " · " + esc(p.site_location) : "") +
          " · " + (ok[p.id] || 0) + "/" + (tot[p.id] || 0) + " crafts approved (" + pct + "%) · received " + money(paid[p.id]) + " of " + money(p.contract_value) + '</small><div class="pbar"><i style="width:' + pct + '%"></i></div></div>' +
          '<span class="tag mid">' + esc((PSTATUS.filter(function (s) { return s[0] === p.status; })[0] || [0, p.status])[1]) + '</span><button class="btn btn-ghost btn-sm" data-open="' + p.id + '">Open</button></div>';
      }).join("") : '<p class="empty">No projects yet. Create one from a client request.</p>';
      $("#pjrows").onclick = function (e) { var b = e.target.closest("[data-open]"); if (b) { S.proj = b.dataset.open; projectDetail(); } };
    }).catch(fail);
  }

  function projectForm(p) {
    var isNew = !p;
    p = p || { status: "planning", contract_value: 0 };
    Promise.all([sb.from("hk_requests").select("id,ref,full_name,site_location,package,building_type,user_id,status").order("created_at", { ascending: false }).limit(200), loadClients().catch(function () { return []; })]).then(function (rr) {
      var r = rr[0], reqs = r.data || [];
      var fields = [];
      if (isNew) fields.push({ name: "request_id", label: "From client request", type: "select", full: true, hint: "Pick the request this build comes from. Name, plot and package are copied in.", options: [["", "None (enter manually)"]].concat(reqs.map(function (q) { return [q.id, q.ref + " · " + q.full_name]; })) });
      fields = fields.concat([
        { name: "title", label: "Project title *", required: true, value: p.title, hint: "e.g. 4 bedroom duplex, Uyo" },
        { name: "client_name", label: "Client name", value: p.client_name },
        { name: "client_id", label: "Client portal account", type: "select", full: true, value: p.client_id || "", hint: "Link the client's account so they see this project, payments and approved work.", options: [["", "Not linked"]].concat((S.clients || []).map(function (c) { return [c.id, (c.full_name || c.email) + " · " + c.email]; })) },
        { name: "site_location", label: "Plot location", value: p.site_location },
        { name: "package", label: "Package", value: p.package },
        { name: "contract_value", label: "Contract value (NGN)", type: "number", value: p.contract_value, min: 0 },
        { name: "status", label: "Status", type: "select", options: PSTATUS, value: p.status },
        { name: "start_date", label: "Start date", type: "date", value: p.start_date },
        { name: "target_date", label: "Target completion", type: "date", value: p.target_date },
        { name: "notes", label: "Private notes", type: "textarea", full: true, value: p.notes }
      ]);
      openForm({
        title: isNew ? "New project" : "Edit project", fields: fields,
        onSave: function (v) {
          var rq = isNew && v.request_id ? reqs.filter(function (x) { return x.id === v.request_id; })[0] : null;
          var row = { title: v.title, client_name: v.client_name || (rq && rq.full_name) || "", site_location: v.site_location || (rq && rq.site_location) || null,
            package: v.package || (rq && rq.package) || null, contract_value: Number(v.contract_value) || 0, status: v.status,
            start_date: v.start_date || null, target_date: v.target_date || null, notes: v.notes || null, client_id: v.client_id || (isNew && rq ? rq.user_id : null) || null };
          if (!row.client_name) throw new Error("Enter the client name");
          if (isNew) { row.request_id = rq ? rq.id : null; row.building_type = rq ? rq.building_type : null; }
          if (!isNew && v.status === "handed_over" && p.status !== "handed_over") row.handed_over_at = new Date().toISOString();
          var q = isNew ? sb.from("hk_projects").insert(row).select("id").single() : sb.from("hk_projects").update(row).eq("id", p.id).select("id").single();
          return q.then(unwrap).then(function (x) {
            var id = x.data.id;
            var pre = isNew ? sb.from("hk_project_stages").insert(PHASES.map(function (ph, i) { return { project_id: id, phase: ph[0], sort_order: i }; })).then(unwrap) : Promise.resolve();
            return pre.then(function () { return logAct(id, isNew ? "Project created" : "Project updated", row.title); }).then(function () {
              toast("Saved"); S.proj = id; projectDetail();
            });
          });
        },
        onDelete: isNew ? null : function () { return sb.from("hk_projects").delete().eq("id", p.id).then(unwrap).then(function () { toast("Deleted"); paneProjects(); loadCrafts(); }); },
        confirmDelete: "Delete this project with all its stages, payments, snags and assignments?"
      });
    });
  }

  /* ----- project detail ----- */
  function projectDetail() {
    var id = S.proj;
    $("#pane").innerHTML = '<p class="empty">Loading…</p>';
    Promise.all([
      sb.from("hk_projects").select("*").eq("id", id).single(),
      sb.from("hk_project_stages").select("*").eq("project_id", id).order("sort_order"),
      sb.from("hk_assignments").select("*,hk_craftsmen(full_name,city,state),hk_crafts(name)").eq("project_id", id).order("created_at"),
      sb.from("hk_payments").select("*").eq("project_id", id).order("paid_at", { ascending: false }),
      sb.from("hk_inspections").select("*").eq("project_id", id).order("inspected_at", { ascending: false }),
      sb.from("hk_snags").select("*").eq("project_id", id).order("created_at", { ascending: false }),
      sb.from("hk_activity").select("*").eq("project_id", id).order("created_at", { ascending: false }).limit(25),
      sb.from("hk_site_reports").select("*,hk_site_report_media(url,caption)").eq("project_id", id).order("created_at", { ascending: false }),
      sb.from("hk_checklist").select("*").eq("project_id", id).order("sort_order").order("label"),
      sb.from("hk_expenses").select("*").eq("project_id", id).order("spent_at", { ascending: false })
    ]).then(function (r) {
      r.forEach(unwrap);
      var p = r[0].data, stages = r[1].data, asn = r[2].data, pays = r[3].data, insp = r[4].data, snags = r[5].data, acts = r[6].data, reports = r[7].data, checks = r[8].data, exps = r[9].data;
      var ids = asn.map(function (a) { return a.id; }), mids = asn.map(function (a) { return a.craftsman_id; });
      return Promise.all([
        ids.length ? sb.from("hk_assignment_media").select("*").in("assignment_id", ids) : { data: [] },
        mids.length ? sb.from("hk_craftsmen_private").select("craftsman_id,phone").in("craftsman_id", mids) : { data: [] }
      ]).then(function (x) {
        var media = {}, phones = {};
        (x[0].data || []).forEach(function (m) { (media[m.assignment_id] = media[m.assignment_id] || []).push(m); });
        (x[1].data || []).forEach(function (m) { phones[m.craftsman_id] = m.phone; });
        S.pd = { p: p, stages: stages, asn: asn, pays: pays, snags: snags, media: media, phones: phones };
        var inT = 0, outT = 0; pays.forEach(function (y) { if (y.direction === "in") inT += Number(y.amount); else outT += Number(y.amount); });
        var ok = asn.filter(function (a) { return a.status === "approved"; }).length;
        var openSn = snags.filter(function (s) { return s.status === "open"; }).length;
        var committed = asn.reduce(function (t, a) { return t + Number(a.agreed_amount || 0); }, 0);
        var h = '<div class="bar"><button class="btn btn-ghost btn-sm" id="pjBack">← All projects</button><button class="btn btn-gold btn-sm" id="pjPrice">Price this project</button><button class="btn btn-ghost btn-sm" id="pjEdit">Edit project</button></div>' +
          '<div class="req"><h4><span>' + esc(p.title) + ' <small style="color:var(--muted)">' + esc(p.ref) + "</small></span>" + '<span class="tag mid">' + esc((PSTATUS.filter(function (s) { return s[0] === p.status; })[0] || [0, p.status])[1]) + "</span></h4>" +
          "<dl><dt>Client</dt><dd>" + esc(p.client_name) + (p.client_id ? " (has portal account)" : " (no portal account linked)") + "</dd>" +
          (p.site_location ? "<dt>Plot</dt><dd>" + esc(p.site_location) + "</dd>" : "") + (p.package ? "<dt>Package</dt><dd>" + esc(p.package) + "</dd>" : "") +
          "<dt>Dates</dt><dd>" + (dstr(p.start_date) || "not set") + " to " + (dstr(p.target_date) || "not set") + "</dd></dl></div>" +
          '<div class="kpis"><div class="kpi"><b>' + money(p.contract_value) + "</b><span>Contract value</span></div><div class=\"kpi\"><b>" + money(inT) + "</b><span>Received from client</span></div>" +
          '<div class="kpi"><b>' + money(Number(p.contract_value) - inT) + "</b><span>Balance due</span></div><div class=\"kpi\"><b>" + money(outT) + "</b><span>Paid to craftsmen</span></div>" +
          '<div class="kpi"><b>' + money(committed - outT) + "</b><span>Craftsmen still owed</span></div><div class=\"kpi\"><b>" + ok + "/" + asn.length + "</b><span>Crafts approved</span></div>" +
          '<div class="kpi"><b>' + openSn + "</b><span>Open snags</span></div></div>";
        h += '<h3 class="sub">Stages</h3><div class="rows">' + stages.map(function (s) {
          return '<div class="row"><div class="grow"><b>' + esc(phaseName(s.phase)) + "</b><small>Amount due " + money(s.amount_due) + (s.due_date ? " · due " + dstr(s.due_date) : "") + (s.completed_at ? " · done " + dstr(s.completed_at) : "") + "</small></div>" + tagFor(s.status) + '<button class="btn btn-ghost btn-sm" data-stage="' + s.id + '">Edit</button></div>';
        }).join("") + "</div>";
        h += '<h3 class="sub">Engaged craftsmen</h3><div class="bar"><button class="btn btn-gold btn-sm" id="engage">+ Engage craftsman</button></div><div class="rows" id="asnrows">' +
          (asn.length ? asn.map(function (a) { return asnRow(a, media[a.id], phones[a.craftsman_id], false); }).join("") : '<p class="empty">No craftsmen engaged on this project yet.</p>') + "</div>";
        h += '<div id="paySec"><h3 class="sub">Payments</h3><div class="bar"><button class="btn btn-gold btn-sm" id="addPay">+ Record payment</button></div><div class="rows">' +
          (pays.length ? pays.map(function (y) {
            return '<div class="row"><div class="grow"><b>' + (y.direction === "in" ? "Received " : "Paid out ") + money(y.amount) + "</b><small>" + dstr(y.paid_at) + (y.method ? " · " + esc(y.method) : "") + (y.reference ? " · ref " + esc(y.reference) : "") + (y.note ? " · " + esc(y.note) : "") + '</small></div><button class="btn btn-ghost btn-sm" data-delpay="' + y.id + '">Remove</button></div>';
          }).join("") : '<p class="empty">No payments recorded.</p>') + "</div></div>";
        h += '<h3 class="sub">Inspections</h3><div class="bar"><button class="btn btn-gold btn-sm" id="addInsp">+ Log inspection</button></div><div class="rows">' +
          (insp.length ? insp.map(function (i) {
            return '<div class="row"><div class="grow"><b>' + (i.phase ? esc(phaseName(i.phase)) : "General") + "</b><small>" + dstr(i.inspected_at) + (i.inspector ? " · " + esc(i.inspector) : "") + (i.notes ? " · " + esc(i.notes) : "") + "</small></div>" + tagFor(i.result) + '<button class="btn btn-ghost btn-sm" data-delinsp="' + i.id + '">Remove</button></div>';
          }).join("") : '<p class="empty">No inspections logged.</p>') + "</div>";
        h += '<h3 class="sub">Snag list</h3><div class="bar"><button class="btn btn-gold btn-sm" id="addSnag">+ Add snag</button></div><div class="rows">' +
          (snags.length ? snags.map(function (s) {
            return '<div class="row' + (s.status === "verified" ? " off" : "") + '"><div class="grow"><b>' + esc(s.title) + "</b><small>" + esc(s.severity) + (s.detail ? " · " + esc(s.detail) : "") + '</small></div><span class="tag ' + (s.status === "open" ? "off" : "on") + '">' + s.status + "</span>" +
              (s.status === "open" ? '<button class="btn btn-ghost btn-sm" data-snag="' + s.id + '" data-to="fixed">Mark fixed</button>' : s.status === "fixed" ? '<button class="btn btn-ghost btn-sm" data-snag="' + s.id + '" data-to="verified">Verify</button>' : "") +
              '<button class="btn btn-ghost btn-sm" data-delsnag="' + s.id + '">Remove</button></div>';
          }).join("") : '<p class="empty">No snags. Add them during handover inspection.</p>') + "</div>";
        h += extraSections(p, reports, checks, exps);
        h += '<h3 class="sub">Recent activity</h3><div class="rows">' + (acts.length ? acts.map(function (a) {
          return '<div class="row"><div class="grow"><b>' + esc(a.action) + "</b><small>" + new Date(a.created_at).toLocaleString() + " · " + esc(a.actor || "") + (a.detail ? " · " + esc(a.detail) : "") + "</small></div></div>";
        }).join("") : '<p class="empty">Nothing logged yet.</p>') + "</div>";
        $("#pane").innerHTML = h;
        $("#pjBack").onclick = paneProjects; $("#pjEdit").onclick = function () { projectForm(p); }; $("#pjPrice").onclick = function () { priceProject(p); };
        $("#engage").onclick = function () { engageForm(p); };
        if (!isOwner()) { var ps = $("#paySec"); if (ps) ps.remove(); Array.prototype.slice.call(document.querySelectorAll("#pane .kpis .kpi")).slice(0, 5).forEach(function (k) { k.remove(); }); }
        if ($("#addPay")) $("#addPay").onclick = function () { payForm(p, asn); };
        $("#addRep").onclick = function () { reportForm(p); };
        $("#addCk").onclick = function () { checkForm(p); };
        if ($("#stdCk")) $("#stdCk").onclick = function () { sb.from("hk_checklist").insert(STD_CHECKLIST.map(function (l, i) { return { project_id: p.id, label: l, sort_order: i }; })).then(unwrap).then(function () { toast("Checklist added"); projectDetail(); }).catch(fail); };
        if ($("#addExp")) $("#addExp").onclick = function () { expForm(p); };
        (function () {
          var wrap = document.createElement("button"); wrap.className = "btn btn-ghost btn-sm"; wrap.textContent = "WhatsApp client";
          var num = null;
          (p.request_id ? sb.from("hk_requests").select("whatsapp").eq("id", p.request_id).maybeSingle() : Promise.resolve({ data: null })).then(function (q) {
            num = q.data && q.data.whatsapp ? String(q.data.whatsapp).replace(/\D/g, "") : null;
            if (!num && p.client_id && S.clients) { var c = S.clients.filter(function (x) { return x.id === p.client_id; })[0]; num = c && c.whatsapp ? String(c.whatsapp).replace(/\D/g, "") : null; }
            if (num) { wrap.onclick = function () { window.open("https://wa.me/" + num + "?text=" + encodeURIComponent("Hello " + p.client_name + ", update on your project " + p.ref + " from SLI HomeKey: "), "_blank", "noopener"); }; var bar = $("#pjEdit").parentNode; bar.appendChild(wrap); }
          });
        })();
        $("#addInsp").onclick = function () { inspForm(p); };
        $("#addSnag").onclick = function () { snagForm(p, asn); };
        $("#asnrows").onclick = function (e) { asnClick(e, asn, media, projectDetail); };
        if (S.pdH) $("#pane").removeEventListener("click", S.pdH);
        S.pdH = function (e) {
          var t = e.target.closest("[data-stage],[data-delpay],[data-delinsp],[data-snag],[data-delsnag],[data-ck],[data-delck],[data-delrep],[data-delexp]"); if (!t) return;
          if (t.dataset.stage) return stageForm(stages.filter(function (s) { return s.id === t.dataset.stage; })[0], p);
          var go = function (q, msg) { q.then(unwrap).then(function () { return logAct(p.id, msg); }).then(function () { projectDetail(); loadCrafts(); }).catch(fail); };
          if (t.dataset.delpay && confirm("Remove this payment record?")) go(sb.from("hk_payments").delete().eq("id", t.dataset.delpay), "Payment record removed");
          if (t.dataset.delinsp && confirm("Remove this inspection?")) go(sb.from("hk_inspections").delete().eq("id", t.dataset.delinsp), "Inspection removed");
          if (t.dataset.delsnag && confirm("Remove this snag?")) go(sb.from("hk_snags").delete().eq("id", t.dataset.delsnag), "Snag removed");
          if (t.dataset.ck) go(sb.from("hk_checklist").update({ done: t.dataset.v === "1", done_at: t.dataset.v === "1" ? new Date().toISOString() : null }).eq("id", t.dataset.ck), "Checklist item updated");
          if (t.dataset.delck && confirm("Remove this item?")) go(sb.from("hk_checklist").delete().eq("id", t.dataset.delck), "Checklist item removed");
          if (t.dataset.delrep && confirm("Remove this site report and its photos?")) go(sb.from("hk_site_reports").delete().eq("id", t.dataset.delrep), "Site report removed");
          if (t.dataset.delexp && confirm("Remove this expense?")) go(sb.from("hk_expenses").delete().eq("id", t.dataset.delexp), "Expense removed");
          if (t.dataset.snag) go(sb.from("hk_snags").update({ status: t.dataset.to, resolved_at: t.dataset.to === "open" ? null : new Date().toISOString() }).eq("id", t.dataset.snag), "Snag marked " + t.dataset.to);
        };
        $("#pane").addEventListener("click", S.pdH);
      });
    }).catch(fail);
  }

  function stageForm(s, p) {
    openForm({
      title: phaseName(s.phase), fields: [
        { name: "status", label: "Stage status", type: "select", options: [["pending", "Pending"], ["in_progress", "In progress"], ["done", "Done"]], value: s.status },
        { name: "amount_due", label: "Client payment due at this stage (NGN)", type: "number", value: s.amount_due, min: 0 },
        { name: "due_date", label: "Payment due date", type: "date", value: s.due_date }
      ],
      onSave: function (v) {
        var row = { status: v.status, amount_due: Number(v.amount_due) || 0, due_date: v.due_date || null, completed_at: v.status === "done" ? (s.completed_at || new Date().toISOString()) : null };
        return sb.from("hk_project_stages").update(row).eq("id", s.id).then(unwrap).then(function () { return logAct(p.id, "Stage " + phaseName(s.phase) + " set to " + v.status); }).then(function () { return v.status === "done" && s.status !== "done" ? notifyProject(p.id, "Stage completed", phaseName(s.phase) + " is now complete.") : null; }).then(function () { toast("Saved"); projectDetail(); });
      }
    });
  }

  /* ----- engage a craftsman: step 1 craft, step 2 person ----- */
  function engageForm(p, asn) {
    var edit = asn && asn.id;
    if (edit) return assignDetails(p, asn, asn.craftsman_id, asn.craft_id);
    openForm({
      title: "Engage craftsman: choose craft", saveLabel: "Next", fields: [
        { name: "craft_id", label: "Craft", type: "select", full: true, options: S.crafts.map(function (c) { return [c.id, c.name]; }), value: S.lastCraft || (S.crafts[0] && S.crafts[0].id) }
      ],
      onSave: function (v) {
        S.lastCraft = v.craft_id;
        return sb.from("hk_craftsmen").select("id,full_name,city,state").eq("craft_id", v.craft_id).eq("is_active", true).order("full_name").limit(300).then(unwrap).then(function (r) {
          if (!r.data.length) throw new Error("No craftsmen under this craft yet. Add one in the Craftsmen tab.");
          setTimeout(function () { assignDetails(p, null, null, v.craft_id, r.data); }, 60);
        });
      }
    });
  }
  function assignDetails(p, a, manId, craftId, men) {
    var go = function (list) {
      var craft = S.crafts.filter(function (c) { return c.id === craftId; })[0];
      openForm({
        title: (a ? "Edit assignment" : "Engage: " + (craft ? craft.name : "craftsman")), fields: [
          { name: "craftsman_id", label: "Craftsman", type: "select", full: true, value: manId, options: list.map(function (m) { return [m.id, m.full_name + (m.city ? " · " + m.city : "")]; }) },
          { name: "phase", label: "Build stage", type: "select", value: (a && a.phase) || (craft && craft.phase) || "structure", options: PHASES },
          { name: "agreed_amount", label: "Agreed amount (NGN)", type: "number", min: 0, value: a ? a.agreed_amount : 0 },
          { name: "scope", label: "Scope of work", type: "textarea", full: true, value: a && a.scope, hint: "What exactly this person must deliver" }
        ],
        onSave: function (v) {
          var row = { craftsman_id: v.craftsman_id, phase: v.phase, agreed_amount: Number(v.agreed_amount) || 0, scope: v.scope || null };
          var man = list.filter(function (m) { return m.id === v.craftsman_id; })[0];
          var q;
          if (a) q = sb.from("hk_assignments").update(row).eq("id", a.id);
          else { row.project_id = p.id; row.craft_id = craftId; q = sb.from("hk_assignments").insert(row); }
          return q.then(unwrap).then(function () { return logAct(p.id, a ? "Assignment updated" : "Craftsman engaged", (craft ? craft.name : "") + (man ? ": " + man.full_name : "")); }).then(function () { toast("Saved"); (S.proj ? projectDetail : paneEngaged)(); loadCrafts(); });
        },
        onDelete: a ? function () { return sb.from("hk_assignments").delete().eq("id", a.id).then(unwrap).then(function () { return logAct(p.id, "Assignment removed"); }).then(function () { toast("Removed"); (S.proj ? projectDetail : paneEngaged)(); loadCrafts(); }); } : null,
        confirmDelete: "Remove this craftsman from the project? Delivery photos are removed too."
      });
    };
    if (men) return go(men);
    sb.from("hk_craftsmen").select("id,full_name,city,state").eq("craft_id", craftId).order("full_name").limit(300).then(function (r) { go(r.data || []); });
  }

  /* ----- assignment rows and actions ----- */
  function asnRow(a, media, phone, showProj) {
    var m = a.hk_craftsmen || {}, ph = phone ? String(phone).replace(/[^\d+]/g, "") : "";
    var photos = (media || []).map(function (x) { var u = safeUrl(x.url); return u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener"><img class="thumb" src="' + esc(u) + '" alt="' + esc(x.caption || "Delivery photo") + '" loading="lazy"></a>' : ""; }).join("");
    var act = { engaged: [["start", "Start work"], ["deliver", "Mark delivered"]], in_progress: [["deliver", "Mark delivered"]], delivered: [["approve", "Approve"], ["reject", "Reject"]],
      approved: [[a.show_to_client ? "hide" : "show", a.show_to_client ? "Hide from client" : "Show to client"], ["rate", a.rating ? "Rated " + a.rating + "/5" : "Rate craftsman"]], rejected: [["start", "Back to work"]] }[a.status] || [];
    return '<div class="row asn" data-id="' + a.id + '"><div class="grow"><b>' + esc(m.full_name || "Craftsman") + " <small>" + esc((a.hk_crafts && a.hk_crafts.name) || "") + (a.phase ? " · " + esc(phaseName(a.phase)) : "") + "</small></b>" +
      "<small>" + (showProj && a.hk_projects ? esc(a.hk_projects.ref) + " · " + esc(a.hk_projects.title) + " · " : "") + "Agreed " + money(a.agreed_amount) + (a.engaged_at ? " · engaged " + dstr(a.engaged_at) : "") + (a.delivered_at ? " · delivered " + dstr(a.delivered_at) : "") + (a.approved_at ? " · approved " + dstr(a.approved_at) : "") + (a.status === "approved" ? (a.show_to_client ? " · visible to client" : " · hidden from client") : "") + "</small>" +
      (a.scope ? "<small>Scope: " + esc(a.scope) + "</small>" : "") + (a.delivery_note ? "<small>Delivery note: " + esc(a.delivery_note) + "</small>" : "") + (a.reject_reason ? "<small>Rejected: " + esc(a.reject_reason) + "</small>" : "") +
      (photos ? '<div class="thumbs">' + photos + "</div>" : "") + "</div>" + tagFor(a.status) +
      '<div class="acts">' + act.map(function (x) { return '<button class="btn ' + (x[0] === "approve" ? "btn-gold" : "btn-ghost") + ' btn-sm" data-a="' + x[0] + '">' + x[1] + "</button>"; }).join("") +
      (ph ? '<a class="btn btn-ghost btn-sm" href="tel:' + esc(ph) + '">Call</a>' : "") + '<button class="btn btn-ghost btn-sm" data-a="edit">Edit</button><button class="btn btn-ghost btn-sm" data-a="photos">Add photos</button></div></div>';
  }
  function setAsn(a, patch, msg, refresh) {
    return sb.from("hk_assignments").update(patch).eq("id", a.id).then(unwrap).then(function () { return logAct(a.project_id, msg, (a.hk_craftsmen && a.hk_craftsmen.full_name) || ""); }).then(function () { toast(msg); refresh(); loadCrafts(); }).catch(fail);
  }
  function asnClick(e, list, media, refresh) {
    var b = e.target.closest("[data-a]"); if (!b) return;
    var a = list.filter(function (x) { return x.id === b.closest(".asn").dataset.id; })[0]; if (!a) return;
    var k = b.dataset.a, now = new Date().toISOString();
    if (k === "start") return setAsn(a, { status: "in_progress", started_at: a.started_at || now, reject_reason: null }, "Work started", refresh);
    if (k === "hide" || k === "show") return setAsn(a, { show_to_client: k === "show" }, k === "show" ? "Shown to client" : "Hidden from client", refresh);
    if (k === "rate") return rateForm(a, refresh);
    if (k === "edit") return db(a.project_id, function (p) { assignDetails(p, a, a.craftsman_id, a.craft_id); });
    if (k === "deliver" || k === "photos") return deliverForm(a, k === "photos", refresh);
    if (k === "approve") {
      var n = (media[a.id] || []).length;
      return openForm({
        title: "Approve this delivery", saveLabel: "Approve", fields: [
          { name: "show", label: "Show this finished craft to the client", type: "checkbox", value: true, hint: n ? n + " photo(s) will be visible with it." : "No photos attached yet. The client will see the craft name and your note only." },
          { name: "note", label: "Note for the client (optional)", type: "textarea", full: true, value: a.delivery_note }
        ],
        onSave: function (v) { return setAsn(a, { status: "approved", approved_at: now, show_to_client: v.show, delivery_note: v.note || null, reject_reason: null }, "Delivery approved", refresh).then(function () { return v.show ? notifyProject(a.project_id, "Finished work approved", ((a.hk_crafts || {}).name || "A craft") + " is complete and checked.") : null; }); }
      });
    }
    if (k === "reject") return openForm({
      title: "Reject this delivery", saveLabel: "Reject", fields: [{ name: "why", label: "What must be fixed *", type: "textarea", full: true, required: true }],
      onSave: function (v) { return setAsn(a, { status: "rejected", reject_reason: v.why, show_to_client: false }, "Delivery rejected", refresh); }
    });
  }
  function db(pid, cb) { sb.from("hk_projects").select("*").eq("id", pid).single().then(function (r) { if (r.error) return fail(r.error); cb(r.data); }); }

  function deliverForm(a, photosOnly, refresh) {
    openModal("<h3 style='margin-bottom:1rem'>" + (photosOnly ? "Add photos" : "Mark as delivered") + '</h3><form id="dfm"><div class="form-grid">' +
      (photosOnly ? "" : '<div class="field full"><label for="d_note">Delivery note</label><textarea id="d_note">' + esc(a.delivery_note || "") + "</textarea></div>") +
      '<div class="field full"><label for="d_files">Proof photos (JPG, PNG or WebP, up to 8)</label><input id="d_files" type="file" multiple accept="image/jpeg,image/png,image/webp"></div>' +
      '<div class="field full"><label for="d_cap">Caption (optional)</label><input id="d_cap" maxlength="120"></div></div>' +
      '<div style="margin-top:1.2rem"><button class="btn btn-gold" id="d_save" type="submit">' + (photosOnly ? "Upload" : "Mark delivered") + "</button></div></form>");
    $("#dfm").addEventListener("submit", function (e) {
      e.preventDefault();
      var files = Array.prototype.slice.call($("#d_files").files).slice(0, 8), cap = $("#d_cap").value.trim() || null;
      if (photosOnly && !files.length) return toast("Choose at least one photo", true);
      $("#d_save").disabled = true;
      Promise.all(files.map(function (f) { return uploadImage(f, "deliveries/" + a.project_id); })).then(function (urls) {
        var ins = urls.length ? sb.from("hk_assignment_media").insert(urls.map(function (u) { return { assignment_id: a.id, url: u, caption: cap }; })).then(unwrap) : Promise.resolve();
        return ins.then(function () {
          if (photosOnly) return logAct(a.project_id, "Photos added", urls.length + " photo(s)");
          return sb.from("hk_assignments").update({ status: "delivered", delivered_at: new Date().toISOString(), delivery_note: $("#d_note").value.trim() || null }).eq("id", a.id).then(unwrap)
            .then(function () { return logAct(a.project_id, "Marked delivered", (a.hk_craftsmen && a.hk_craftsmen.full_name) || ""); });
        });
      }).then(function () { closeModal(); toast(photosOnly ? "Photos added" : "Marked delivered. Waiting for your approval"); refresh(); loadCrafts(); }).catch(function (err) { $("#d_save").disabled = false; fail(err); });
    });
  }

  /* ----- payment, inspection, snag forms ----- */
  function payForm(p, asn) {
    openForm({
      title: "Record payment", fields: [
        { name: "direction", label: "Type", type: "select", options: [["in", "Received from client"], ["out", "Paid to craftsman or supplier"]] },
        { name: "amount", label: "Amount (NGN) *", type: "number", required: true, min: 0, step: "0.01" },
        { name: "paid_at", label: "Date", type: "date", value: new Date().toISOString().slice(0, 10) },
        { name: "method", label: "Method", value: "", hint: "Transfer, cash, PalmPay and so on" },
        { name: "assignment_id", label: "For which craftsman (optional)", type: "select", full: true, options: [["", "None"]].concat(asn.map(function (a) { return [a.id, ((a.hk_craftsmen || {}).full_name || "") + " · " + ((a.hk_crafts || {}).name || "")]; })) },
        { name: "reference", label: "Reference", value: "" }, { name: "note", label: "Note", value: "" }
      ],
      onSave: function (v) {
        var amt = Number(v.amount); if (!(amt > 0)) throw new Error("Enter an amount");
        return sb.from("hk_payments").insert({ project_id: p.id, direction: v.direction, amount: amt, paid_at: v.paid_at || undefined, method: v.method || null, assignment_id: v.assignment_id || null, reference: v.reference || null, note: v.note || null })
          .then(unwrap).then(function () { return logAct(p.id, v.direction === "in" ? "Payment received" : "Payment made", money(amt)); }).then(function () { return v.direction === "in" ? notifyProject(p.id, "Payment received", money(amt) + " received. Thank you.") : null; }).then(function () { toast("Recorded"); projectDetail(); loadCrafts(); });
      }
    });
  }
  function inspForm(p) {
    openForm({
      title: "Log inspection", fields: [
        { name: "phase", label: "Stage", type: "select", options: [["", "General"]].concat(PHASES) },
        { name: "result", label: "Result", type: "select", options: [["pass", "Pass"], ["partial", "Pass with issues"], ["fail", "Fail"]] },
        { name: "inspector", label: "Inspector" }, { name: "inspected_at", label: "Date", type: "date", value: new Date().toISOString().slice(0, 10) },
        { name: "notes", label: "Findings", type: "textarea", full: true }
      ],
      onSave: function (v) {
        return sb.from("hk_inspections").insert({ project_id: p.id, phase: v.phase || null, result: v.result, inspector: v.inspector || null, inspected_at: v.inspected_at || undefined, notes: v.notes || null })
          .then(unwrap).then(function () { return logAct(p.id, "Inspection " + v.result, v.phase ? phaseName(v.phase) : "General"); }).then(function () { toast("Logged"); projectDetail(); });
      }
    });
  }
  function snagForm(p, asn) {
    openForm({
      title: "Add snag", fields: [
        { name: "title", label: "Defect *", required: true, full: true, hint: "e.g. Hairline crack above kitchen window" },
        { name: "severity", label: "Severity", type: "select", options: [["minor", "Minor"], ["major", "Major"], ["critical", "Critical"]] },
        { name: "assignment_id", label: "Craftsman responsible", type: "select", options: [["", "Unassigned"]].concat(asn.map(function (a) { return [a.id, ((a.hk_craftsmen || {}).full_name || "") + " · " + ((a.hk_crafts || {}).name || "")]; })) },
        { name: "detail", label: "Details", type: "textarea", full: true }
      ],
      onSave: function (v) {
        return sb.from("hk_snags").insert({ project_id: p.id, title: v.title, severity: v.severity, assignment_id: v.assignment_id || null, detail: v.detail || null })
          .then(unwrap).then(function () { return logAct(p.id, "Snag added", v.title); }).then(function () { toast("Added"); projectDetail(); loadCrafts(); });
      }
    });
  }

  /* ----- Engaged craftsmen tab (all projects, approval queue first) ----- */
  function paneEngaged() {
    S.proj = null;
    var f = S.asnF == null ? "delivered" : S.asnF;
    $("#pane").innerHTML = '<div class="bar"><select id="asf"><option value="">All engagements</option>' + Object.keys(ASTATUS).map(function (k) { return '<option value="' + k + '"' + (f === k ? " selected" : "") + ">" + ASTATUS[k] + "</option>"; }).join("") +
      '</select><button class="btn btn-gold btn-sm" id="engBtn">+ Engage craftsman</button></div><div class="rows" id="arows"><p class="empty">Loading…</p></div>';
    $("#asf").onchange = function () { S.asnF = this.value; paneEngaged(); };
    $("#engBtn").onclick = function () {
      sb.from("hk_projects").select("*").in("status", ["planning", "active", "on_hold"]).order("created_at", { ascending: false }).then(function (r) {
        if (r.error) return fail(r.error);
        if (!r.data.length) return toast("Create a project first", true);
        openForm({ title: "Choose project", saveLabel: "Next", fields: [{ name: "pid", label: "Project", type: "select", full: true, options: r.data.map(function (p) { return [p.id, p.ref + " · " + p.title]; }) }],
          onSave: function (v) { var p = r.data.filter(function (x) { return x.id === v.pid; })[0]; setTimeout(function () { engageForm(p); }, 60); } });
      });
    };
    var q = sb.from("hk_assignments").select("*,hk_craftsmen(full_name,city,state),hk_crafts(name),hk_projects(ref,title,client_name)").order("created_at", { ascending: false }).limit(150);
    if (f) q = q.eq("status", f);
    q.then(function (r) {
      unwrap(r);
      var asn = r.data, ids = asn.map(function (a) { return a.id; }), mids = asn.map(function (a) { return a.craftsman_id; });
      return Promise.all([ids.length ? sb.from("hk_assignment_media").select("*").in("assignment_id", ids) : { data: [] }, mids.length ? sb.from("hk_craftsmen_private").select("craftsman_id,phone").in("craftsman_id", mids) : { data: [] }]).then(function (x) {
        var media = {}, phones = {};
        (x[0].data || []).forEach(function (m) { (media[m.assignment_id] = media[m.assignment_id] || []).push(m); });
        (x[1].data || []).forEach(function (m) { phones[m.craftsman_id] = m.phone; });
        $("#arows").innerHTML = asn.length ? asn.map(function (a) { return asnRow(a, media[a.id], phones[a.craftsman_id], true); }).join("") : '<p class="empty">' + (f === "delivered" ? "Nothing is waiting for your approval." : "No engagements found.") + "</p>";
        $("#arows").onclick = function (e) {
          var o = e.target.closest("[data-a]");
          if (o && o.dataset.a === "edit") { var a = asn.filter(function (y) { return y.id === o.closest(".asn").dataset.id; })[0]; return db(a.project_id, function (p) { assignDetails(p, a, a.craftsman_id, a.craft_id); }); }
          asnClick(e, asn, media, paneEngaged);
        };
      });
    }).catch(fail);
  }

  /* ----- Payments tab ----- */
  function panePayments() {
    S.proj = null; S.spentDone = false;
    $("#pane").innerHTML = '<div class="bar"><button class="btn btn-ghost btn-sm" id="pexp">Export CSV</button></div><div class="kpis" id="pk"></div><div class="rows" id="prow"><p class="empty">Loading…</p></div><div id="payout"></div>';
    payoutPanel().then(function (po) { $("#payout").innerHTML = po.html; S.spent = po.spent; S.spentDone = true; addSpentKpi(); }).catch(fail);
    Promise.all([sb.from("hk_payments").select("*,hk_projects(ref,title)").order("paid_at", { ascending: false }).limit(150), sb.from("hk_projects").select("contract_value,status"), sb.from("hk_payments").select("direction,amount")]).then(function (r) {
      r.forEach(unwrap);
      $("#pexp").onclick = function () { exportCsv("payments.csv", [["Date", "Project", "Type", "Amount NGN", "Method", "Reference", "Note"]].concat(r[0].data.map(function (y) { return [y.paid_at, y.hk_projects ? y.hk_projects.ref : "", y.direction === "in" ? "Received" : "Paid out", y.amount, y.method, y.reference, y.note]; }))); };
      var inT = 0, outT = 0; r[2].data.forEach(function (y) { if (y.direction === "in") inT += Number(y.amount); else outT += Number(y.amount); });
      var contracts = r[1].data.filter(function (p) { return p.status !== "cancelled"; }).reduce(function (t, p) { return t + Number(p.contract_value); }, 0);
      $("#pk").innerHTML = [[money(contracts), "Total contract value"], [money(inT), "Received"], [money(contracts - inT), "Still to collect"], [money(outT), "Paid to craftsmen"], [money(inT - outT), "Cash position"]]
        .map(function (k) { return '<div class="kpi"><b>' + k[0] + "</b><span>" + k[1] + "</span></div>"; }).join("");
      addSpentKpi();
      $("#prow").innerHTML = r[0].data.length ? r[0].data.map(function (y) {
        return '<div class="row"><div class="grow"><b>' + (y.direction === "in" ? "Received " : "Paid out ") + money(y.amount) + "</b><small>" + dstr(y.paid_at) + " · " + esc(y.hk_projects ? y.hk_projects.ref + " " + y.hk_projects.title : "") + (y.method ? " · " + esc(y.method) : "") + (y.reference ? " · ref " + esc(y.reference) : "") + "</small></div></div>";
      }).join("") : '<p class="empty">No payments yet. Record them inside a project.</p>';
    }).catch(fail);
  }

  /* ----- Activity tab ----- */
  function paneActivity() {
    S.proj = null;
    $("#pane").innerHTML = '<div class="rows" id="actrows"><p class="empty">Loading…</p></div>';
    sb.from("hk_activity").select("*,hk_projects(ref)").order("created_at", { ascending: false }).limit(150).then(function (r) {
      if (r.error) return fail(r.error);
      $("#actrows").innerHTML = r.data.length ? r.data.map(function (a) {
        return '<div class="row"><div class="grow"><b>' + esc(a.action) + "</b><small>" + new Date(a.created_at).toLocaleString() + (a.hk_projects ? " · " + esc(a.hk_projects.ref) : "") + " · " + esc(a.actor || "") + (a.detail ? " · " + esc(a.detail) : "") + "</small></div></div>";
      }).join("") : '<p class="empty">No activity yet.</p>';
    });
  }


  /* =====================================================================
     CLIENT CONTROL: accounts, suspend, messages, shared documents
     ===================================================================== */
  function loadClients() {
    return sb.rpc("hk_admin_clients").then(function (r) { if (r.error) throw r.error; S.clients = r.data || []; return S.clients; });
  }
  function paneClients() {
    S.proj = null;
    $("#pane").innerHTML = '<div class="bar"><input class="search" id="cterm" placeholder="Search name, email or WhatsApp" value="' + esc(S.cTerm || "") + '"><select id="cflt"><option value="">All clients</option><option value="blocked"' + (S.cFlt === "blocked" ? " selected" : "") + '>Suspended</option><option value="active"' + (S.cFlt === "active" ? " selected" : "") + '>With a project</option></select></div><div class="rows" id="crows"><p class="empty">Loading…</p></div>';
    var draw = function () {
      var t = (S.cTerm || "").toLowerCase();
      var list = S.clients.filter(function (c) {
        if (S.cFlt === "blocked" && !c.blocked) return false;
        if (S.cFlt === "active" && !Number(c.projects)) return false;
        return !t || (c.email + " " + c.full_name + " " + c.whatsapp).toLowerCase().indexOf(t) > -1;
      });
      $("#crows").innerHTML = list.length ? list.map(function (c) {
        return '<div class="row' + (c.blocked ? " off" : "") + '"><div class="grow"><b>' + esc(c.full_name || c.email) + "</b><small>" + esc(c.email) + (c.whatsapp ? " · " + esc(c.whatsapp) : "") + "</small><small>Joined " + dstr(c.created_at) + (c.last_sign_in_at ? " · last seen " + dstr(c.last_sign_in_at) : "") + " · " + c.requests + " request(s) · " + c.projects + " project(s)</small></div>" +
          (c.blocked ? '<span class="tag off">Suspended</span>' : "") + '<button class="btn btn-ghost btn-sm" data-cl="' + c.id + '">Manage</button></div>';
      }).join("") : '<p class="empty">No clients found.</p>';
    };
    $("#cterm").oninput = function () { S.cTerm = this.value; draw(); };
    $("#cflt").onchange = function () { S.cFlt = this.value; draw(); };
    $("#crows").onclick = function (e) { var b = e.target.closest("[data-cl]"); if (b) clientManage(b.dataset.cl); };
    loadClients().then(draw).catch(fail);
  }

  function clientManage(id) {
    var c = S.clients.filter(function (x) { return x.id === id; })[0]; if (!c) return;
    Promise.all([
      sb.from("hk_projects").select("id,ref,title,status").eq("client_id", id).order("created_at", { ascending: false }),
      sb.from("hk_client_documents").select("*").eq("client_id", id).order("created_at", { ascending: false }),
      sb.from("hk_client_messages").select("*").eq("client_id", id).order("created_at", { ascending: false }).limit(10),
      sb.from("hk_requests").select("id,ref,status,building_type,created_at").eq("user_id", id).order("created_at", { ascending: false })
    ]).then(function (r) {
      r.forEach(unwrap);
      var wa = c.whatsapp ? String(c.whatsapp).replace(/\D/g, "") : "";
      var html = "<h3 style='margin-bottom:.3rem'>" + esc(c.full_name || c.email) + (c.blocked ? ' <span class="tag off">Suspended</span>' : "") + "</h3><p class=\"hint\" style=\"margin-bottom:1rem\">" + esc(c.email) + "</p>" +
        '<div class="acts" style="margin-bottom:1rem"><button class="btn btn-gold btn-sm" id="cm_msg">Send message</button><button class="btn btn-ghost btn-sm" id="cm_doc">Share document</button>' +
        (wa ? '<a class="btn btn-ghost btn-sm" target="_blank" rel="noopener" href="https://wa.me/' + wa + '">WhatsApp</a>' : "") + '<a class="btn btn-ghost btn-sm" href="mailto:' + esc(c.email) + '">Email</a>' +
        '<button class="btn ' + (c.blocked ? "btn-gold" : "btn-danger") + ' btn-sm" id="cm_blk">' + (c.blocked ? "Restore access" : "Suspend access") + "</button></div>" +
        '<div class="field"><label for="cm_note">Private note about this client</label><textarea id="cm_note" rows="2">' + esc(c.note || "") + '</textarea></div><button class="btn btn-ghost btn-sm" id="cm_ns" style="margin:.4rem 0 1rem">Save note</button>' +
        '<h4 class="sub">Projects</h4>' + (r[0].data.length ? r[0].data.map(function (p) { return '<div class="row"><div class="grow"><b>' + esc(p.title) + "</b><small>" + esc(p.ref) + " · " + esc(p.status) + '</small></div><button class="btn btn-ghost btn-sm" data-pj="' + p.id + '">Open</button></div>'; }).join("") : '<p class="hint">No project linked yet. Link one from the project\'s Edit screen.</p>') +
        '<h4 class="sub">Requests</h4>' + (r[3].data.length ? r[3].data.map(function (q) { return '<div class="row"><div class="grow"><b>' + esc(q.ref) + "</b><small>" + esc(q.building_type || "") + " · " + esc(q.status) + " · " + dstr(q.created_at) + "</small></div></div>"; }).join("") : '<p class="hint">No requests.</p>') +
        '<h4 class="sub">Shared documents</h4>' + (r[1].data.length ? r[1].data.map(function (d) { return '<div class="row"><div class="grow"><b>' + esc(d.title) + "</b><small>" + esc(d.kind) + '</small></div><button class="btn btn-ghost btn-sm" data-deldoc="' + d.id + '">Remove</button></div>'; }).join("") : '<p class="hint">Nothing shared.</p>') +
        '<h4 class="sub">Recent messages</h4>' + (r[2].data.length ? r[2].data.map(function (m) { return '<div class="row"><div class="grow"><b>' + esc(m.title) + "</b><small>" + dstr(m.created_at) + '</small></div><button class="btn btn-ghost btn-sm" data-delmsg="' + m.id + '">Remove</button></div>'; }).join("") : '<p class="hint">No messages sent.</p>');
      openModal(html);
      var box = $("#modalBox");
      $("#cm_msg").onclick = function () { closeModal(); msgForm(c); };
      $("#cm_doc").onclick = function () { closeModal(); docForm(c, r[0].data); };
      $("#cm_blk").onclick = function () {
        if (!c.blocked && !confirm("Suspend this client? They will no longer see projects, payments, messages or documents.")) return;
        sb.from("hk_client_flags").upsert({ client_id: c.id, blocked: !c.blocked, note: $("#cm_note").value.trim() || null, updated_at: new Date().toISOString() }).then(unwrap)
          .then(function () { return logAct(null, c.blocked ? "Client restored" : "Client suspended", c.email); }).then(function () { closeModal(); toast(c.blocked ? "Access restored" : "Client suspended"); paneClients(); }).catch(fail);
      };
      $("#cm_ns").onclick = function () {
        sb.from("hk_client_flags").upsert({ client_id: c.id, blocked: c.blocked, note: $("#cm_note").value.trim() || null, updated_at: new Date().toISOString() }).then(unwrap).then(function () { toast("Note saved"); c.note = $("#cm_note").value.trim(); }).catch(fail);
      };
      box.onclick = function (e) {
        var t = e.target.closest("[data-pj],[data-deldoc],[data-delmsg]"); if (!t) return;
        if (t.dataset.pj) { closeModal(); S.tab = "projects"; S.proj = t.dataset.pj; drawTabs(); return projectDetail(); }
        var tb = t.dataset.deldoc ? "hk_client_documents" : "hk_client_messages", id2 = t.dataset.deldoc || t.dataset.delmsg;
        if (confirm("Remove this?")) sb.from(tb).delete().eq("id", id2).then(unwrap).then(function () { toast("Removed"); clientManage(c.id); }).catch(fail);
      };
    }).catch(fail);
  }

  function msgForm(c, then) {
    var opts = c ? [[c.id, (c.full_name || c.email)]] : [["", "All clients (broadcast)"]].concat((S.clients || []).map(function (x) { return [x.id, (x.full_name || x.email) + " · " + x.email]; }));
    openForm({
      title: c ? "Message to " + (c.full_name || c.email) : "New message", saveLabel: "Send", fields: [
        { name: "client_id", label: "Send to", type: "select", full: true, options: opts, value: c ? c.id : "" },
        { name: "title", label: "Title *", required: true, full: true, hint: "Shown at the top of their portal. Never include craftsman names or contacts." },
        { name: "body", label: "Message", type: "textarea", full: true },
        { name: "mail", label: "Also send by email (single client only)", type: "checkbox", value: true }
      ],
      onSave: function (v) {
        if (v.title.length < 2) throw new Error("Write a title");
        return sb.from("hk_client_messages").insert({ client_id: v.client_id || null, title: v.title, body: v.body || null }).then(unwrap)
          .then(function () { return v.mail && v.client_id ? emailClient(v.client_id, v.title, v.body, null).then(function (ok) { if (!ok) toast("Saved in the portal. Email was not sent: check Resend setup", true); }) : null; })
          .then(function () { return logAct(null, v.client_id ? "Message sent" : "Broadcast sent", v.title); }).then(function () { toast("Sent"); if (S.tab === "msgs") paneMessages(); });
      }
    });
  }
  function docForm(c, projects) {
    openForm({
      title: "Share a document with " + (c.full_name || c.email), saveLabel: "Share", fields: [
        { name: "title", label: "Title *", required: true, full: true, hint: "e.g. Building agreement, Stage 1 receipt, Approved drawing" },
        { name: "kind", label: "Type", type: "select", options: [["document", "Document"], ["agreement", "Agreement"], ["receipt", "Receipt"], ["drawing", "Drawing"], ["report", "Progress report"]] },
        { name: "project_id", label: "Project", type: "select", options: [["", "None"]].concat((projects || []).map(function (p) { return [p.id, p.ref + " · " + p.title]; })) },
        { name: "url", label: "Link *", required: true, full: true, hint: "Paste a Google Drive, Dropbox or other https link. Set the file to \"anyone with the link can view\"." }
      ],
      onSave: function (v) {
        var u = safeUrl(v.url); if (!/^https:\/\//i.test(u)) throw new Error("The link must start with https://");
        return sb.from("hk_client_documents").insert({ client_id: c.id, project_id: v.project_id || null, title: v.title, kind: v.kind, url: u }).then(unwrap)
          .then(function () { return logAct(v.project_id || null, "Document shared", v.title + " with " + c.email); }).then(function () { toast("Shared"); });
      }
    });
  }
  function paneMessages() {
    S.proj = null;
    $("#pane").innerHTML = '<div class="bar"><button class="btn btn-gold btn-sm" id="nm">+ New message</button></div><div class="rows" id="mrows"><p class="empty">Loading…</p></div>';
    $("#nm").onclick = function () { (S.clients ? Promise.resolve() : loadClients()).then(function () { msgForm(null); }).catch(fail); };
    Promise.all([sb.from("hk_client_messages").select("*").order("created_at", { ascending: false }).limit(100), S.clients ? Promise.resolve() : loadClients()]).then(function (r) {
      unwrap(r[0]);
      var nm = {}; S.clients.forEach(function (c) { nm[c.id] = c.full_name || c.email; });
      $("#mrows").innerHTML = r[0].data.length ? r[0].data.map(function (m) {
        return '<div class="row"><div class="grow"><b>' + esc(m.title) + "</b><small>" + (m.client_id ? "To " + esc(nm[m.client_id] || "client") : "To all clients") + " · " + new Date(m.created_at).toLocaleString() + "</small>" + (m.body ? "<small>" + esc(m.body) + "</small>" : "") + '</div><button class="btn btn-ghost btn-sm" data-dm="' + m.id + '">Remove</button></div>';
      }).join("") : '<p class="empty">No messages sent yet.</p>';
      $("#mrows").onclick = function (e) { var b = e.target.closest("[data-dm]"); if (b && confirm("Remove this message?")) sb.from("hk_client_messages").delete().eq("id", b.dataset.dm).then(unwrap).then(function () { toast("Removed"); paneMessages(); }).catch(fail); };
    }).catch(fail);
  }


  /* ----- Settings tab: where clients pay ----- */
  var PRICEKEYS = [["price_fee_pct", "SLI management fee (%)", "Added on top of build cost"], ["price_buffer_pct", "Safety allowance (%)", "Contingency added on top"], ["price_extra", "Extra amount added to every estimate (NGN)", ""], ["price_usd_rate", "Naira per US dollar", "Update this when the rate moves"], ["price_range_pct", "Estimate range (+/- %)", "Clients see a range around the estimate"], ["price_split", "Stage payment split (%)", "Seven numbers in stage order adding to 100: Plans, Foundation to Roof, Power and Water, Finishing, Furniture, Fence, Handover"]];
  var PAYKEYS = [["pay_bank", "Bank or wallet name", "e.g. PalmPay, Access Bank, Opay"], ["pay_name", "Account name", ""], ["pay_number", "Account number", ""], ["pay_note", "Instruction shown to clients", "e.g. Use your project reference as the narration, then send the receipt on WhatsApp."]];
  function paneSettings() {
    PAYKEYS = PAYKEYS.filter(function (k) { return k[0].indexOf("pay_") === 0; }).concat(PRICEKEYS);
    S.proj = null;
    $("#pane").innerHTML = '<p class="empty">Loading…</p>';
    sb.from("hk_settings").select("key,value").then(function (r) {
      if (r.error) return fail(r.error);
      var v = {}; r.data.forEach(function (x) { v[x.key] = x.value; });
      $("#pane").innerHTML = '<div class="req"><h4><span>Pricing and payment settings</span></h4><p class="hint" style="margin-bottom:1rem">Account details show on each client project. Fee, allowance, extra amount and exchange rate drive the price estimator on the home page. Per sqm and per room rates are set on each building type.</p><form id="sf"><div class="form-grid">' +
        PAYKEYS.map(function (k) { return '<div class="field' + (k[0] === "pay_note" ? " full" : "") + '"><label for="' + k[0] + '">' + k[1] + '</label><' + (k[0] === "pay_note" ? "textarea" : "input") + ' id="' + k[0] + '" maxlength="300"' + (k[0] === "pay_note" ? ">" + esc(v[k[0]] || "") + "</textarea>" : ' value="' + esc(v[k[0]] || "") + '">') + (k[2] ? '<span class="hint">' + k[2] + "</span>" : "") + "</div>"; }).join("") +
        '</div><button class="btn btn-gold" type="submit" style="margin-top:1rem">Save</button></form></div>';
      $("#sf").onsubmit = function (e) {
        e.preventDefault();
        sb.from("hk_settings").upsert(PAYKEYS.map(function (k) { return { key: k[0], value: $("#" + k[0]).value.trim() || null, updated_at: new Date().toISOString() }; })).then(unwrap)
          .then(function () { return logAct(null, "Payment details updated"); }).then(function () { toast("Saved"); }).catch(fail);
      };
    });
  }


  /* ----- Price a project from the rate card and split it across stages ----- */
  function priceProject(p) {
    Promise.all([sb.from("hk_building_types").select("slug,name,pricing_mode,rate_main,rate_room,floors_min,floors_max,stair_cost,extra_cost").order("sort_order"), sb.from("hk_settings").select("key,value")]).then(function (r) {
      r.forEach(unwrap);
      var types = r[0].data.filter(function (t) { return Number(t.rate_main) > 0; }), cfg = {};
      r[1].data.forEach(function (x) { cfg[x.key] = x.value; });
      if (!types.length) throw new Error("Set rates on the Building types tab first");
      var split = String(cfg.price_split || "8,36,10,25,8,8,5").split(",").map(function (x) { return Number(x) || 0; });
      if (split.length !== PHASES.length || Math.abs(split.reduce(function (a, b) { return a + b; }, 0) - 100) > 0.01) throw new Error("Stage split in Pricing and payment must be 7 numbers adding to 100");
      openForm({
        title: "Price this project", saveLabel: "Calculate and apply", fields: [
          { name: "type", label: "Building type", type: "select", full: true, value: p.building_type, options: types.map(function (t) { return [t.slug, t.name]; }) },
          { name: "plot", label: "Plot size (sqm)", type: "number", min: 1, required: true, value: 600 },
          { name: "foot", label: "Footprint per floor (sqm)", type: "number", min: 0, value: 150, hint: "Ignored for fence only" },
          { name: "floors", label: "Floors", type: "number", min: 1, value: 1 },
          { name: "rooms", label: "Rooms (flats, terraces, commercial)", type: "number", min: 0, value: 0 },
          { name: "fence", label: "Include fence and gate around plot", type: "checkbox" }
        ],
        onSave: function (v) {
          var t = types.filter(function (x) { return x.slug === v.type; })[0], fence = types.filter(function (x) { return x.pricing_mode === "perimeter"; })[0];
          var plot = Number(v.plot) || 0, perim = 4 * Math.sqrt(plot), base;
          if (t.pricing_mode === "perimeter") base = perim * Number(t.rate_main);
          else {
            var nf = Math.min(Math.max(Number(v.floors) || 1, Number(t.floors_min) || 1), Math.max(Number(t.floors_max) || 1, Number(t.floors_min) || 1));
            base = (Number(v.foot) || 0) * nf * Number(t.rate_main) + Math.max(0, nf - 1) * Number(t.stair_cost || 0) + Number(t.extra_cost || 0) + (Number(v.rooms) || 0) * Number(t.rate_room);
            if (v.fence && fence) base += perim * Number(fence.rate_main);
          }
          if (!(base > 0)) throw new Error("Enter the plot and footprint");
          var total = Math.round((base * (1 + (Number(cfg.price_fee_pct) || 0) / 100 + (Number(cfg.price_buffer_pct) || 0) / 100) + (Number(cfg.price_extra) || 0)) / 1000) * 1000;
          var usd = Math.round(total / (Number(cfg.price_usd_rate) || 1380) / 100) * 100;
          if (!confirm("Set the contract value to " + money(total) + " (about $" + usd.toLocaleString() + ") and split it across the 7 stages?")) throw new Error("Cancelled");
          return sb.from("hk_projects").update({ contract_value: total, building_type: t.slug }).eq("id", p.id).then(unwrap).then(function () {
            return sb.from("hk_project_stages").select("id,phase").eq("project_id", p.id);
          }).then(function (s) {
            unwrap(s);
            return Promise.all(s.data.map(function (st) {
              var i = PHASES.map(function (x) { return x[0]; }).indexOf(st.phase);
              return sb.from("hk_project_stages").update({ amount_due: Math.round(total * (split[i] || 0) / 100 / 1000) * 1000 }).eq("id", st.id).then(unwrap);
            }));
          }).then(function () { return logAct(p.id, "Project priced", money(total)); }).then(function () { toast("Priced and split across stages"); projectDetail(); });
        }
      });
    }).catch(fail);
  }

  function exportCsv(name, rows) {
    var csv = rows.map(function (r) { return r.map(function (c) { c = c == null ? "" : String(c); if (/^[=+\-@]/.test(c)) c = "'" + c; return '"' + c.replace(/"/g, '""') + '"'; }).join(","); }).join("\n");
    var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" })); a.download = name; document.body.appendChild(a); a.click(); a.remove();
  }


  /* =====================================================================
     SITE REPORTS, CHECKLIST, EXPENSES, RATINGS, ALERTS, TEAM, NOTIFICATIONS
     ===================================================================== */
  var STD_CHECKLIST = ["Land ownership documents received", "Plot survey completed", "Soil test done", "Building plan approved", "Signed building agreement", "First stage payment received", "Site handed to foreman", "Final inspection passed", "Snag list cleared", "Keys handed over"];
  var isOwner = function () { return S.role === "owner"; };
  function emailClient(clientId, subject, body, ref) {
    return sb.functions.invoke("notify-client", { body: { client_id: clientId, subject: subject, body: body || "", project_ref: ref || null } }).then(function (r) {
      if (r.error || !r.data || r.data.ok === false) { if (r.data && r.data.reason === "not_configured") S.emailOff = true; return false; }
      return true;
    }, function () { return false; });
  }
  function notifyProject(pid, title, body) {
    if (!isOwner()) return Promise.resolve();
    return sb.from("hk_projects").select("client_id").eq("id", pid).single().then(function (r) {
      if (r.data && r.data.client_id) return sb.from("hk_client_messages").insert({ client_id: r.data.client_id, project_id: pid, title: title, body: body || null }).then(function () { return emailClient(r.data.client_id, title, body, null); });
    }).then(function () {}, function () {});
  }
  function extraSections(p, reports, checks, exps) {
    var h = '<h3 class="sub">Site visit reports</h3><div class="bar"><button class="btn btn-gold btn-sm" id="addRep">+ Add site report</button></div><div class="rows">' +
      (reports.length ? reports.map(function (r) {
        var th = (r.hk_site_report_media || []).map(function (m) { var u = safeUrl(m.url); return u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener"><img class="thumb" src="' + esc(u) + '" alt="" loading="lazy"></a>' : ""; }).join("");
        return '<div class="row asn"><div class="grow"><b>' + esc(r.title) + "</b><small>" + new Date(r.created_at).toLocaleString() + (r.visible ? " · visible to client" : " · hidden from client") + "</small>" + (r.body ? "<small>" + esc(r.body) + "</small>" : "") + (th ? '<div class="thumbs">' + th + "</div>" : "") + '</div><button class="btn btn-ghost btn-sm" data-delrep="' + r.id + '">Remove</button></div>';
      }).join("") : '<p class="empty">No site reports yet. Add photos from each visit so the client can follow the build.</p>') + "</div>";
    var done = checks.filter(function (c) { return c.done; }).length;
    h += '<h3 class="sub">Client onboarding checklist (' + done + "/" + checks.length + ')</h3><div class="bar"><button class="btn btn-gold btn-sm" id="addCk">+ Add item</button>' + (checks.length ? "" : '<button class="btn btn-ghost btn-sm" id="stdCk">Add standard checklist</button>') + '</div><div class="rows">' +
      (checks.length ? checks.map(function (c) {
        return '<div class="row' + (c.done ? " off" : "") + '"><div class="grow"><b>' + esc(c.label) + "</b>" + (c.done_at ? "<small>Done " + dstr(c.done_at) + "</small>" : "") + '</div><button class="btn btn-ghost btn-sm" data-ck="' + c.id + '" data-v="' + (c.done ? 0 : 1) + '">' + (c.done ? "Undo" : "Mark done") + '</button><button class="btn btn-ghost btn-sm" data-delck="' + c.id + '">Remove</button></div>';
      }).join("") : '<p class="empty">No checklist yet.</p>') + "</div>";
    if (isOwner()) {
      var tot = exps.reduce(function (t, x) { return t + Number(x.amount); }, 0);
      h += '<h3 class="sub">Site expenses (' + money(tot) + ')</h3><div class="bar"><button class="btn btn-gold btn-sm" id="addExp">+ Add expense</button></div><div class="rows">' +
        (exps.length ? exps.map(function (x) {
          return '<div class="row"><div class="grow"><b>' + esc(x.item) + " · " + money(x.amount) + "</b><small>" + esc(x.category) + " · " + dstr(x.spent_at) + (x.note ? " · " + esc(x.note) : "") + '</small></div><button class="btn btn-ghost btn-sm" data-delexp="' + x.id + '">Remove</button></div>';
        }).join("") : '<p class="empty">No expenses logged.</p>') + "</div>";
    }
    return h;
  }
  function reportForm(p) {
    openModal("<h3 style='margin-bottom:1rem'>Add site report</h3><form id=\"rfm\"><div class=\"form-grid\">" +
      '<div class="field full"><label for="r_t">Title *</label><input id="r_t" required maxlength="120" placeholder="e.g. Foundation poured, week 3"></div>' +
      '<div class="field full"><label for="r_b">What was done</label><textarea id="r_b" maxlength="1500"></textarea></div>' +
      '<div class="field full"><label for="r_f">Photos (JPG, PNG or WebP, up to 10)</label><input id="r_f" type="file" multiple accept="image/jpeg,image/png,image/webp"></div>' +
      '<div class="field check"><label for="r_v">Show to client</label><input id="r_v" type="checkbox" checked></div></div>' +
      '<div style="margin-top:1.2rem"><button class="btn btn-gold" id="r_s" type="submit">Publish</button></div></form>');
    $("#rfm").addEventListener("submit", function (e) {
      e.preventDefault();
      var files = Array.prototype.slice.call($("#r_f").files).slice(0, 10), vis = $("#r_v").checked, title = $("#r_t").value.trim();
      $("#r_s").disabled = true;
      Promise.all(files.map(function (f) { return uploadImage(f, "reports/" + p.id); })).then(function (urls) {
        return sb.from("hk_site_reports").insert({ project_id: p.id, title: title, body: $("#r_b").value.trim() || null, visible: vis }).select("id").single().then(unwrap).then(function (r) {
          return urls.length ? sb.from("hk_site_report_media").insert(urls.map(function (u) { return { report_id: r.data.id, url: u }; })).then(unwrap) : null;
        });
      }).then(function () { return logAct(p.id, "Site report added", title); })
        .then(function () { return vis ? notifyProject(p.id, "New site update", title) : null; })
        .then(function () { closeModal(); toast("Published"); projectDetail(); }).catch(function (err) { $("#r_s").disabled = false; fail(err); });
    });
  }
  function checkForm(p) {
    openForm({ title: "Add checklist item", fields: [{ name: "label", label: "Item *", required: true, full: true }], onSave: function (v) {
      return sb.from("hk_checklist").insert({ project_id: p.id, label: v.label, sort_order: 99 }).then(unwrap).then(function () { toast("Added"); projectDetail(); });
    } });
  }
  function expForm(p) {
    openForm({ title: "Add site expense", fields: [
      { name: "item", label: "Item *", required: true, full: true, hint: "e.g. 100 bags of cement" },
      { name: "category", label: "Category", type: "select", options: [["materials", "Materials"], ["labour", "Labour"], ["transport", "Transport"], ["permits", "Permits and approvals"], ["other", "Other"]] },
      { name: "amount", label: "Amount (NGN) *", type: "number", required: true, min: 0 },
      { name: "spent_at", label: "Date", type: "date", value: new Date().toISOString().slice(0, 10) }, { name: "note", label: "Note" }
    ], onSave: function (v) {
      var amt = Number(v.amount); if (!(amt >= 0) || !v.item) throw new Error("Enter the item and amount");
      return sb.from("hk_expenses").insert({ project_id: p.id, item: v.item, category: v.category, amount: amt, spent_at: v.spent_at || undefined, note: v.note || null }).then(unwrap)
        .then(function () { return logAct(p.id, "Expense logged", v.item + " " + money(amt)); }).then(function () { toast("Logged"); projectDetail(); });
    } });
  }
  function rateForm(a, refresh) {
    openForm({ title: "Rate " + ((a.hk_craftsmen || {}).full_name || "craftsman"), saveLabel: "Save rating", fields: [
      { name: "rating", label: "Quality of work", type: "select", value: a.rating || 5, options: [[5, "5 Excellent"], [4, "4 Good"], [3, "3 Fair"], [2, "2 Poor"], [1, "1 Bad"]] },
      { name: "note", label: "Private note", type: "textarea", full: true, value: a.rating_note }
    ], onSave: function (v) {
      return sb.from("hk_assignments").update({ rating: Number(v.rating), rating_note: v.note || null }).eq("id", a.id).then(unwrap).then(function () {
        return sb.from("hk_assignments").select("rating").eq("craftsman_id", a.craftsman_id).not("rating", "is", null);
      }).then(function (r) {
        unwrap(r); var n = r.data.length; if (!n) return;
        var avg = Math.round(10 * r.data.reduce(function (t, x) { return t + x.rating; }, 0) / n) / 10;
        return sb.from("hk_craftsmen").update({ rating: avg }).eq("id", a.craftsman_id).then(unwrap);
      }).then(function () { return logAct(a.project_id, "Craftsman rated " + v.rating + "/5", (a.hk_craftsmen || {}).full_name); }).then(function () { toast("Rating saved"); refresh(); });
    } });
  }

  /* ----- Alerts ----- */
  function paneAlerts() {
    S.proj = null;
    $("#pane").innerHTML = '<div class="rows" id="alrows"><p class="empty">Checking…</p></div>';
    var today = new Date().toISOString().slice(0, 10), ago = function (d) { return new Date(Date.now() - d * 864e5).toISOString(); };
    Promise.all([
      sb.from("hk_projects").select("id,ref,title,client_name,status,target_date,contract_value").not("status", "in", "(completed,handed_over,cancelled)"),
      sb.from("hk_project_stages").select("project_id,phase,amount_due,due_date,status"),
      sb.from("hk_payments").select("project_id,direction,amount"),
      sb.from("hk_assignments").select("id,project_id,delivered_at,hk_craftsmen(full_name),hk_crafts(name),hk_projects(ref)").eq("status", "delivered").lt("delivered_at", ago(2)),
      sb.from("hk_snags").select("project_id,title,severity,hk_projects(ref)").eq("status", "open").in("severity", ["major", "critical"]),
      sb.from("hk_requests").select("ref,full_name,created_at").eq("status", "new").lt("created_at", ago(2))
    ]).then(function (r) {
      r.forEach(unwrap);
      var out = [], sev = function (t, title, d) { out.push({ t: t, title: title, d: d }); };
      var recv = {}; r[2].data.forEach(function (y) { if (y.direction === "in") recv[y.project_id] = (recv[y.project_id] || 0) + Number(y.amount); });
      r[0].data.forEach(function (p) {
        if (p.target_date && p.target_date < today) sev("off", "Past target date: " + p.ref + " " + p.title, "Target was " + dstr(p.target_date));
        if (isOwner()) {
          var due = r[1].data.filter(function (s) { return s.project_id === p.id && s.due_date && s.due_date <= today; }).reduce(function (t, s) { return t + Number(s.amount_due); }, 0);
          var gap = due - (recv[p.id] || 0);
          if (gap > 0) sev("off", "Payment overdue: " + p.ref + " " + p.client_name, money(gap) + " is due by now and not yet received");
        }
      });
      r[3].data.forEach(function (a) { sev("mid", "Waiting for your approval: " + ((a.hk_crafts || {}).name || "craft") + " on " + ((a.hk_projects || {}).ref || ""), "Delivered " + dstr(a.delivered_at)); });
      r[4].data.forEach(function (s) { sev(s.severity === "critical" ? "off" : "mid", "Open " + s.severity + " snag: " + s.title, (s.hk_projects || {}).ref || ""); });
      r[5].data.forEach(function (q) { sev("mid", "Request not answered for 2 days: " + q.ref, q.full_name); });
      $("#alrows").innerHTML = out.length ? out.map(function (a) { return '<div class="row"><div class="grow"><b>' + esc(a.title) + "</b><small>" + esc(a.d) + '</small></div><span class="tag ' + a.t + '">' + (a.t === "off" ? "Urgent" : "Attention") + "</span></div>"; }).join("") : '<p class="empty">Nothing needs attention. Well done.</p>';
    }).catch(fail);
  }

  /* ----- Team (staff accounts) ----- */
  function paneTeam() {
    S.proj = null;
    $("#pane").innerHTML = '<div class="bar"><button class="btn btn-gold btn-sm" id="addTm">+ Add staff</button></div><p class="hint" style="margin-bottom:1rem">Staff can run projects, engaged craftsmen, site reports and requests. They cannot see payments, expenses, client accounts, messages or pricing settings.</p><div class="rows" id="tmrows"><p class="empty">Loading…</p></div>';
    $("#addTm").onclick = function () {
      openForm({ title: "Add staff member", saveLabel: "Add", fields: [{ name: "email", label: "Their email *", type: "email", required: true, full: true, hint: "They must first create a free account on the client page with this email." }],
        onSave: function (v) { return sb.rpc("hk_admin_add_staff", { p_email: v.email }).then(unwrap).then(function () { return logAct(null, "Staff added", v.email); }).then(function () { toast("Added"); paneTeam(); }); } });
    };
    sb.rpc("hk_admin_team").then(function (r) {
      if (r.error) return fail(r.error);
      $("#tmrows").innerHTML = r.data.map(function (m) {
        return '<div class="row"><div class="grow"><b>' + esc(m.email) + "</b><small>Since " + dstr(m.created_at) + '</small></div><span class="tag ' + (m.role === "owner" ? "on" : "mid") + '">' + esc(m.role) + "</span>" + (m.role === "staff" ? '<button class="btn btn-ghost btn-sm" data-rm="' + m.user_id + '">Remove</button>' : "") + "</div>";
      }).join("");
      $("#tmrows").onclick = function (e) { var b = e.target.closest("[data-rm]"); if (b && confirm("Remove this staff member's admin access?")) sb.rpc("hk_admin_remove_staff", { p_user: b.dataset.rm }).then(unwrap).then(function () { toast("Removed"); paneTeam(); }).catch(fail); };
    });
  }

  /* ----- Craftsman payouts and expenses summary (inside Payments tab) ----- */
  function addSpentKpi() { var k = $("#pk"); if (k && S.spent != null && S.spentDone && !k.querySelector(".kspent")) k.insertAdjacentHTML("beforeend", '<div class="kpi kspent"><b>' + money(S.spent) + "</b><span>Site expenses logged</span></div>"); }
  function payoutPanel() {
    return Promise.all([
      sb.from("hk_assignments").select("id,agreed_amount,status,project_id,hk_craftsmen(full_name),hk_crafts(name),hk_projects(ref)").neq("status", "rejected").gt("agreed_amount", 0),
      sb.from("hk_payments").select("assignment_id,amount").eq("direction", "out").not("assignment_id", "is", null),
      sb.from("hk_expenses").select("amount")
    ]).then(function (r) {
      r.forEach(unwrap);
      var paid = {}; r[1].data.forEach(function (y) { paid[y.assignment_id] = (paid[y.assignment_id] || 0) + Number(y.amount); });
      var owed = r[0].data.map(function (a) { return { a: a, owe: Number(a.agreed_amount) - (paid[a.id] || 0) }; }).filter(function (x) { return x.owe > 0; }).sort(function (x, y) { return (y.a.status === "approved") - (x.a.status === "approved") || y.owe - x.owe; });
      var spent = r[2].data.reduce(function (t, x) { return t + Number(x.amount); }, 0);
      return { spent: spent, html: '<h3 class="sub">Craftsmen still owed (' + money(owed.reduce(function (t, x) { return t + x.owe; }, 0)) + ')</h3><div class="rows">' +
        (owed.length ? owed.slice(0, 40).map(function (x) { return '<div class="row"><div class="grow"><b>' + esc((x.a.hk_craftsmen || {}).full_name || "") + " · " + money(x.owe) + "</b><small>" + esc((x.a.hk_crafts || {}).name || "") + " · " + esc((x.a.hk_projects || {}).ref || "") + " · " + (x.a.status === "approved" ? "approved, ready to pay" : esc(x.a.status.replace("_", " "))) + "</small></div></div>"; }).join("") : '<p class="empty">Nobody is owed anything.</p>') + "</div>" };
    });
  }

  /* =====================================================================
     MANUAL TOOLS, SITE DETAILS, BACKUP AND EXPORT, SECURITY, TWO STEP SIGN IN
     ===================================================================== */
  var SITEKEYS = [["site_whatsapp", "WhatsApp number (digits only, with country code)"], ["site_phone", "Phone number shown on the site"], ["site_email", "Public contact email"],
    ["site_address", "Office or meeting address"], ["site_cac", "Company registration (CAC) number, shown on the Trust page"], ["site_since", "Year you started building"], ["site_hours", "Opening hours"], ["site_facebook", "Facebook page link"], ["site_instagram", "Instagram link"], ["site_tiktok", "TikTok link"]];

  function requestForm() {
    var bt = (S.btypes || []).map(function (b) { return [b.slug, b.name]; });
    openForm({ title: "Add a request manually", saveLabel: "Add request", fields: [
      { name: "full_name", label: "Client full name *", required: true, full: true }, { name: "email", label: "Email *", type: "email", required: true }, { name: "whatsapp", label: "WhatsApp or phone" },
      { name: "country", label: "Country they live in" }, { name: "source", label: "Where did they come from?", type: "select", value: "whatsapp", options: [["whatsapp", "WhatsApp"], ["phone", "Phone call"], ["walk-in", "Walk in"], ["referral", "Referral"], ["social", "Social media"], ["other", "Other"]] },
      { name: "building_type", label: "Building type", type: "select", options: [["", "Not decided"]].concat(bt) }, { name: "package", label: "Package wanted" },
      { name: "site_location", label: "Plot location", full: true }, { name: "budget", label: "Budget" }, { name: "details", label: "What did they ask for?", type: "textarea", full: true }],
      onSave: function (v) {
        return sb.from("hk_requests").insert({ full_name: v.full_name, email: v.email, whatsapp: v.whatsapp || null, country: v.country || null, source: v.source, building_type: v.building_type || null, package: v.package || null, site_location: v.site_location || null, budget: v.budget || null, details: v.details || null, status: "new" }).then(unwrap)
          .then(function () { return logAct(null, "Request added manually", v.full_name); }).then(function () { toast("Request added"); loadCrafts(); S.tab = "reqs"; drawTabs(); route(); });
      } });
  }

  function siteForm() {
    sb.from("hk_settings").select("key,value").like("key", "site\\_%").then(function (r) {
      unwrap(r); var v = {}; r.data.forEach(function (x) { v[x.key] = x.value; });
      openForm({ title: "Site and contact details", saveLabel: "Save", fields: SITEKEYS.map(function (k) { return { name: k[0], label: k[1], value: v[k[0]] || "", full: k[0] === "site_address" || k[0] === "site_cac" }; }),
        onSave: function (x) {
          var bad = ["site_facebook", "site_instagram", "site_tiktok"].filter(function (k) { return x[k] && !/^https:\/\//i.test(x[k]); });
          if (bad.length) throw new Error("Social links must start with https://");
          if (x.site_whatsapp && !/^\d{8,15}$/.test(x.site_whatsapp)) throw new Error("WhatsApp number must be digits only, for example 2349063650986");
          return sb.from("hk_settings").upsert(SITEKEYS.map(function (k) { return { key: k[0], value: x[k[0]] || null, updated_at: new Date().toISOString() }; })).then(unwrap)
            .then(function () { return logAct(null, "Site details updated"); }).then(function () { toast("Saved. The site shows it on the next page load."); });
        } });
    });
  }

  /* ----- relationships: client health, follow ups, and the autopilot that keeps in touch while you are away ----- */
  var LABELS = [["lead", "Lead"], ["active", "Active client"], ["vip", "VIP"], ["dormant", "Quiet"]];
  function paneRelations() {
    S.proj = null;
    Promise.all([
      (S.clients ? Promise.resolve(S.clients) : loadClients()),
      sb.from("hk_autopilot").select("*").eq("id", 1).maybeSingle(),
      sb.from("hk_auto_rules").select("*").order("key"),
      sb.from("hk_client_crm").select("*"),
      sb.from("hk_client_messages").select("client_id,created_at,auto,title,rule_key").order("created_at", { ascending: false }).limit(500)
    ]).then(function (a) {
      var ap = (a[1] && a[1].data) || { enabled: true, away_on: false, away_message: "", away_until: null }, rules = (a[2].data || []), crm = {}, last = {}, autos = [];
      (a[3].data || []).forEach(function (r) { crm[r.client_id] = r; });
      (a[4].data || []).forEach(function (m) { if (m.client_id && !last[m.client_id]) last[m.client_id] = m; if (m.auto && autos.length < 15) autos.push(m); });
      var day = 86400000, now = Date.now(), nameOf = {}; S.clients.forEach(function (c) { nameOf[c.id] = c.full_name || c.email; });
      var health = function (c) {
        var cr = crm[c.id] || {}, lm = last[c.id], ref = lm ? new Date(lm.created_at).getTime() : new Date(c.created_at).getTime(), quiet = Math.floor((now - ref) / day);
        if (cr.next_followup && new Date(cr.next_followup + "T23:59:59").getTime() < now) return ["Follow up overdue", "bad", quiet];
        if (quiet >= 14) return ["No contact for " + quiet + " days", "warn", quiet];
        return ["Warm", "ok", quiet];
      };
      var list = S.clients.slice().sort(function (x, y) { return health(y)[2] - health(x)[2]; });
      var away = ap.away_on && (!ap.away_until || ap.away_until >= new Date().toISOString().slice(0, 10));
      $("#pane").innerHTML =
        '<div class="card" style="padding:1rem;margin-bottom:1rem"><b>Autopilot</b><p class="hint" style="margin:.3rem 0 .8rem">Keeps clients informed and reassured while you are busy or away. Messages appear in each client\'s portal inbox and are marked automatic. It checks every 30 minutes.</p>' +
        '<div class="bar"><button class="btn btn-sm ' + (ap.enabled ? "" : "btn-ghost") + '" id="apOn">' + (ap.enabled ? "Autopilot is ON" : "Autopilot is OFF") + '</button><button class="btn btn-sm ' + (away ? "" : "btn-ghost") + '" id="apAway">' + (away ? "Away mode is ON" : "Away mode is off") + '</button><button class="btn btn-ghost btn-sm" id="apRun">Run now</button></div></div>' +
        '<h3 style="margin:1rem 0 .5rem">Clients that need you</h3><div id="rrows">' + (list.length ? list.map(function (c) {
          var h = health(c), cr = crm[c.id] || {};
          return '<div class="row"><div class="grow"><b>' + esc(c.full_name || c.email) + '</b><small>' + esc(c.whatsapp || c.email) + ' · ' + c.projects + ' project(s) · ' + (LABELS.filter(function (l) { return l[0] === (cr.label || "active"); })[0] || LABELS[1])[1] + '</small><small>' + (cr.next_followup ? "Follow up " + esc(cr.next_followup) + " · " : "") + (cr.owner_notes ? esc(cr.owner_notes.slice(0, 80)) : "No private note") + '</small></div><span class="tag ' + (h[1] === "ok" ? "" : "off") + '">' + esc(h[0]) + '</span><button class="btn btn-ghost btn-sm" data-n="' + c.id + '">Notes</button><button class="btn btn-ghost btn-sm" data-m="' + c.id + '">Message</button></div>';
        }).join("") : '<p class="empty">No clients yet. They appear here after they sign up.</p>') + '</div>' +
        '<h3 style="margin:1.4rem 0 .5rem">Automatic messages</h3><div id="arows">' + rules.map(function (r) {
          return '<div class="row' + (r.enabled ? "" : " off") + '"><div class="grow"><b>' + esc(r.name) + '</b><small>' + esc(r.description) + (r.delay_hours ? " After " + r.delay_hours + " hours." : "") + '</small></div><span class="tag ' + (r.enabled ? "" : "off") + '">' + (r.enabled ? "On" : "Off") + '</span><button class="btn btn-ghost btn-sm" data-r="' + esc(r.key) + '">Edit</button></div>';
        }).join("") + '</div>' +
        '<h3 style="margin:1.4rem 0 .5rem">Recently sent automatically</h3><div>' + (autos.length ? autos.map(function (m) { return '<div class="row"><div class="grow"><b>' + esc(m.title) + '</b><small>To ' + esc(nameOf[m.client_id] || "a client") + ' · ' + dstr(m.created_at) + '</small></div></div>'; }).join("") : '<p class="empty">Nothing sent yet. Messages appear here once clients start requests and projects.</p>') + '</div>';
      var save = function (patch, note) { return sb.from("hk_autopilot").update(Object.assign({ updated_at: new Date().toISOString() }, patch)).eq("id", 1).then(unwrap).then(function () { return logAct(null, note); }).then(paneRelations); };
      $("#apOn").onclick = function () { save({ enabled: !ap.enabled }, ap.enabled ? "Autopilot off" : "Autopilot on").catch(fail); };
      $("#apAway").onclick = function () {
        openForm({ title: "Away mode", saveLabel: "Save", fields: [
          { name: "on", label: "Away mode", type: "select", options: [["yes", "On, tell new clients I am away"], ["no", "Off"]], value: ap.away_on ? "yes" : "no" },
          { name: "until", label: "Back on (optional)", type: "date", value: ap.away_until || "" },
          { name: "msg", label: "What clients are told", type: "textarea", full: true, value: ap.away_message || "", required: true }
        ], onSave: function (v) { return save({ away_on: v.on === "yes", away_until: v.until || null, away_message: v.msg }, v.on === "yes" ? "Away mode on" : "Away mode off"); } });
      };
      $("#apRun").onclick = function () { sb.rpc("hk_run_autopilot_now").then(unwrap).then(function (r) { toast(r.data ? r.data + " message(s) sent" : "Nothing due right now"); paneRelations(); }).catch(fail); };
      $("#rrows").onclick = function (e) {
        var m = e.target.closest("[data-m]"), n = e.target.closest("[data-n]");
        if (m) { var c = S.clients.filter(function (x) { return x.id === m.dataset.m; })[0]; msgForm(c, paneRelations); }
        if (n) {
          var id = n.dataset.n, cr = crm[id] || {};
          openForm({ title: "Private notes: " + esc(nameOf[id] || ""), saveLabel: "Save", fields: [
            { name: "label", label: "Relationship", type: "select", options: LABELS, value: cr.label || "active" },
            { name: "next", label: "Next follow up", type: "date", value: cr.next_followup || "" },
            { name: "notes", label: "Private notes (clients never see these)", type: "textarea", full: true, value: cr.owner_notes || "" }
          ], onSave: function (v) { return sb.from("hk_client_crm").upsert({ client_id: id, label: v.label, next_followup: v.next || null, owner_notes: v.notes || null, updated_at: new Date().toISOString() }).then(unwrap).then(function () { return logAct(null, "Client notes updated", nameOf[id]); }).then(paneRelations); } });
        }
      };
      $("#arows").onclick = function (e) {
        var b = e.target.closest("[data-r]"); if (!b) return; var r = rules.filter(function (x) { return x.key === b.dataset.r; })[0];
        openForm({ title: r.name, saveLabel: "Save", fields: [
          { name: "en", label: "Status", type: "select", options: [["yes", "On"], ["no", "Off"]], value: r.enabled ? "yes" : "no" },
          { name: "delay", label: "Wait (hours)", type: "number", value: r.delay_hours, hint: "How long to wait before sending. Use 0 for immediately." },
          { name: "title", label: "Message title", type: "text", full: true, value: r.title, required: true },
          { name: "body", label: "Message", type: "textarea", full: true, value: r.body, required: true, hint: "You can use {name}, {ref}, {stage}, {done}, {total}, {due} where they fit." }
        ], onSave: function (v) { return sb.from("hk_auto_rules").update({ enabled: v.en === "yes", delay_hours: Math.max(0, Math.min(2160, parseInt(v.delay, 10) || 0)), title: v.title, body: v.body, updated_at: new Date().toISOString() }).eq("key", r.key).then(unwrap).then(function () { return logAct(null, "Automatic message edited", r.name); }).then(paneRelations); } });
      };
    }).catch(fail);
  }

  /* ----- important days: banners on the home page and greetings to clients ----- */
  var MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  function paneDays() {
    S.proj = null;
    if (S.dMonth == null) S.dMonth = new Date().getMonth() + 1;
    sb.from("hk_special_days").select("*").order("month").order("day").limit(500).then(function (r) {
      unwrap(r); var all = r.data || [];
      var list = all.filter(function (d) { return S.dMonth === 0 || d.month === S.dMonth; });
      var today = new Date(), td = all.filter(function (d) { return d.month === today.getMonth() + 1 && d.day === today.getDate() && d.active; });
      $("#pane").innerHTML = '<p class="hint" style="margin-bottom:.8rem">Every active day shows a banner on the home page on its date. Days with a greeting also send a message to every client at about 7am Nigerian time. ' + (td.length ? "<b>Today: " + esc(td.map(function (d) { return d.name; }).join(", ")) + ".</b>" : "No special day today.") + '</p>' +
        '<div class="bar"><select id="dmo"><option value="0">Whole year</option>' + MONTHS.map(function (m, i) { return '<option value="' + (i + 1) + '"' + (S.dMonth === i + 1 ? " selected" : "") + ">" + m + "</option>"; }).join("") + '</select><button class="btn btn-gold btn-sm" id="dadd">Add a day</button></div><div id="drows">' +
        (list.length ? list.map(function (d) {
          return '<div class="row' + (d.active ? "" : " off") + '"><div class="grow"><b>' + d.day + " " + MONTHS[d.month - 1].slice(0, 3) + (d.year ? " " + d.year : "") + " · " + esc(d.name) + '</b><small>' + (d.greeting ? "Greeting to clients: " + esc(d.greeting) : "Banner only") + '</small></div>' +
            '<button class="btn btn-ghost btn-sm" data-a="' + d.id + '">' + (d.active ? "Active" : "Off") + '</button><button class="btn btn-ghost btn-sm" data-g="' + d.id + '">Greeting</button><button class="btn btn-ghost btn-sm" data-x="' + d.id + '">Remove</button></div>';
        }).join("") : '<p class="empty">No days in this month.</p>') + "</div>";
      var by = function (id) { return all.filter(function (x) { return x.id === id; })[0]; };
      $("#dmo").onchange = function () { S.dMonth = Number(this.value); paneDays(); };
      $("#dadd").onclick = function () {
        openForm({ title: "Add a day", saveLabel: "Add", fields: [
          { name: "name", label: "Name of the day, for example Eid al-Fitr", required: true, full: true },
          { name: "month", label: "Month", type: "select", options: MONTHS.map(function (m, i) { return [String(i + 1), m]; }), value: String(new Date().getMonth() + 1) },
          { name: "day", label: "Day of the month", type: "number", required: true },
          { name: "year", label: "Year (only for days that move, like Easter or Eid)", type: "number", hint: "Leave empty for a day that repeats every year." },
          { name: "greet", label: "Greeting to send clients (optional)", full: true, hint: "For example: Eid Mubarak. Leave empty for a banner only." }
        ], onSave: function (v) {
          var d = parseInt(v.day, 10); if (!(d >= 1 && d <= 31)) throw new Error("Enter a day between 1 and 31");
          return sb.from("hk_special_days").insert({ name: v.name, month: Number(v.month), day: d, year: v.year ? parseInt(v.year, 10) : null, greeting: v.greet || null }).then(unwrap).then(function () { return logAct(null, "Important day added", v.name); }).then(paneDays);
        } });
      };
      $("#drows").onclick = function (e) {
        var a = e.target.closest("[data-a]"), g = e.target.closest("[data-g]"), x = e.target.closest("[data-x]");
        if (a) { var d = by(a.dataset.a); sb.from("hk_special_days").update({ active: !d.active }).eq("id", d.id).then(unwrap).then(paneDays).catch(fail); }
        if (g) { var d2 = by(g.dataset.g); openForm({ title: d2.name, saveLabel: "Save", fields: [{ name: "greet", label: "Greeting sent to clients on this day", full: true, value: d2.greeting || "", hint: "Leave empty to show the banner only." }],
          onSave: function (v) { return sb.from("hk_special_days").update({ greeting: v.greet || null }).eq("id", d2.id).then(unwrap).then(function () { return logAct(null, "Day greeting changed", d2.name); }).then(paneDays); } }); }
        if (x) { var d3 = by(x.dataset.x); if (confirm("Remove " + d3.name + "?")) sb.from("hk_special_days").delete().eq("id", d3.id).then(unwrap).then(function () { return logAct(null, "Important day removed", d3.name); }).then(paneDays).catch(fail); }
      };
    }).catch(fail);
  }

  /* ----- land sellers shown on the public Land page ----- */
  var LSTATES = ["Akwa Ibom", "Rivers", "Cross River", "Delta", "Edo"];
  function landDue(all) {
    var last = all.map(function (x) { return x.reviewed_on; }).sort().pop(), days = last ? Math.floor((Date.now() - new Date(last + "T12:00:00").getTime()) / 864e5) : 999;
    return days >= 30 ? '<p class="hint" style="border:1px solid #f5c542;border-radius:10px;padding:.7rem .9rem;margin-bottom:.8rem"><b>Monthly review due.</b> The land list was last reviewed ' + days + ' days ago. Check each seller still advertises, update notes, then press Mark list reviewed today.</p>' : '';
  }
  function paneLand() {
    S.proj = null;
    sb.from("hk_land_sellers").select("*").order("state").order("sort").limit(300).then(function (r) {
      unwrap(r); var all = r.data || [];
      var by = function (id) { return all.filter(function (x) { return x.id === id; })[0]; };
      $("#pane").innerHTML = '' + landDue(all) + '<p class="hint" style="margin-bottom:.8rem">Visitors see only the area, state and nearby campus of each seller. Company names, phones, websites and notes stay here in Admin. Mark a seller as checked only after you have confirmed its registration and spoken to it. Unchecked sellers show a "Not yet checked" tag.</p><div class="bar"><button class="btn btn-gold btn-sm" id="ladd">Add a seller</button><button class="btn btn-ghost btn-sm" id="lrev">Mark list reviewed today</button></div><div id="lrows">' +
        (all.length ? all.map(function (d) {
          return '<div class="row' + (d.active ? "" : " off") + '"><div class="grow"><b>' + esc(d.name) + " · " + esc(d.state) + '</b><small>' + esc([d.town, d.institution].filter(Boolean).join(" · ")) + '</small></div>' +
            '<button class="btn btn-ghost btn-sm" data-v="' + d.id + '">' + (d.verified ? "Checked" : "Not checked") + '</button><button class="btn btn-ghost btn-sm" data-a="' + d.id + '">' + (d.active ? "Shown" : "Hidden") + '</button><button class="btn btn-ghost btn-sm" data-e="' + d.id + '">Edit</button><button class="btn btn-ghost btn-sm" data-x="' + d.id + '">Remove</button></div>';
        }).join("") : '<p class="empty">No sellers yet.</p>') + "</div>";
      function fields(d) {
        d = d || {};
        return [
          { name: "name", label: "Company name", required: true, full: true, value: d.name || "" },
          { name: "state", label: "State", type: "select", options: LSTATES.map(function (m) { return [m, m]; }), value: d.state || LSTATES[0] },
          { name: "town", label: "Town or area", value: d.town || "" },
          { name: "institution", label: "Nearby university or polytechnic", full: true, value: d.institution || "" },
          { name: "kind", label: "Type of company", value: d.kind || "" },
          { name: "website", label: "Website (https://...)", value: d.website || "" },
          { name: "phone", label: "Business phone", value: d.phone || "" },
          { name: "source", label: "Where you found it (link)", full: true, value: d.source_url || "" },
          { name: "note", label: "Note for visitors", full: true, value: d.note || "" }
        ];
      }
      function rec(v) { return { name: v.name, state: v.state, town: v.town || null, institution: v.institution || null, kind: v.kind || null, website: v.website || null, phone: v.phone || null, source_url: v.source || null, note: v.note || null }; }
      $("#lrev").onclick = function () { sb.from("hk_land_sellers").update({ reviewed_on: new Date().toISOString().slice(0, 10) }).eq("active", true).then(unwrap).then(function () { return logAct(null, "Land list reviewed", "monthly review"); }).then(paneLand).catch(fail); };
      $("#ladd").onclick = function () { openForm({ title: "Add a seller", saveLabel: "Add", fields: fields(), onSave: function (v) { return sb.from("hk_land_sellers").insert(rec(v)).then(unwrap).then(function () { return logAct(null, "Land seller added", v.name); }).then(paneLand); } }); };
      $("#lrows").onclick = function (e) {
        var v = e.target.closest("[data-v]"), a = e.target.closest("[data-a]"), ed = e.target.closest("[data-e]"), x = e.target.closest("[data-x]");
        if (v) { var d = by(v.dataset.v); sb.from("hk_land_sellers").update({ verified: !d.verified }).eq("id", d.id).then(unwrap).then(function () { return logAct(null, d.verified ? "Land seller unmarked" : "Land seller checked", d.name); }).then(paneLand).catch(fail); }
        if (a) { var d2 = by(a.dataset.a); sb.from("hk_land_sellers").update({ active: !d2.active }).eq("id", d2.id).then(unwrap).then(paneLand).catch(fail); }
        if (ed) { var d3 = by(ed.dataset.e); openForm({ title: d3.name, saveLabel: "Save", fields: fields(d3), onSave: function (f) { return sb.from("hk_land_sellers").update(rec(f)).eq("id", d3.id).then(unwrap).then(paneLand); } }); }
        if (x) { var d4 = by(x.dataset.x); if (confirm("Remove " + d4.name + "?")) sb.from("hk_land_sellers").delete().eq("id", d4.id).then(unwrap).then(function () { return logAct(null, "Land seller removed", d4.name); }).then(paneLand).catch(fail); }
      };
    }).catch(fail);
  }

  function paneManual() {
    S.proj = null;
    var owner = S.role === "owner";
    var tiles = [
      ["req", "Add a request", "Someone messaged you on WhatsApp or called? Enter them here so they join the list."],
      ["pj", "Create a project", "Start a build for a client, then add stages, craftsmen and payments."],
      ["open", "Open a project", "Record a payment, post a site update, add a snag or approve work."],
      ["man", "Add a craftsman", "Add one craftsman with their phone and trade."],
      ["msg", "Message a client", "Send a notice to one client or to everyone."],
      ["tst", "Add a client testimonial", "Publish a real client comment on the Trust page. Only add words the client agreed to share."],
      ["reset", "Send a password reset", "Email a client or staff member a link to set a new password."]
    ].concat(owner ? [["site", "Site and contact details", "WhatsApp number, phone, email, address and social links shown on the website."]] : []);
    $("#pane").innerHTML = '<p class="hint" style="margin-bottom:1rem">Quick actions for things you do by hand. Everything you change is written to the Activity log.</p><div class="tiles">' +
      tiles.map(function (t) { return '<button class="tile" data-k="' + t[0] + '"><b>' + t[1] + "</b><span>" + t[2] + "</span></button>"; }).join("") + "</div>";
    $("#pane").onclick = function (e) {
      var b = e.target.closest("[data-k]"); if (!b) return; var k = b.dataset.k;
      if (k === "req") (S.btypes ? Promise.resolve() : loadBtypes()).catch(function () {}).then(requestForm);
      else if (k === "pj") projectForm();
      else if (k === "man") manForm();
      else if (k === "msg") (S.clients ? Promise.resolve() : loadClients()).then(function () { msgForm(null); }).catch(fail);
      else if (k === "tst") openForm({ title: "Add a client testimonial", saveLabel: "Publish", fields: [
        { name: "name", label: "Client name (as they agreed)", required: true }, { name: "loc", label: "Where they live, for example Houston, USA" },
        { name: "quote", label: "What they said", type: "textarea", full: true, required: true, hint: "Use their own words and only with their permission." },
        { name: "ok", label: "Show on the site now", type: "select", options: [["yes", "Yes, publish"], ["no", "Save as hidden"]] }],
        onSave: function (v) { return sb.from("hk_testimonials").insert({ name: v.name, location: v.loc || null, quote: v.quote, approved: v.ok === "yes" }).then(unwrap).then(function () { return logAct(null, "Testimonial added", v.name); }).then(function () { toast("Saved"); }); } });
      else if (k === "site") siteForm();
      else if (k === "open") sb.from("hk_projects").select("id,title,ref").order("created_at", { ascending: false }).limit(200).then(function (r) {
        unwrap(r);
        openForm({ title: "Open a project", saveLabel: "Open", fields: [{ name: "pid", label: "Project", type: "select", full: true, options: r.data.map(function (p) { return [p.id, p.title + " (" + p.ref + ")"]; }) }],
          onSave: function (v) { if (!v.pid) throw new Error("Create a project first"); S.proj = v.pid; S.tab = "projects"; drawTabs(); projectDetail(); } });
      }).catch(fail);
      else if (k === "reset") openForm({ title: "Send a password reset", saveLabel: "Send link", fields: [{ name: "email", label: "Their email", type: "email", required: true, full: true, hint: "They get an email with a link that opens the client page and lets them choose a new password." }],
        onSave: function (v) {
          return sb.auth.resetPasswordForEmail(v.email, { redirectTo: location.origin + location.pathname.replace(/admin\.html$/, "client.html") }).then(unwrap).then(function () { return logAct(null, "Password reset sent", v.email); }).then(function () { toast("Reset link sent"); });
        } });
    };
  }

  function paneData() {
    S.proj = null;
    var sets = [["requests", "hk_requests", "Requests"], ["projects", "hk_projects", "Projects"], ["payments", "hk_payments", "Payments"], ["expenses", "hk_expenses", "Expenses"], ["assignments", "hk_assignments", "Engaged craftsmen"],
      ["craftsmen", "hk_craftsmen", "Craftsmen (public details only)"], ["snags", "hk_snags", "Snags"], ["inspections", "hk_inspections", "Inspections"], ["activity", "hk_activity", "Activity log"], ["site-reports", "hk_site_reports", "Site reports"]];
    $("#pane").innerHTML = '<p class="hint" style="margin-bottom:1rem">Download a copy of your data for safekeeping or your accountant. Files open in Excel. Keep them private, they contain client details.</p><div class="tiles">' +
      sets.map(function (s) { return '<button class="tile" data-t="' + s[1] + '" data-n="' + s[0] + '"><b>' + s[2] + "</b><span>Download as CSV</span></button>"; }).join("") +
      '<button class="tile" data-all="1"><b>Everything</b><span>One backup file with all the tables above (JSON)</span></button></div>';
    var grab = function (t) { return sb.from(t).select("*").limit(10000).then(unwrap).then(function (r) { return r.data; }); };
    $("#pane").onclick = function (e) {
      var b = e.target.closest(".tile"); if (!b) return;
      if (b.dataset.all) {
        Promise.all(sets.map(function (s) { return grab(s[1]); })).then(function (all) {
          var out = { exported_at: new Date().toISOString() }; sets.forEach(function (s, i) { out[s[0]] = all[i]; });
          var a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 1)], { type: "application/json" })); a.download = "sli-homekey-backup-" + new Date().toISOString().slice(0, 10) + ".json"; document.body.appendChild(a); a.click(); a.remove();
          logAct(null, "Full data export"); toast("Backup downloaded");
        }).catch(fail);
      } else grab(b.dataset.t).then(function (rows) {
        if (!rows.length) return toast("Nothing to export yet");
        var cols = Object.keys(rows[0]);
        exportCsv("sli-homekey-" + b.dataset.n + "-" + new Date().toISOString().slice(0, 10) + ".csv", [cols].concat(rows.map(function (r) { return cols.map(function (c) { var x = r[c]; return x && typeof x === "object" ? JSON.stringify(x) : x; }); })));
        logAct(null, "Data export", b.dataset.n);
      }).catch(fail);
    };
  }

  /* ----- security: authenticator app, enforce in database, other devices, activity ----- */
  function paneSecurity() {
    S.proj = null;
    $("#pane").innerHTML = '<p class="empty">Loading…</p>';
    Promise.all([sb.auth.mfa.listFactors(), sb.auth.mfa.getAuthenticatorAssuranceLevel(), sb.from("hk_admins").select("require_mfa").eq("user_id", S.user.id).maybeSingle(),
      sb.from("hk_activity").select("actor,action,detail,created_at").order("created_at", { ascending: false }).limit(15),
      sb.from("hk_honeypot_hits").select("ip,reason,created_at").order("created_at", { ascending: false }).limit(20)]).then(function (r) {
      var fs = ((r[0].data && r[0].data.totp) || []).filter(function (f) { return f.status === "verified"; });
      var aal = r[1].data && r[1].data.currentLevel, enforced = !!(r[2].data && r[2].data.require_mfa);
      $("#pane").innerHTML =
        '<div class="req"><h4><span>Two step sign in</span><span class="tag ' + (fs.length ? "on" : "off") + '">' + (fs.length ? "On" : "Off") + "</span></h4>" +
        '<p class="hint" style="margin-bottom:1rem">Use an authenticator app (Google Authenticator, Microsoft Authenticator or Authy). After your password you type a 6 digit code, so a stolen password alone cannot open this admin.</p>' +
        (fs.length ? '<div class="acts"><button class="btn btn-ghost btn-sm" id="mfaRm">Remove authenticator</button></div>' : '<button class="btn btn-gold btn-sm" id="mfaOn">Set up authenticator</button>') + '<div id="mfaBox"></div></div>' +
        '<div class="req"><h4><span>Enforce in the database</span><span class="tag ' + (enforced ? "on" : "mid") + '">' + (enforced ? "Enforced" : "Not enforced") + "</span></h4>" +
        '<p class="hint" style="margin-bottom:1rem">When enforced, the database refuses admin actions unless you signed in with your authenticator code, even if someone has a copy of the site code.' + (fs.length ? "" : " Set up the authenticator first.") + '</p>' +
        '<button class="btn ' + (enforced ? "btn-ghost" : "btn-gold") + ' btn-sm" id="enf"' + (!fs.length || (!enforced && aal !== "aal2") ? " disabled" : "") + ">" + (enforced ? "Turn off enforcement" : "Turn on enforcement") + "</button>" + (fs.length && !enforced && aal !== "aal2" ? '<p class="hint">Sign out and sign in again with your code, then come back here.</p>' : "") + "</div>" +
        '<div class="req"><h4><span>Devices</span></h4><p class="hint" style="margin-bottom:1rem">Signed in on a phone or computer you no longer use? Sign everything else out. This device stays signed in. This admin also signs you out after 20 minutes of no activity.</p><button class="btn btn-ghost btn-sm" id="others">Sign out other devices</button></div>' +
        '<div class="req"><h4><span>Bots caught by the honeypot</span><span class="tag on">Active</span></h4><div class="rows">' + ((r[4].data || []).map(function (a) { return '<div class="row"><div class="grow"><b>' + esc(a.reason) + "</b><small>" + esc(a.ip || "unknown address") + " · " + new Date(a.created_at).toLocaleString() + "</small></div></div>"; }).join("") || '<p class="empty">No bots caught yet.</p>') + "</div></div>" +
        '<div class="req"><h4><span>Recent activity</span></h4><div class="rows">' + (r[3].data || []).map(function (a) { return '<div class="row"><div class="grow"><b>' + esc(a.action) + "</b><small>" + esc(a.actor) + (a.detail ? " · " + esc(a.detail) : "") + " · " + new Date(a.created_at).toLocaleString() + "</small></div></div>"; }).join("") + "</div></div>";
      if ($("#others")) $("#others").onclick = function () { sb.auth.signOut({ scope: "others" }).then(unwrap).then(function () { return logAct(null, "Signed out other devices"); }).then(function () { toast("Other devices signed out"); }).catch(fail); };
      if ($("#mfaOn")) $("#mfaOn").onclick = function () {
        sb.auth.mfa.enroll({ factorType: "totp", friendlyName: "Admin " + new Date().toISOString().slice(0, 10) }).then(unwrap).then(function (e) {
          var d = e.data;
          $("#mfaBox").innerHTML = '<p class="hint" style="margin:1rem 0 .6rem">1. Scan this code with your authenticator app. 2. Type the 6 digit number it shows.</p><img alt="Authenticator QR code" src="' + esc(d.totp.qr_code) + '" style="width:180px;height:180px;background:#fff;padding:8px"><p class="hint">Cannot scan? Type this key: <b>' + esc(d.totp.secret) + '</b></p>' +
            '<div class="field" style="max-width:220px"><label for="mfaCode">6 digit code</label><input id="mfaCode" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}"></div><button class="btn btn-gold btn-sm" id="mfaVerify">Confirm</button>';
          $("#mfaVerify").onclick = function () {
            sb.auth.mfa.challengeAndVerify({ factorId: d.id, code: $("#mfaCode").value.trim() }).then(unwrap).then(function () { return logAct(null, "Two step sign in enabled"); }).then(function () { toast("Two step sign in is on"); paneSecurity(); }).catch(fail);
          };
        }).catch(fail);
      };
      if ($("#mfaRm")) $("#mfaRm").onclick = function () {
        if (enforced) return toast("Turn off enforcement first", true);
        if (!confirm("Remove your authenticator? Your admin will be protected by the password only.")) return;
        sb.auth.mfa.unenroll({ factorId: fs[0].id }).then(unwrap).then(function () { return logAct(null, "Two step sign in removed"); }).then(function () { toast("Removed"); paneSecurity(); }).catch(fail);
      };
      if ($("#enf")) $("#enf").onclick = function () {
        sb.rpc("hk_set_mfa_required", { p_on: !enforced }).then(unwrap).then(function () { return logAct(null, enforced ? "Database enforcement off" : "Database enforcement on"); }).then(function () { toast(enforced ? "Enforcement off" : "Enforcement on"); paneSecurity(); }).catch(fail);
      };
    }).catch(fail);
  }

  /* the code screen shown after the password when two step sign in is on */
  function viewMfa() {
    sb.auth.mfa.listFactors().then(function (r) {
      var f = r.data && r.data.totp && r.data.totp.filter(function (x) { return x.status === "verified"; })[0];
      if (!f) return viewApp();
      $("#app").innerHTML = '<div class="login"><img src="assets/brand.png" alt=""><h2>Enter your code</h2><p style="color:var(--muted);font-size:.9rem;margin-bottom:1rem">Open your authenticator app and type the 6 digit code for SLI HomeKey.</p>' +
        '<form id="mf"><div class="field"><label for="mc">6 digit code</label><input id="mc" inputmode="numeric" autocomplete="one-time-code" maxlength="6" pattern="[0-9]{6}" required autofocus></div><button class="btn btn-gold" id="mb" type="submit">Verify</button>' +
        '<button class="btn btn-ghost btn-sm" id="mo" type="button">Use a different account</button></form><div id="mm" class="msg err" hidden></div></div>';
      $("#mo").onclick = function () { sb.auth.signOut().then(function () { viewLogin(); }); };
      $("#mf").addEventListener("submit", function (e) {
        e.preventDefault(); $("#mb").disabled = true;
        sb.auth.mfa.challengeAndVerify({ factorId: f.id, code: $("#mc").value.trim() }).then(function (x) {
          $("#mb").disabled = false;
          if (x.error) { var m = $("#mm"); m.hidden = false; m.textContent = "That code is not right or has expired. Try the new code."; return; }
          boot();
        });
      });
    });
  }

  /* sign out after 20 minutes without activity */
  var IDLE_MS = 20 * 60 * 1000, idleT = null, idleW = null, idleOn = false;
  function idleReset() {
    clearTimeout(idleT); clearTimeout(idleW);
    idleW = setTimeout(function () { toast("You will be signed out in 2 minutes unless you keep working", true); }, IDLE_MS - 120000);
    idleT = setTimeout(function () { sb.auth.signOut().then(function () { idleOn = false; viewLogin("You were signed out after 20 minutes without activity."); }); }, IDLE_MS);
  }
  function idleStart() {
    if (idleOn) return; idleOn = true;
    ["pointerdown", "keydown", "scroll", "touchstart"].forEach(function (ev) { addEventListener(ev, idleReset, { passive: true }); });
    idleReset();
  }

  sb.auth.onAuthStateChange(function (ev) { if (ev === "PASSWORD_RECOVERY") viewNewPassword(); });
  if (/type=recovery/.test(location.hash)) { /* the auth listener will show the new password form */ } else boot();
})();
