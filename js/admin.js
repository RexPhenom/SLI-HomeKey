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
  var S = { user: null, tab: "crafts", crafts: [], counts: {}, mPage: 0, mCraft: "", mTerm: "", rPage: 0 };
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
      e.preventDefault(); $("#lb").disabled = true;
      sb.auth.signInWithPassword({ email: $("#le").value.trim(), password: $("#lp").value }).then(function (r) {
        $("#lb").disabled = false;
        if (r.error) {
          var m = /invalid login/i.test(r.error.message) ? "Wrong email or password. Check them, or tap Forgot password to reset." : r.error.message;
          return say(m);
        }
        boot();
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
        viewApp();
      });
    });
  }

  /* ---------- shell ---------- */
  function viewApp() {
    $("#app").innerHTML = '<div class="ad-wrap"><div class="ad-top"><div class="brand"><img src="assets/brand.png" alt=""><span>SLI <span class="gold">HomeKey</span> Admin</span></div>' +
      '<div style="display:flex;gap:.5rem"><a class="btn btn-ghost btn-sm" href="index.html" target="_blank" rel="noopener">View site</a><button class="btn btn-ghost btn-sm" id="pw">Change password</button><button class="btn btn-ghost btn-sm" id="out">Sign out</button></div></div>' +
      '<div class="kpis" id="kpis"></div>' +
      '<div class="ad-tabs" id="tabs"></div><div id="pane"></div></div>';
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
      var b = e.target.closest("button"); if (!b) return; S.tab = b.dataset.t; drawTabs(); route();
    });
    drawTabs(); loadCrafts().then(route);
  }
  var TABS = [["crafts", "Crafts"], ["men", "Craftsmen"], ["btypes", "Building types"], ["pkgs", "Packages"], ["banners", "Banners"], ["reqs", "Requests"]];
  function drawTabs() {
    $("#tabs").innerHTML = TABS.map(function (t) { return '<button data-t="' + t[0] + '" class="' + (S.tab === t[0] ? "on" : "") + '">' + t[1] + "</button>"; }).join("");
  }
  function route() { ({ crafts: paneCrafts, men: paneMen, btypes: paneBtypes, pkgs: panePkgs, banners: paneBanners, reqs: paneReqs })[S.tab](); }

  function loadCrafts() {
    return Promise.all([
      sb.from("hk_crafts").select("*").order("sort_order").order("name"),
      sb.rpc("hk_craft_counts"),
      sb.from("hk_requests").select("id", { count: "exact", head: true }).eq("status", "new"),
      sb.from("hk_craftsmen").select("id", { count: "exact", head: true })
    ]).then(function (r) {
      unwrap(r[0]);
      S.crafts = r[0].data; S.counts = {};
      (r[1].data || []).forEach(function (c) { S.counts[c.craft_id] = Number(c.total); });
      $("#kpis").innerHTML = [[S.crafts.length, "Crafts"], [r[3].count || 0, "Craftsmen"], [r[2].count || 0, "New requests"]]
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
        { name: "message", label: "Message *", required: true, full: true, value: b.message },
        { name: "cta_label", label: "Button text", value: b.cta_label, hint: "e.g. Start my build" },
        { name: "link_url", label: "Button link", value: b.link_url, hint: "#request or https://…" },
        { name: "position", label: "Where", type: "select", options: [["floating", "Floating pill (rotates)"], ["top", "Top bar"], ["bottom", "Bottom bar"]], value: b.position },
        { name: "sort_order", label: "Order", type: "number", value: b.sort_order },
        { name: "starts_at", label: "Show from (optional)", type: "datetime-local", value: toLocal(b.starts_at) },
        { name: "ends_at", label: "Show until (optional)", type: "datetime-local", value: toLocal(b.ends_at) },
        { name: "is_active", label: "Active", type: "checkbox", value: b.is_active }
      ],
      onSave: function (v) {
        if (v.message.length < 3) throw new Error("Write a message");
        var link = v.link_url ? safeUrl(v.link_url) : "";
        if (v.link_url && !link) throw new Error("Link must start with #, / or https://");
        var row = { message: v.message, cta_label: v.cta_label || null, link_url: link || null, position: v.position, sort_order: parseInt(v.sort_order, 10) || 0, is_active: v.is_active,
          starts_at: v.starts_at ? new Date(v.starts_at).toISOString() : null, ends_at: v.ends_at ? new Date(v.ends_at).toISOString() : null };
        var p = isNew ? sb.from("hk_banners").insert(row) : sb.from("hk_banners").update(row).eq("id", b.id);
        return p.then(unwrap).then(function () { toast("Saved"); paneBanners(); });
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
        var row = { name: name, floors: $("#b_floors").value.trim() || null, description: $("#b_desc").value.trim() || null, sort_order: Number($("#b_sort").value) || 0, is_active: $("#b_act").checked };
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

  sb.auth.onAuthStateChange(function (ev) { if (ev === "PASSWORD_RECOVERY") viewNewPassword(); });
  if (/type=recovery/.test(location.hash)) { /* the auth listener will show the new password form */ } else boot();
})();
