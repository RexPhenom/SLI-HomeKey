"use strict";
$("#yr").textContent = new Date().getFullYear();
initNav(); loadBanners(); addWhatsApp(); initReveal();
(async function () {
  var STATES = ["Akwa Ibom", "Rivers", "Cross River", "Delta", "Edo"], cur = "All", rows = [];
  function card(r) {
    return h("article", { class: "lcard reveal" },
      h("div", { class: "lhead" }, h("h3", { text: r.town || r.state }), h("span", { class: "lbadge ok", text: "Land available" })),
      h("p", { class: "lwhere", text: r.state + " State" }),
      r.institution ? h("p", { class: "lnear", text: "Near: " + r.institution }) : h("p", { class: "lkind", text: "Ask us how close this is to a campus." }),
      h("div", { class: "llinks" }, h("a", { class: "btn btn-gold btn-sm", href: "index.html#request", text: "Ask about land here" })));
  }
  function draw() {
    var bar = $("#lstates"); clear(bar).append(...["All"].concat(STATES).map(function (s) {
      var n = s === "All" ? rows.length : rows.filter(function (r) { return r.state === s; }).length;
      var b = h("button", { type: "button", class: "lchip" + (s === cur ? " on" : ""), text: s + " (" + n + ")" });
      b.onclick = function () { cur = s; draw(); }; return b;
    }));
    var list = rows.filter(function (r) { return cur === "All" || r.state === cur; }), box = $("#llist");
    clear(box);
    if (!list.length) { box.append(h("p", { class: "empty", text: "No areas listed for this state yet." })); return; }
    box.append(...list.map(card)); initReveal();
  }
  try {
    var r = await sb.rpc("hk_land_areas");
    rows = (r.data || []).sort(function (a, b) { return STATES.indexOf(a.state) - STATES.indexOf(b.state); });
    draw();
    var last = rows.map(function (x) { return x.reviewed_on; }).sort().pop();
    if (last) { var d = new Date(last + "T12:00:00"); $("#lupd").textContent = "List last reviewed " + d.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }) + ". We review it every month."; }
  } catch (e) { $("#llist").append(h("p", { class: "empty", text: "The list could not load. Please try again shortly." })); }
})();
