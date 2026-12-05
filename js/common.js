/* Shared helpers: Supabase client, safe DOM builder, banners, reveal animations */
(function () {
  const sb = window.supabase.createClient(HK.SUPABASE_URL, HK.SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true }
  });
  window.sb = sb;

  // Safe DOM builder: never uses innerHTML, so database text can't inject markup.
  window.h = function (tag, attrs, ...kids) {
    const el = document.createElement(tag);
    if (attrs) for (const [k, v] of Object.entries(attrs)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "text") el.textContent = v;
      else if (k.startsWith("on") && typeof v === "function") el.addEventListener(k.slice(2), v);
      else if (k === "style" && typeof v === "object") Object.assign(el.style, v);
      else el.setAttribute(k, v === true ? "" : v);
    }
    for (const kid of kids.flat()) {
      if (kid === null || kid === undefined || kid === false) continue;
      el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
    }
    return el;
  };
  window.$ = (s, r = document) => r.querySelector(s);
  window.$$ = (s, r = document) => [...r.querySelectorAll(s)];
  window.clear = (el) => { while (el.firstChild) el.removeChild(el.firstChild); return el; };

  // Only allow safe link targets from the database.
  window.safeUrl = function (u) {
    if (!u) return "#";
    if (/^[a-z0-9-]+\.html(\?[^\s]*)?(#[^\s]*)?$/i.test(u)) return u;
    if (u.startsWith("#") || (u.startsWith("/") && !u.startsWith("//") && !u.startsWith("/\\"))) return u;
    try { const x = new URL(u); return ["http:", "https:", "mailto:", "tel:"].includes(x.protocol) ? x.href : "#"; }
    catch { return "#"; }
  };
  window.safeImg = function (u) {
    try { const x = new URL(u); return x.protocol === "https:" ? x.href : ""; } catch { return ""; }
  };
  // Picture for a craft or building type: uploaded https image first, else the bundled illustration
  // Wavy letters: wrap each letter of gold headline words so they ripple in sequence
  window.waveText = function (root) {
    return; /* section headings stay still; only the home headline moves */
    $$("h1 .gold, .sec-head h2 .gold, .page-hero h1", root || document).forEach(function (el) {
      if (el.dataset.wv || el.children.length) return;
      const t = el.textContent; el.dataset.wv = "1"; el.setAttribute("aria-label", t); el.textContent = "";
      let k = 0;
      Array.from(t).forEach(function (ch) {
        const s = document.createElement("span");
        s.className = "wv" + (ch === " " ? " sp" : ""); s.setAttribute("aria-hidden", "true");
        s.style.setProperty("--k", String(k++)); s.textContent = ch === " " ? "\u00a0" : ch; el.appendChild(s);
      });
    });
  };
  window.artFor = function (row, kind) {
    const u = safeImg(row && row.image_url);
    if (u) return u;
    const s = row && row.slug;
    return s && /^[a-z0-9-]+$/.test(s) ? "assets/" + (kind === "building" ? "buildings" : "crafts") + "/" + s + ".svg" : "";
  };
  window.initials = (n) => (n || "?").split(/\s+/).filter(Boolean).slice(0, 2).map(s => s[0].toUpperCase()).join("");
  window.slugify = (s) => (s || "").toLowerCase().trim().replace(/&/g, " and ").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
  window.stars = function (r) {
    const full = Math.round(Number(r) || 0);
    return "★".repeat(full) + "☆".repeat(5 - full);
  };

  window.toast = function (msg, type) {
    let box = $("#toasts");
    if (!box) { box = h("div", { id: "toasts", "aria-live": "polite" }); document.body.append(box); }
    const t = h("div", { class: "toast " + (type || ""), text: msg });
    box.append(t);
    setTimeout(() => t.classList.add("out"), 3600);
    setTimeout(() => t.remove(), 4200);
  };

  // Scroll reveal
  window.initReveal = function () {
    const els = $$(".reveal:not(.in)");
    if (!("IntersectionObserver" in window)) { els.forEach(e => e.classList.add("in")); return; }
    /* threshold 0 so very tall blocks (the request form) still appear, plus a scroll check as a safety net */
    const io = new IntersectionObserver((ents) => {
      ents.forEach(en => { if (en.isIntersecting) { en.target.classList.add("in"); io.unobserve(en.target); } });
    }, { threshold: 0, rootMargin: "0px 0px -8% 0px" });
    els.forEach(e => io.observe(e));
  };
  (function safetyNet() {
    let t = false;
    const sweep = () => { t = false; $$(".reveal:not(.in)").forEach(e => { const r = e.getBoundingClientRect(); if (r.top < innerHeight * 0.96 && r.bottom > 0) e.classList.add("in"); }); };
    addEventListener("scroll", () => { if (!t) { t = true; requestAnimationFrame(sweep); } }, { passive: true });
    addEventListener("load", () => { initReveal(); sweep(); setTimeout(sweep, 1500); });
    document.addEventListener("DOMContentLoaded", () => initReveal());
  })();

  // Count-up numbers
  window.countUp = function (el, to) {
    if (!to) { el.textContent = to; return; }
    const t0 = performance.now(), dur = 1200;
    (function tick(t) {
      const p = Math.min(1, (t - t0) / dur);
      el.textContent = Math.round(to * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(tick);
    })(t0);
  };

  // Banners: top bar, bottom bar and a floating card that rotates.
  window.loadBanners = async function () {
    const { data, error } = await sb.from("hk_banners").select("*").order("sort_order");
    if (error || !data) return;
    const dismissed = JSON.parse(sessionStorage.getItem("hk_dismissed") || "[]");
    const live = data.filter(b => !dismissed.includes(b.id));
    const dismiss = (b, node) => {
      dismissed.push(b.id); sessionStorage.setItem("hk_dismissed", JSON.stringify(dismissed));
      node.classList.add("out");
      if (node.classList.contains("banner-bottom")) document.body.classList.remove("has-bottom");
      setTimeout(() => node.remove(), 400);
    };
    const link = (b) => b.cta_label ? h("a", { class: "btn btn-gold btn-sm", href: safeUrl(b.link_url), text: b.cta_label }) : null;

    live.filter(b => b.position === "top").slice(0, 1).forEach(b => {
      const n = h("div", { class: "banner-top" }, h("span", { text: b.message }), link(b),
        h("button", { class: "x", "aria-label": "Close banner", text: "×", onclick: () => dismiss(b, n) }));
      document.body.prepend(n);
    });
    live.filter(b => b.position === "bottom").slice(0, 1).forEach(b => {
      const n = h("div", { class: "banner-bottom" }, h("span", { text: b.message }), link(b),
        h("button", { class: "x", "aria-label": "Close banner", text: "×", onclick: () => dismiss(b, n) }));
      setTimeout(() => { document.body.append(n); document.body.classList.add("has-bottom"); }, 2500);
    });
    const fl = document.getElementById("adStage") ? [] : live.filter(b => b.position === "floating");
    if (fl.length) {
      let i = 0;
      const card = h("aside", { class: "banner-float", role: "complementary" });
      const render = () => {
        const b = fl[i % fl.length];
        clear(card).append(
          h("button", { class: "x", "aria-label": "Close banner", text: "×", onclick: () => { dismiss(b, card); clearInterval(timer); } }),
          h("div", { class: "bf-badge", text: "🔑 SLI HomeKey" }),
          h("p", { text: b.message }), link(b));
        card.classList.remove("pop"); void card.offsetWidth; card.classList.add("pop");
      };
      render();
      setTimeout(() => document.body.append(card), 3500);
      var timer = fl.length > 1 ? setInterval(() => { i++; render(); }, 8000) : null;
    }
  };

  // Floating WhatsApp button
  window.addWhatsApp = async function () {
    /* contact details are editable in Admin (Manual tools, Site and contact details) */
    let site = {};
    try { const r = await sb.from("hk_settings").select("key,value").like("key", "site\\_%"); (r.data || []).forEach(x => { if (x.value) site[x.key] = String(x.value); }); } catch (e) { /* the built in number is used */ }
    const wa = /^\d{8,15}$/.test(site.site_whatsapp || "") ? site.site_whatsapp : HK.WHATSAPP;
    const box = document.getElementById("siteContact");
    if (box) {
      const link = (u) => /^https:\/\//i.test(u || "") ? u : null;
      const items = [
        site.site_phone ? h("a", { href: "tel:" + site.site_phone.replace(/[^\d+]/g, ""), text: site.site_phone }) : null,
        site.site_email ? h("a", { href: "mailto:" + site.site_email, text: site.site_email }) : null,
        site.site_address ? h("span", { text: site.site_address }) : null,
        site.site_hours ? h("span", { text: site.site_hours }) : null,
        link(site.site_facebook) ? h("a", { href: link(site.site_facebook), target: "_blank", rel: "noopener", text: "Facebook" }) : null,
        link(site.site_instagram) ? h("a", { href: link(site.site_instagram), target: "_blank", rel: "noopener", text: "Instagram" }) : null,
        link(site.site_tiktok) ? h("a", { href: link(site.site_tiktok), target: "_blank", rel: "noopener", text: "TikTok" }) : null
      ].filter(Boolean);
      if (items.length) box.append(h("h4", { text: "Contact" }), ...items);
    }
    const rc = document.getElementById("reqContact");
    if (rc && (wa || site.site_phone || site.site_email)) {
      rc.append(h("b", { text: "Prefer to talk first?" }),
        wa ? h("a", { class: "btn btn-ghost btn-sm", href: "https://wa.me/" + wa, target: "_blank", rel: "noopener noreferrer", text: "WhatsApp us" }) : null,
        site.site_phone ? h("a", { class: "btn btn-ghost btn-sm", href: "tel:" + site.site_phone.replace(/[^\d+]/g, ""), text: "Call " + site.site_phone }) : null,
        site.site_email ? h("a", { class: "btn btn-ghost btn-sm", href: "mailto:" + site.site_email, text: "Email us" }) : null);
    }
    if (!wa) return;
    const a = h("a", {
      class: "wa-fab", href: "https://wa.me/" + wa + "?text=" + encodeURIComponent("Hello SLI HomeKey, I want to build a home in Nigeria."),
      target: "_blank", rel: "noopener noreferrer", "aria-label": "Chat on WhatsApp"
    }, h("span", { text: "💬" }), h("b", { text: "Chat with us" }));
    document.body.append(a);
  };

  // Scroll progress bar, back to top button, and tap ripples
  window.initFx = function () {
    waveText();
    const bar = h("div", { id: "progress", "aria-hidden": "true" });
    const top = h("button", { class: "to-top", "aria-label": "Back to top", text: "↑", onclick: () => scrollTo({ top: 0, behavior: "smooth" }) });
    document.body.append(bar, top);
    let tick = false;
    const update = () => {
      const max = document.documentElement.scrollHeight - innerHeight;
      bar.style.width = (max > 0 ? Math.min(100, (scrollY / max) * 100) : 0) + "%";
      top.classList.toggle("show", scrollY > 600);
      tick = false;
    };
    document.addEventListener("focusin", (e) => { if (e.target.matches("input,textarea,select")) document.body.classList.add("typing"); });
    document.addEventListener("focusout", () => document.body.classList.remove("typing"));
    addEventListener("scroll", () => { if (!tick) { tick = true; requestAnimationFrame(update); } }, { passive: true });
    update();
    document.addEventListener("pointerdown", (e) => {
      const t = e.target.closest(".btn, .chip, .craft");
      if (!t) return;
      const r = t.getBoundingClientRect(), d = Math.max(r.width, r.height);
      const rp = h("span", { class: "ripple", style: { width: d + "px", height: d + "px", left: (e.clientX - r.left - d / 2) + "px", top: (e.clientY - r.top - d / 2) + "px" } });
      t.append(rp); setTimeout(() => rp.remove(), 700);
    }, { passive: true });
    // Gentle 3D tilt on cards for mouse users
    if (matchMedia("(hover: hover)").matches) {
      document.addEventListener("pointermove", (e) => {
        const c = e.target.closest && e.target.closest(".craft, .pkg");
        $$(".tilting").forEach(x => { if (x !== c) { x.classList.remove("tilting"); x.style.transform = ""; } });
        if (!c) return;
        const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
        c.classList.add("tilting");
        c.style.transform = "perspective(900px) rotateX(" + (-y * 6).toFixed(2) + "deg) rotateY(" + (x * 8).toFixed(2) + "deg) translateY(-8px)";
      }, { passive: true });
    }
  };

  // Mobile nav
  window.initNav = function () {
    initFx();
    const btn = $("#navToggle"), nav = $("#nav");
    if (!btn) return;
    btn.addEventListener("click", () => { const o = nav.classList.toggle("open"); btn.setAttribute("aria-expanded", o); });
    $$("#nav a").forEach(a => a.addEventListener("click", () => nav.classList.remove("open")));
    const bar = $(".site-header");
    addEventListener("scroll", () => bar.classList.toggle("scrolled", scrollY > 20), { passive: true });
  };
})();
