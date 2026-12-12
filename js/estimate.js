/* Price estimator: depends on plot size, floor area and rooms. Rates come from the database. */
(async function () {
  const host = $("#estBox");
  if (!host) return;
  const [bt, st] = await Promise.all([
    sb.from("hk_building_types").select("slug,name,pricing_mode,rate_main,rate_room,floors_min,floors_max,stair_cost,extra_cost,includes").eq("is_active", true).order("sort_order"),
    sb.from("hk_settings").select("key,value")
  ]);
  const types = (bt.data || []).filter(t => Number(t.rate_main) > 0);
  if (!types.length) { $("#estimate").hidden = true; return; }
  const cfg = {}; (st.data || []).forEach(x => { cfg[x.key] = Number(x.value); });
  const fee = (cfg.price_fee_pct ?? 12) / 100, buf = (cfg.price_buffer_pct ?? 5) / 100, extra = cfg.price_extra ?? 1000000;
  const rate = cfg.price_usd_rate || 1380, spread = (cfg.price_range_pct ?? 10) / 100;
  const fence = types.find(t => t.pricing_mode === "perimeter");
  const N = (n) => "₦" + Math.round(n).toLocaleString("en-NG");
  const D = (n) => "$" + (Math.round(n / 100) * 100).toLocaleString("en-US");

  const sel = h("select", { id: "e_type" }, types.map(t => h("option", { value: t.slug, text: t.name })));
  const plot = h("input", { id: "e_plot", type: "number", min: "50", max: "20000", value: "600", inputmode: "numeric" });
  const foot = h("input", { id: "e_foot", type: "number", min: "20", max: "5000", value: "150", inputmode: "numeric" });
  const floors = h("select", { id: "e_floors" });
  function setFloors(t) {
    const lo = Number(t.floors_min) || 1, hi = Math.max(lo, Number(t.floors_max) || 1), keep = Number(floors.value);
    clear(floors).append(...[1, 2, 3, 4].filter(n => n >= lo && n <= hi).map(n => h("option", { value: n, text: n === 1 ? "1 floor" : n + " floors" })));
    floors.value = (keep >= lo && keep <= hi) ? keep : lo; floors.disabled = lo === hi;
  }
  const rooms = h("input", { id: "e_rooms", type: "number", min: "1", max: "200", value: "6", inputmode: "numeric" });
  const wFoot = h("div", { class: "field" }, h("label", { for: "e_foot", text: "Building footprint per floor (sqm)" }), foot);
  const wFloors = h("div", { class: "field" }, h("label", { for: "e_floors", text: "Number of floors" }), floors);
  const wRooms = h("div", { class: "field" }, h("label", { for: "e_rooms", text: "Number of rooms (bedrooms, shops or offices)" }), rooms);
  const fenceChk = h("input", { id: "e_fence", type: "checkbox" });
  const wFence = h("div", { class: "field check" }, h("label", { for: "e_fence", text: "Add fence and gate around the whole plot" }), fenceChk);
  const out = h("div", { class: "est-out", "aria-live": "polite" });
  host.append(h("div", { class: "form-grid" },
    h("div", { class: "field full" }, h("label", { for: "e_type", text: "Building type" }), sel),
    h("div", { class: "field" }, h("label", { for: "e_plot", text: "Plot size (sqm)" }), plot, h("span", { class: "hint", text: "A standard plot of 50 by 100 ft is about 464 sqm." })),
    wFoot, wFloors, wRooms, wFence), out);

  function calc() {
    const t = types.find(x => x.slug === sel.value), p = Math.max(0, Number(plot.value) || 0);
    const isFence = t.pricing_mode === "perimeter", room = Number(t.rate_room) > 0;
    if (sel.dataset.last !== t.slug) { sel.dataset.last = t.slug; setFloors(t); }
    wFoot.hidden = wFloors.hidden = isFence; wRooms.hidden = !room; wFence.hidden = isFence || !fence;
    const perim = 4 * Math.sqrt(p);
    let base = 0, area = 0, note = "";
    if (isFence) base = perim * Number(t.rate_main);
    else {
      const f = Math.max(0, Number(foot.value) || 0); area = f * Number(floors.value);
      const nf = Number(floors.value) || 1;
      base = area * Number(t.rate_main) + Math.max(0, nf - 1) * Number(t.stair_cost || 0) + Number(t.extra_cost || 0) + (room ? Math.max(0, Number(rooms.value) || 0) * Number(t.rate_room) : 0);
      if (fenceChk.checked && fence) base += perim * Number(fence.rate_main);
      if (p && f > p * 0.6) note = "Your footprint covers more than 60% of the plot. Local approval rules usually need more open space, so we will check this with you.";
    }
    if (!(base > 0) || !(p > 0)) { out.textContent = "Enter your plot size to see an estimate."; return; }
    const total = base * (1 + fee + buf) + extra, lo = total * (1 - spread), hi = total * (1 + spread);
    clear(out).append(
      h("div", { class: "est-price" }, h("small", { text: "Estimated price" }), h("b", { text: N(lo) + " to " + N(hi) }), h("span", { text: "About " + D(lo / rate) + " to " + D(hi / rate) + " at ₦" + rate.toLocaleString("en-NG") + " per dollar" })),
      h("p", { class: "note", text: (area ? "Total floor area " + Math.round(area) + " sqm. " : "Fence length about " + Math.round(perim) + " metres. ") + "Includes management, site supervision and a safety allowance. Land is not included." }),
      t.includes ? h("p", { class: "note", text: "What a " + t.name.toLowerCase() + " needs: " + t.includes + "." }) : null,
      note ? h("p", { class: "note warn", text: note }) : null,
      h("a", { class: "btn btn-gold", href: "client.html", text: "Request this build →" }));
  }
  [sel, plot, foot, floors, rooms, fenceChk].forEach(el => el.addEventListener("input", calc));
  calc();
})();
