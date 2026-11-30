(async function () {
  $("#yr").textContent = new Date().getFullYear();
  initNav(); loadBanners(); addWhatsApp();

  const PAGE = 12;
  const slug = (new URLSearchParams(location.search).get("c") || "").toLowerCase().replace(/[^a-z0-9-]/g, "");
  const phaseLabel = Object.fromEntries(HK.PHASES.map(p => [p.key, p.label]));
  let craft = null, page = 0, term = "", timer;

  const { data, error } = slug ? await sb.from("hk_crafts").select("*").eq("slug", slug).maybeSingle() : { data: null };
  if (error || !data) {
    $("#crumb").textContent = "Not found";
    clear($("#ph")).append(h("div", null, h("h1", { text: "Craft not found" }),
      h("p", { class: "note", style: { margin: ".6rem 0 1rem" }, text: "This craft may have been removed." }),
      h("a", { class: "btn btn-gold", href: "index.html#crafts", text: "See all crafts" })));
    $(".toolbar").remove(); return;
  }
  craft = data;
  document.title = craft.name + " — SLI HomeKey";
  $("#crumb").textContent = craft.name;
  const img = safeImg(craft.image_url);
  clear($("#ph")).append(
    h("div", { class: "ico", style: img ? { backgroundImage: "url('" + img + "')", backgroundSize: "cover", backgroundPosition: "center", fontSize: "0" } : null, text: img ? "" : (craft.icon || "🛠️") }),
    h("div", null,
      h("span", { class: "eyebrow", text: phaseLabel[craft.phase] || craft.phase }),
      h("h1", { text: craft.name }),
      h("p", { class: "note", style: { maxWidth: "36rem", fontSize: ".95rem" }, text: craft.description || "" })));

  async function load() {
    const ppl = clear($("#people"));
    ppl.append(h("div", { class: "skeleton" }), h("div", { class: "skeleton" }), h("div", { class: "skeleton" }));
    let q = sb.from("hk_craftsmen")
      .select("id,full_name,city,state,bio,years_experience,photo_url,is_verified,rating", { count: "exact" })
      .eq("craft_id", craft.id);
    if ($("#ver").value) q = q.eq("is_verified", true);
    if (term) q = q.or("full_name.ilike.%" + term + "%,city.ilike.%" + term + "%");
    const s = $("#sort").value;
    if (s === "rating") q = q.order("rating", { ascending: false }).order("full_name");
    else if (s === "exp") q = q.order("years_experience", { ascending: false, nullsFirst: false }).order("full_name");
    else if (s === "new") q = q.order("created_at", { ascending: false });
    else q = q.order("full_name");
    const { data: rows, count, error } = await q.range(page * PAGE, page * PAGE + PAGE - 1);
    clear(ppl);
    if (error) { ppl.append(h("div", { class: "empty", text: "Could not load craftsmen. Please refresh." })); return; }
    $("#total").textContent = (count || 0) + (count === 1 ? " craftsman" : " craftsmen") + " listed";
    if (!rows.length) {
      ppl.append(h("div", { class: "empty", style: { gridColumn: "1/-1" } },
        h("p", { text: term || $("#ver").value ? "No one matches that search." : "No craftsmen are listed under this craft yet. Tell us what you need and we will match a verified professional for your build." }),
        h("a", { class: "btn btn-gold btn-sm", style: { marginTop: "1rem" }, href: "index.html#request", text: "Start my build" })));
      clear($("#pager")); return;
    }
    rows.forEach((m, i) => {
      const p = safeImg(m.photo_url);
      const loc = [m.city, m.state].filter(Boolean).join(", ");
      ppl.append(h("article", { class: "person reveal", style: { "--d": Math.min(i * 0.04, 0.4) + "s" } },
        h("div", { class: "p-top" },
          h("div", { class: "avatar" }, p ? h("img", { src: p, alt: "", loading: "lazy" }) : initials(m.full_name)),
          h("div", null,
            h("h3", null, m.full_name, m.is_verified ? h("span", { class: "vbadge", text: "✓ Verified" }) : null),
            h("div", { class: "loc", text: loc || "Nigeria" }),
            Number(m.rating) > 0 ? h("div", { class: "rate", text: stars(m.rating) + " " + Number(m.rating).toFixed(1) }) : null)),
        m.years_experience != null ? h("div", { class: "loc", text: m.years_experience + (m.years_experience === 1 ? " year" : " years") + " experience" }) : null,
        m.bio ? h("p", { class: "bio", text: m.bio }) : h("p", { class: "bio" }),
        h("button", { class: "btn btn-ghost btn-sm", text: "Use this craftsman",
          onclick: () => { try { sessionStorage.setItem("hk_pref", JSON.stringify({ name: m.full_name, craft: craft.name })); } catch {} location.href = "index.html#request"; } })));
    });
    initReveal();

    const pages = Math.max(1, Math.ceil((count || 0) / PAGE));
    const pg = clear($("#pager"));
    if (pages > 1) {
      const btn = (label, p, dis, on) => h("button", { text: label, disabled: dis, class: on ? "on" : "", "aria-label": "Page " + label, onclick: () => { page = p; load(); scrollTo({ top: 0, behavior: "smooth" }); } });
      pg.append(btn("←", page - 1, page === 0));
      const start = Math.max(0, Math.min(page - 2, pages - 5));
      for (let p = start; p < Math.min(pages, start + 5); p++) pg.append(btn(String(p + 1), p, false, p === page));
      pg.append(btn("→", page + 1, page + 1 >= pages));
    }
  }

  $("#q").addEventListener("input", (e) => {
    clearTimeout(timer);
    const v = e.target.value;
    timer = setTimeout(() => { term = v.replace(/[^\p{L}\p{N} '\-]/gu, "").trim(); page = 0; load(); }, 300);
  });
  $("#sort").addEventListener("change", () => { page = 0; load(); });
  $("#ver").addEventListener("change", () => { page = 0; load(); });
  load();
})();
