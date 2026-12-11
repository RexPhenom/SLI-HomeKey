/* Home banner stage: builders at work, one scene after another, forever.
   Same effects as the SLI Marketplace banners. Uses the Web Animations API so motion ignores the phone's reduce-motion setting.
   Real photos: add a banner in Admin with a photo and it joins the loop. */
(async function () {
  const box = $("#adsBanner"), stage = $("#adStage"), dots = $("#adDots");
  if (!box || !stage) return;
  const NS = "http://www.w3.org/2000/svg";
  const SK = ["#8d5a3b", "#6b4226", "#a56b46", "#5a3825"];
  /* the sky changes with each banner set: dawn, midday, golden hour, dusk or night */
  let SKYP = { a: "#7fc4ff", b: "#e6f4ff", sun: "#fff1b8", glow: ".5", night: false };
  const A = (el, kf, o) => { try { return el && el.animate(kf, o); } catch (e) { return null; } };

  /* ---------- little illustrated people and scenes ---------- */
  const arm = (x, y, len, col, extra, an) => `<g data-an="${an || "swing"}" data-o="t"><rect x="${x}" y="${y}" width="7" height="${len}" rx="3.5" fill="${col}"/>${extra || ""}</g>`;
  /* realistic site worker: jointed limbs that bend at shoulder, elbow and hip, boots, hi vis vest, helmet, soft shadow.
     The scene passes the old arm markup; its animation name decides which tool the worker uses. */
  const TOOL = {
    hammer: '<rect x="-.8" y="6" width="1.6" height="9" fill="#8a5a2b"/><rect x="-3" y="13" width="6" height="3.6" rx=".6" fill="#6f7782"/>',
    roller: '<rect x="-.7" y="6" width="1.4" height="7" fill="#777"/><rect x="-5" y="12.5" width="10" height="3.6" rx="1.6" fill="#3d8fd9"/>',
    shovel: '<rect x="-.7" y="2" width="1.4" height="20" fill="#8a5a2b"/><path d="M-3.4 21 L3.4 21 L2.4 29 L-2.4 29Z" fill="#9aa6bf"/>',
    block: '<rect x="-5" y="6" width="10" height="6" fill="#b9805a"/><path d="M-5 9H5" stroke="#9b6644" stroke-width=".6"/>'
  };
  const POSE = { none: [4, 2, 0, 0, 0, ""], hammer: [-75, -30, -5, 0, 800, "hammer"], roller: [-100, -5, -70, 8, 1200, "roller"], shovel: [-45, -25, -20, -45, 1400, "shovel"], wave: [-150, -10, -122, 18, 520, ""], carry: [-58, -42, 0, 0, 0, "block"] };
  const KIND = { hammer: "hammer", roll: "roller", swing: "shovel", wave: "wave", bob: "carry" };
  const limb = (x, c, sk, kind) => {
    const p = POSE[kind] || POSE.none, ua = p[4] && p[0] !== p[2] ? ` data-sw="${p[0]},${p[2]},${p[4]}"` : "", fa = p[4] && p[1] !== p[3] ? ` data-sw="${p[1]},${p[3]},${p[4]}"` : "";
    return `<g transform="translate(${x},-29)"><g transform="rotate(${p[0]})"${ua}><rect x="-1.7" y="-.5" width="3.4" height="8.6" rx="1.5" fill="${c}"/><g transform="translate(0,8)"><g transform="rotate(${p[1]})"${fa}><rect x="-1.4" y="0" width="2.8" height="7.6" rx="1.2" fill="${sk}"/><circle cx="0" cy="8" r="1.7" fill="${sk}"/>${TOOL[p[5]] || ""}</g></g></g></g>`;
  };
  const person = (x, y, shirt, skin, armSvg, flip) => {
    const m = /data-an="(\w+)"/.exec(armSvg || ""), kind = (m && KIND[m[1]]) || "none", st = kind === "none" || kind === "carry" || kind === "wave";
    const leg = (lx, ph) => `<g transform="translate(${lx},-17)"><g transform="rotate(${ph ? 3 : -3})"><path d="M-2.2 0 L2.2 0 L1.7 8 L1.5 14.6 L-1.5 14.6 L-1.8 8Z" fill="#3b4a5e"/><rect x="-2.2" y="14.2" width="5" height="2.8" rx="1.1" fill="#2a2220"/></g></g>`;
    return `<g transform="translate(${x},${y}) scale(${flip ? -1.3 : 1.3},1.3)"><ellipse cx="0" cy=".4" rx="8" ry="1.8" fill="#000" opacity=".32"/>${leg(-1.6, 1)}${limb(-.6, shirt, skin, kind === "carry" ? "carry" : "none")}` +
      `<path d="M-5.6 -30 Q0 -32 5.6 -30 L4.7 -17 L-4.7 -17Z" fill="${shirt}"/><path d="M-5.2 -30 L-2.2 -30 L-1.6 -17 L-4.7 -17Z" fill="#ff7a1a" opacity=".92"/><path d="M5.2 -30 L2.2 -30 L1.6 -17 L4.7 -17Z" fill="#ff7a1a" opacity=".92"/><rect x="-4.8" y="-22.6" width="9.6" height="1.5" fill="#e4e8ec" opacity=".9"/><rect x="-4.8" y="-26.4" width="9.6" height="1.2" fill="#e4e8ec" opacity=".7"/><rect x="-4.7" y="-18.2" width="9.4" height="1.4" fill="#2a2220"/>` +
      `${leg(1.8, 0)}<rect x="-1.4" y="-33" width="2.8" height="3.4" fill="${skin}"/><ellipse cx=".5" cy="-36" rx="3.6" ry="4.2" fill="${skin}"/><ellipse cx="-.4" cy="-35.4" rx="1" ry="1.5" fill="#000" opacity=".16"/><circle cx="3.3" cy="-36" r=".42" fill="#1c1410"/><path d="M-3.9 -37 Q.4 -45 4.6 -37Z" fill="#f2c230"/><rect x="-4.5" y="-37.6" width="10.4" height="1.7" rx=".7" fill="#f2c230"/><path d="M-3.6 -38.4 Q.4 -43.4 3 -40" stroke="#fff" stroke-opacity=".45" fill="none" stroke-width=".8"/>${limb(1.4, shirt, skin, kind)}</g>`;
  };
  const sky = (a, b, id, fixed) => { const c1 = fixed ? a : SKYP.a, c2 = fixed ? b : SKYP.b; return `<defs><linearGradient id="sk${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs><rect width="300" height="200" fill="url(#sk${id})"/>` + (!fixed && SKYP.night ? `<g fill="#fff" opacity=".8"><circle cx="30" cy="24" r="1.2"/><circle cx="76" cy="46" r=".9"/><circle cx="120" cy="16" r="1.3"/><circle cx="188" cy="40" r=".9"/><circle cx="226" cy="14" r="1.1"/><circle cx="280" cy="52" r="1"/><circle cx="150" cy="58" r=".8"/></g>` : ""); };
  const sun = () => SKYP.night ? `<circle data-an="twinkle" data-o="c" cx="248" cy="38" r="14" fill="#eef3ff"/><circle cx="254" cy="34" r="12" fill="${SKYP.b}" opacity=".0"/>` : `<circle cx="250" cy="38" r="34" fill="${SKYP.sun}" opacity=".28"/><circle data-an="twinkle" data-o="c" cx="250" cy="38" r="18" fill="${SKYP.sun}"/>`;
  const ground = (c) => `<rect y="172" width="300" height="28" fill="${c || "#7a5a3a"}"/>`;
  /* a photographic finish: soft shadows, warm light, vignette and film grain so the scene reads as a real place */
  const PHOTO = `<defs><filter id="ph" x="-30%" y="-20%" width="160%" height="150%"><feDropShadow dx="2" dy="3" stdDeviation="2.2" flood-color="#000" flood-opacity=".5"/></filter><radialGradient id="vg" cx=".5" cy=".45" r=".78"><stop offset=".55" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".5"/></radialGradient><radialGradient id="gl" cx=".84" cy=".2" r=".7"><stop offset="0" stop-color="#fff2c9" stop-opacity=".5"/><stop offset="1" stop-color="#fff2c9" stop-opacity="0"/></radialGradient><linearGradient id="gd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".35"/></linearGradient><filter id="gr" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency=".85" numOctaves="2" seed="4"/><feColorMatrix type="saturate" values="0"/></filter></defs>`;
  const wrap = (inner) => `<svg viewBox="0 0 300 200" xmlns="${NS}" role="img" aria-hidden="true" preserveAspectRatio="xMidYMid meet">${PHOTO}${inner}<rect y="120" width="300" height="80" fill="url(#gd)"/><rect width="300" height="200" fill="url(#gl)"/>${SKYP.night ? '<rect width="300" height="200" fill="#0a1a4a" opacity=".42"/>' : ""}<rect width="300" height="200" fill="url(#vg)"/><rect width="300" height="200" filter="url(#gr)" opacity=".16" style="mix-blend-mode:overlay"/></svg>`;
  const blocks = (x0, y0, cols, rows) => { let s = ""; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) s += `<rect data-an="pop" data-d="${r * 450 + c * 60}" x="${x0 + c * 22 + (r % 2 ? 11 : 0)}" y="${y0 - r * 12}" width="20" height="10" rx="1.5" fill="${r % 2 ? "#c9925a" : "#d9a066"}" stroke="#8d5f33" stroke-width=".6"/>`; return s; };

  const SCENES = {
    dig: () => wrap(sky("#9fd3ff", "#fff3c4", 1) + sun() + ground("#7a5a3a") + `<rect x="50" y="150" width="130" height="24" fill="#4a3322"/><path d="M190 172q28-38 64 0z" fill="#8a6240"/>` +
      person(95, 172, "#2a9d8f", SK[0], arm(8, -50, 26, SK[0], `<rect x="9" y="-26" width="3" height="30" fill="#6b4226"/><path d="M5 4h11l-3 9H8z" fill="#9aa6bf"/>`)) +
      `<g data-an="push"><g transform="translate(228,150)"><path d="M0 0h34l-6 16H6z" fill="#e0561d"/><circle cx="14" cy="22" r="6" fill="#222"/></g>${person(220, 172, "#e0a800", SK[1], arm(8, -48, 22, SK[1]))}</g>`),
    wall: () => wrap(sky("#bfe4ff", "#fff8dd", 2) + ground("#8a6a45") + blocks(70, 160, 7, 5) +
      person(50, 172, "#e76f51", SK[2], arm(8, -50, 22, SK[2], `<rect x="9" y="-30" width="12" height="3" fill="#9aa6bf"/>`, "hammer")) +
      `<g data-an="bob">${person(250, 172, "#264653", SK[3], arm(-16, -46, 18, SK[3], `<rect x="-24" y="-30" width="20" height="10" rx="1.5" fill="#d9a066" stroke="#8d5f33" stroke-width=".6"/>`, "bob"), true)}</g>`),
    roof: () => wrap(sky("#a9dcff", "#ffe8b0", 3) + ground("#7a6a4a") + `<rect x="60" y="110" width="150" height="62" fill="#e8d3b0"/><rect x="95" y="130" width="22" height="42" fill="#7a4a2a"/><rect x="140" y="124" width="28" height="22" fill="#8fd3ff"/>` +
      `<path d="M50 112L135 62l85 50z" fill="#b5391c"/><path d="M50 112L135 62" stroke="#7a2412" stroke-width="3"/>` +
      `<g transform="translate(170,86)">${person(0, 0, "#e9c46a", SK[0], arm(8, -50, 22, SK[0], `<rect x="9" y="-32" width="14" height="6" rx="1" fill="#555"/>`, "hammer"))}</g>` +
      `<g data-an="roll"><rect x="232" y="132" width="34" height="5" fill="#9aa6bf"/></g>` + person(246, 172, "#2a9d8f", SK[2], arm(8, -52, 24, SK[2]), true) + `<rect x="236" y="110" width="4" height="62" fill="#a9743a"/><rect x="256" y="110" width="4" height="62" fill="#a9743a"/>`),
    finish: () => wrap(sky("#cfe9ff", "#fff1d6", 4) + `<rect y="0" width="300" height="172" fill="#f4ead8"/><rect x="190" y="20" width="60" height="70" rx="3" fill="#8fd3ff" stroke="#fff" stroke-width="4"/>` + ground("#9b7b52") +
      `<rect data-an="grow" data-o="l" x="40" y="40" width="110" height="90" fill="#2a9d8f" opacity=".85"/>` + person(160, 172, "#264653", SK[1], arm(8, -50, 24, SK[1], `<rect x="9" y="-32" width="16" height="8" rx="2" fill="#e0561d"/>`, "roll")) +
      person(60, 172, "#e0a800", SK[3], arm(8, -48, 22, SK[3], `<path d="M10 -26q16 -6 22 6" stroke="#222" stroke-width="2" fill="none"/>`, "wave")) + `<circle data-an="twinkle" data-o="c" cx="70" cy="60" r="5" fill="#ffe08a"/>`),
    abroad: () => wrap(sky("#0a1a3f", "#16407e", 5, true) + `<g fill="#fff" opacity=".7"><circle cx="30" cy="30" r="1.5"/><circle cx="90" cy="18" r="1.2"/><circle cx="210" cy="34" r="1.5"/><circle cx="270" cy="22" r="1.2"/></g>` +
      `<path data-an="fly" d="M-30 70l22-6 8-14 4 14 24-2-24 12z" fill="#fff"/><path d="M0 74q150-40 300 0" stroke="#ffe08a" stroke-width="1.5" stroke-dasharray="4 5" fill="none" opacity=".7"/>` +
      `<rect x="95" y="62" width="110" height="122" rx="14" fill="#0b0f1a" stroke="#f5c542" stroke-width="3"/><rect x="104" y="76" width="92" height="94" rx="6" fill="#bfe4ff"/><rect x="118" y="116" width="64" height="40" fill="#e8d3b0"/><path d="M112 118l38-30 38 30z" fill="#b5391c"/>` +
      `<g data-an="bob">${person(222, 186, "#2a9d8f", SK[0], arm(8, -50, 22, SK[0], "", "wave"))}</g><g data-an="bob">${person(78, 186, "#e76f51", SK[2], arm(8, -50, 22, SK[2], "", "wave"), true)}</g>`),
    key: () => wrap(sky("#ffe8b0", "#ffd37a", 6) + ground("#8a6a45") + `<rect x="70" y="104" width="120" height="68" fill="#f4ead8"/><path d="M60 108L130 56l70 52z" fill="#b5391c"/><rect x="112" y="128" width="24" height="44" fill="#7a4a2a"/><rect x="150" y="122" width="26" height="22" fill="#8fd3ff"/>` +
      `<g data-an="spin" data-o="c"><g transform="translate(236,92)"><circle r="14" fill="none" stroke="#f5c542" stroke-width="7"/><rect x="12" y="-3" width="40" height="7" fill="#f5c542"/><rect x="38" y="4" width="6" height="12" fill="#f5c542"/><rect x="28" y="4" width="6" height="9" fill="#f5c542"/></g></g>` +
      person(40, 172, "#264653", SK[3], arm(8, -50, 22, SK[3], "", "wave")) + `<circle data-an="twinkle" data-o="c" cx="270" cy="60" r="4" fill="#fff"/><circle data-an="twinkle" data-o="c" cx="210" cy="64" r="3" fill="#fff"/>`)
  };

  /* ---------- the stable story: always first, always looping ---------- */
  const STORY = [
    { scene: "dig", theme: "emerald", effect: "slide", eyebrow: "Step 1: Groundwork", title: "We break ground while you are abroad", subtitle: "Trusted diggers and a site foreman start your foundation. You watch it by photo.", cta: "Estimate my build", link: "#estimate" },
    { scene: "wall", theme: "navy", effect: "shine", eyebrow: "Step 2: Walls rise", title: "Block by block, with real hands on site", subtitle: "Masons and helpers build every wall under our supervision.", cta: "See how it works", link: "how-it-works.html" },
    { scene: "roof", theme: "wine", effect: "float", eyebrow: "Step 3: Roof on", title: "A crew on the roof, a helper at every ladder", subtitle: "Carpenters and roofers cover your home before the rains.", cta: "Meet the crafts", link: "craft.html" },
    { scene: "finish", theme: "royal", effect: "sparkle", eyebrow: "Step 4: Finishing", title: "Painters and fitters make it a home", subtitle: "Every finish is checked before you are asked to pay for the next stage.", cta: "Choose a building", link: "building-types.html" },
    { scene: "abroad", theme: "navy", effect: "tilt", eyebrow: "Always connected", title: "Watch your build from any country", subtitle: "Photos and updates reach your phone after every site visit.", cta: "Open client portal", link: "client.html" },
    { scene: "key", theme: "gold", effect: "pulse", eyebrow: "The big day", title: "You collect the key", subtitle: "Handover happens only after every snag is cleared.", cta: "See how it works", link: "how-it-works.html" },
    { scene: "dig", theme: "emerald", effect: "float", eyebrow: "Honest start", title: "A clear estimate before a single block is laid", subtitle: "Choose your building type and see a realistic range first.", cta: "Estimate my build", link: "#estimate" },
    { scene: "wall", theme: "royal", effect: "zoom", eyebrow: "Quality control", title: "Every course of blocks is checked and photographed", subtitle: "Level, line and plumb are verified before the next stage starts.", cta: "See how it works", link: "how-it-works.html" },
    { scene: "roof", theme: "navy", effect: "shine", eyebrow: "Skilled crafts", title: "Carpenters, welders, tilers and painters in one team", subtitle: "Every craft you need, vetted and supervised.", cta: "Meet the crafts", link: "craft.html" },
    { scene: "finish", theme: "wine", effect: "tilt", eyebrow: "Your choice of home", title: "From a self contained room to a full duplex", subtitle: "Pick the building that fits your family and your budget.", cta: "Choose a building", link: "building-types.html" },
    { scene: "abroad", theme: "emerald", effect: "sparkle", eyebrow: "Peace of mind", title: "Staged payments that follow real progress", subtitle: "You pay for the next stage only after the last one is confirmed.", cta: "View packages", link: "packages.html" },
    { scene: "key", theme: "royal", effect: "float", eyebrow: "Turnkey", title: "Furniture, fence and finishing included if you want them", subtitle: "Come home to a house that is ready to live in.", cta: "Start my build", link: "#request" },
    { scene: "abroad", theme: "navy", effect: "float", eyebrow: "Build from abroad", title: "Watch your house rise from wherever you live", subtitle: "Photos and videos of every stage reach you in your client portal.", cta: "Open client portal", link: "client.html" },
    { scene: "dig", theme: "wine", effect: "pulse", eyebrow: "Foundation first", title: "A strong foundation is dug, poured and inspected", subtitle: "We check depth, width and concrete before anything is built on top.", cta: "See how it works", link: "how-it-works.html" },
    { scene: "wall", theme: "sunset", effect: "tilt", eyebrow: "Real progress", title: "Block by block, with photos at every course", subtitle: "You see what your money is building, not just a promise.", cta: "Open client portal", link: "client.html" },
    { scene: "roof", theme: "emerald", effect: "shine", eyebrow: "Roofed and covered", title: "Roofing done right protects your home for decades", subtitle: "Trusses, sheets and fascia fitted and checked by experienced roofers.", cta: "Meet the crafts", link: "craft.html" },
    { scene: "finish", theme: "gold", effect: "sparkle", eyebrow: "Finishing touches", title: "Tiles, paint, doors and fittings done neatly", subtitle: "Every room is snagged before we hand it over to you.", cta: "Choose a building", link: "building-types.html" },
    { scene: "abroad", theme: "royal", effect: "slide", eyebrow: "Stay in touch", title: "Questions? Message us on WhatsApp any time", subtitle: "A real person from the SLI HomeKey team answers you.", cta: "Chat with us", link: "#siteContact" },
    { scene: "key", theme: "emerald", effect: "zoom", eyebrow: "Trusted crafts", title: "Every craftsman is vetted before joining a site", subtitle: "Skill, reliability and references are checked first.", cta: "Meet the crafts", link: "craft.html" },
    { scene: "dig", theme: "royal", effect: "float", eyebrow: "Plan your budget", title: "Packages sized for a room, a bungalow or a duplex", subtitle: "Compare what each package includes and request the one you like.", cta: "View packages", link: "packages.html" },
    { scene: "wall", theme: "gold", effect: "pulse", eyebrow: "On schedule", title: "A clear timeline from first block to final coat", subtitle: "Every stage has a start date, a target date and a status.", cta: "See how it works", link: "how-it-works.html" },
    { scene: "finish", theme: "navy", effect: "zoom", eyebrow: "Ready to live in", title: "Fence, gate, furniture and landscaping if you want them", subtitle: "Come home to a complete compound, not just a building.", cta: "Start my build", link: "#request" }
  ];
  /* ALL banners feed one pool: the six builder scenes plus every active banner from Admin. */
  let extra = [];
  try {
    const r = await sb.from("hk_banners").select("*").eq("is_active", true).order("sort_order");
    extra = (r.data || []).filter((b) => b.message).map((b) => ({ title: b.message, eyebrow: b.eyebrow, subtitle: b.subtitle, cta: b.cta_label, link: b.link_url || "#request", image: safeImg(b.image_url), theme: b.theme || "gold", effect: b.effect || "", fixed: !!b.effect }));
  } catch (e) { /* the builder scenes still play */ }
  /* important days from Admin: today's banner is always part of the set */
  let TODAY = [];
  try {
    const f = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos", year: "numeric", month: "numeric", day: "numeric" }).formatToParts(new Date()), g = (t) => Number((f.find((x) => x.type === t) || {}).value);
    const r = await sb.from("hk_special_days").select("name,greeting,year").eq("month", g("month")).eq("day", g("day"));
    TODAY = (r.data || []).filter((d) => !d.year || d.year === g("year")).sort((a, b) => (b.greeting ? 1 : 0) - (a.greeting ? 1 : 0)).slice(0, 2).map((d) => d.greeting
      ? { scene: "key", theme: "gold", effect: "sparkle", eyebrow: d.name, title: d.greeting + " from SLI HomeKey", subtitle: "Wishing you and your family joy today. Your home build is in good hands.", cta: "Start my build", link: "#request", pinned: true }
      : { scene: "abroad", theme: "navy", effect: "float", eyebrow: "Today", title: d.name, subtitle: "SLI HomeKey marks the day with you. Build with confidence from wherever you are.", cta: "See how it works", link: "how-it-works.html", pinned: true });
  } catch (e) { /* normal banners still play */ }
  const POOL = STORY.concat(extra);
  const SLOT_MS = 30 * 60 * 1000, SET_SIZE = 6, CYCLE_SLOTS = 144; /* 144 half hours = 3 days */
  const THEMES = ["gold", "navy", "emerald", "royal", "wine", "sunset"];
  const EFFECTS = ["slide", "shine", "zoom", "float", "pulse", "tilt", "sparkle"];
  const ENTRIES = ["slide", "drop", "zoom", "flip", "wipe", "rise"];
  const LAYOUTS = ["classic", "split", "poster", "center"];
  const SKIES = [
    { n: "dawn", a: "#5e7fb8", b: "#ffd2a1", sun: "#ffb774", glow: ".5", night: false },
    { n: "noon", a: "#4fa8f0", b: "#e3f3ff", sun: "#fff3c4", glow: ".35", night: false },
    { n: "golden", a: "#e89a4c", b: "#ffe2a8", sun: "#ffd27a", glow: ".7", night: false },
    { n: "dusk", a: "#46306e", b: "#f08a5d", sun: "#ffc08a", glow: ".5", night: false },
    { n: "night", a: "#070f2c", b: "#1a3470", sun: "#eef3ff", glow: ".2", night: true },
    { n: "overcast", a: "#8c9aa8", b: "#d7dde3", sun: "#f3f5f7", glow: ".15", night: false }
  ];
  const FEATURES = ["plain", "ribbon", "frame", "glow", "stripe", "badge"];
  /* 4 layouts x 6 skies x 6 themes = 144 unique designs: one per half hour for 3 days.
     Each new 3 day cycle shuffles the deck again, so the order is new but never repeats inside a cycle. */
  const DECK = []; LAYOUTS.forEach((l) => SKIES.forEach((k) => THEMES.forEach((t) => DECK.push({ layout: l, sky: k, theme: t }))));
  const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const shuffle = (arr, R) => { const a = arr.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const slotNow = () => Math.floor(Date.now() / SLOT_MS);
  const cycleOf = (slot) => Math.floor(slot / CYCLE_SLOTS);
  /* every visitor sees the same design in the same half hour */
  const pickSet = (slot) => {
    const cyc = cycleOf(slot), idx = ((slot % CYCLE_SLOTS) + CYCLE_SLOTS) % CYCLE_SLOTS;
    const design = shuffle(DECK, rng(cyc * 104729 + 17))[idx];
    const R = rng(slot * 7919 + 13), feat = FEATURES[Math.floor(R() * FEATURES.length)];
    SKYP = design.sky;
    /* no repeats inside a set: every banner gets its own scene, its own effect and its own entrance */
    const seen = {}, pool = [], rest = [];
    shuffle(POOL, R).forEach((r) => { const k = r.scene || ("img" + pool.length + rest.length); if (!seen[k]) { seen[k] = 1; pool.push(r); } else rest.push(r); });
    const picked = TODAY.concat(pool.concat(rest).filter((r) => !(TODAY.length && r.scene && TODAY.some((t) => t.scene === r.scene)))).slice(0, Math.min(SET_SIZE, POOL.length + TODAY.length));
    const taken = picked.filter((r) => r.fixed).map((r) => r.effect), fx = shuffle(EFFECTS.filter((e) => taken.indexOf(e) < 0), R), en = shuffle(ENTRIES, R);
    let fi = 0;
    return picked.map((r, i) => Object.assign({}, r, {
      effect: r.fixed ? r.effect : fx[fi++ % fx.length],
      entry: en[i % en.length],
      theme: r.scene ? design.theme : r.theme,
      layout: design.layout, sky: design.sky.n, feat
    }));
  };

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ORIGIN = { t: "50% 0%", c: "50% 50%", b: "50% 100%", l: "0% 50%" };
  /* real tools: a hammer is lifted slowly, falls fast, strikes and rebounds; a pendulum swings and settles */
  const HAM = [{ transform: "rotate(0)", easing: "cubic-bezier(0,.55,.45,1)" }, { transform: "rotate(-48deg)", offset: .55, easing: "cubic-bezier(.55,0,1,.45)" }, { transform: "rotate(7deg)", offset: .66 }, { transform: "rotate(-8deg)", offset: .72, easing: "ease-out" }, { transform: "rotate(0)", offset: .8 }, { transform: "rotate(0)" }];
  const LOOPS = {
    swing: [[{ transform: "rotate(-24deg)", easing: "ease-in-out" }, { transform: "rotate(24deg)", easing: "ease-in-out" }], { duration: 1500 }],
    hammer: [HAM, { duration: 1500, direction: "normal", easing: "linear" }],
    wave: [[{ transform: "rotate(-10deg)", easing: "ease-in-out" }, { transform: "rotate(14deg)", easing: "ease-in-out" }], { duration: 1100 }],
    bob: [[{ transform: "translateY(0)", easing: "ease-in-out" }, { transform: "translateY(-3px)", easing: "ease-in-out" }], { duration: 1300 }],
    push: [[{ transform: "translateX(-14px)", easing: "ease-in-out" }, { transform: "translateX(12px)", easing: "ease-in-out" }], { duration: 2600 }],
    roll: [[{ transform: "translateY(-8px)", easing: "ease-in-out" }, { transform: "translateY(8px)", easing: "ease-in-out" }], { duration: 1800 }],
    twinkle: [[{ transform: "scale(.94)", opacity: .75, easing: "ease-in-out" }, { transform: "scale(1.06)", opacity: 1, easing: "ease-in-out" }], { duration: 2400 }],
    grow: [[{ transform: "scaleX(.15)", easing: "cubic-bezier(.3,.6,.3,1)" }, { transform: "scaleX(1)" }], { duration: 4200 }]
  };
  const ENTER = {
    slide: [{ transform: "translateX(60px)", opacity: 0 }, { transform: "none", opacity: 1 }],
    drop: [{ transform: "translateY(-50px)", opacity: 0, easing: "cubic-bezier(.55,0,1,.45)" }, { transform: "none", opacity: 1 }],
    zoom: [{ transform: "scale(.88)", opacity: 0 }, { transform: "none", opacity: 1 }],
    flip: [{ transform: "translateX(-40px)", opacity: 0 }, { transform: "none", opacity: 1 }],
    wipe: [{ clipPath: "inset(0 100% 0 0)" }, { clipPath: "inset(0 0 0 0)" }],
    rise: [{ transform: "translateY(60px)", opacity: 0 }, { transform: "none", opacity: 1 }]
  };

  let slides = [], cur = -1, timer = null, left = 5800, t0 = 0, held = 0, loops = [], mountedSlot = -1;
  const DUR = 5800;
  dots.style.setProperty("--dur", DUR / 1000 + "s");

  const mount = (rows) => {
    clearTimeout(timer); loops.forEach((a) => { try { a.cancel(); } catch (e) {} }); loops = [];
    const keep = (a) => { if (a) loops.push(a); return a; };
    stage.innerHTML = rows.map((r) => {
      const art = r.image ? `<div class="hs-art photo"><img src="${esc(r.image)}" alt="" decoding="async" loading="lazy"></div>` : `<div class="hs-art">${SCENES[r.scene] ? SCENES[r.scene]() : '<img src="assets/brand.png" alt="">'}</div>`;
      return `<a class="hs hs-${esc(r.theme)} lay-${esc(r.layout)} ft-${esc(r.feat)} sky-${esc(r.sky)}" href="${esc(safeUrl(r.link))}" data-fx="${esc(r.effect)}" data-in="${esc(r.entry)}"><span class="hs-fx" aria-hidden="true"></span>
      <img class="hs-logo" src="assets/brand.png" alt="SLI HomeKey" width="44" height="44">
      <div class="hs-txt"><small>${esc(r.eyebrow || "")}</small><h3>${esc(r.title)}</h3>${r.subtitle ? `<p>${esc(r.subtitle)}</p>` : ""}${r.cta ? `<span class="hs-cta">${esc(r.cta)}</span>` : ""}</div>${art}</a>`;
    }).join("");
    dots.innerHTML = rows.map((_, i) => `<button type="button" aria-label="Banner ${i + 1}" data-i="${i}"></button>`).join("");
    box.hidden = false;
    $$("[data-sw]", stage).forEach((el) => { const q = el.dataset.sw.split(","); keep(A(el, [{ transform: `rotate(${q[0]}deg)` }, { transform: `rotate(${q[1]}deg)` }], { duration: Number(q[2]), iterations: Infinity, direction: "alternate", easing: "ease-in-out" })); });
    $$("[data-an]", stage).forEach((el) => {
      const t = el.dataset.an; el.style.transformBox = "fill-box"; el.style.transformOrigin = ORIGIN[el.dataset.o || "c"];
      if (LOOPS[t]) keep(A(el, LOOPS[t][0], Object.assign({ iterations: Infinity, direction: t === "hammer" ? "normal" : "alternate" }, LOOPS[t][1])));
      if (t === "spin") keep(A(el, [{ transform: "rotate(0)" }, { transform: "rotate(360deg)" }], { duration: 3200, iterations: Infinity, easing: "linear" }));
      if (t === "fly") keep(A(el, [{ transform: "translateX(0)" }, { transform: "translateX(360px)" }], { duration: 6500, iterations: Infinity, easing: "linear" }));
      if (t === "pop") keep(A(el, [{ opacity: 0, offset: 0 }, { opacity: 1, offset: .12 }, { opacity: 1, offset: .85 }, { opacity: 0, offset: 1 }], { duration: 5200, delay: Number(el.dataset.d || 0), iterations: Infinity }));
    });
    $$(".lay-poster svg, .lay-center svg", stage).forEach((v) => v.setAttribute("preserveAspectRatio", "xMidYMid slice"));
    slides = $$(".hs", stage);
    slides.forEach((el) => {
      const fx = el.dataset.fx, art = $(".hs-art", el), cta = $(".hs-cta", el), band = $(".hs-fx", el);
      if (fx === "shine") { band.classList.add("shine"); keep(A(band, [{ transform: "translateX(-140%) skewX(-18deg)" }, { transform: "translateX(260%) skewX(-18deg)" }], { duration: 2800, iterations: Infinity, easing: "ease-in-out" })); }
      if (fx === "zoom") keep(A(art, [{ transform: "scale(1)" }, { transform: "scale(1.06)" }], { duration: 7000, iterations: Infinity, direction: "alternate", easing: "ease-in-out" }));
      if (fx === "float") keep(A(art, [{ transform: "translateY(0)" }, { transform: "translateY(-5px)" }], { duration: 3600, iterations: Infinity, direction: "alternate", easing: "ease-in-out" }));
      if (fx === "pulse" && cta) keep(A(cta, [{ transform: "scale(1)", boxShadow: "0 0 0 0 rgba(255,255,255,.55)" }, { transform: "scale(1.04)", boxShadow: "0 0 0 10px rgba(255,255,255,0)" }], { duration: 2400, iterations: Infinity, easing: "ease-out" }));
      if (fx === "tilt") keep(A(art, [{ transform: "translateX(-5px)" }, { transform: "translateX(5px)" }], { duration: 5200, iterations: Infinity, direction: "alternate", easing: "ease-in-out" }));
      if (fx === "sparkle") for (let k = 0; k < 16; k++) {
        /* dust in a shaft of light: tiny motes that drift up slowly and fade */
        const sp = document.createElement("i"); sp.className = "spk"; const x = Math.random() * 100, y = 40 + Math.random() * 60; sp.style.left = x + "%"; sp.style.top = y + "%"; band.appendChild(sp);
        keep(A(sp, [{ opacity: 0, transform: "translate(0,0)" }, { opacity: .8, offset: .25 }, { opacity: 0, transform: "translate(" + (Math.random() * 30 - 15) + "px," + -(40 + Math.random() * 50) + "px)" }], { duration: 5000 + Math.random() * 4000, delay: Math.random() * 5000, iterations: Infinity, easing: "ease-out" }));
      }
    });
    cur = -1; show(0); arm_(DUR);
  };

  const show = (i) => {
    i = (i + slides.length) % slides.length;
    if (i === cur) return;
    const prev = slides[cur], el = slides[i]; cur = i;
    slides.forEach((s, k) => { s.classList.toggle("on", k === i); s.tabIndex = k === i ? 0 : -1; s.setAttribute("aria-hidden", k === i ? "false" : "true"); });
    $$("button", dots).forEach((b, k) => b.classList.toggle("on", k === i));
    A(el, [{ opacity: 0, transform: "scale(1.03)" }, { opacity: 1, transform: "scale(1)" }], { duration: 600, easing: "ease-out" });
    if (prev) A(prev, [{ opacity: 1 }, { opacity: 0 }], { duration: 400 });
    /* a different way in each time: the picture arrives one way, the words another */
    const kind = el.dataset.in === "slide" || !ENTER[el.dataset.in] ? ENTRIES[Math.floor(Math.random() * ENTRIES.length)] : el.dataset.in;
    A($(".hs-art", el), ENTER[kind], { duration: 750, easing: "cubic-bezier(.22,.61,.36,1)" });
    $$(".hs-txt > *", el).forEach((t, k) => A(t, [{ transform: "translateX(-40px)", opacity: 0 }, { transform: "none", opacity: 1 }], { duration: 600, delay: k * 120, fill: "backwards", easing: "ease-out" }));
  };
  const arm_ = (ms) => { clearTimeout(timer); left = ms; t0 = Date.now(); timer = setTimeout(tick, ms); };
  const tick = () => { if (document.hidden || held) { arm_(600); return; } show(cur + 1); arm_(DUR); };
  const go = (i) => { show(i); if (!held) arm_(DUR); else left = DUR; };
  const hold = () => { if (held++) return; clearTimeout(timer); left = Math.max(300, left - (Date.now() - t0)); dots.classList.add("paused"); };
  const free = () => { held = Math.max(0, held - 1); if (held) return; dots.classList.remove("paused"); arm_(left); };
  stage.addEventListener("mouseenter", hold); stage.addEventListener("mouseleave", free);
  stage.addEventListener("focusin", hold); stage.addEventListener("focusout", free);
  dots.onclick = (e) => { const b = e.target.closest("button[data-i]"); if (b) go(Number(b.dataset.i)); };
  let sx = 0, sy = 0, sw = false, moved = false;
  stage.addEventListener("pointerdown", (e) => { sx = e.clientX; sy = e.clientY; sw = true; moved = false; if (e.pointerType === "touch") hold(); });
  stage.addEventListener("pointermove", (e) => { if (sw && Math.abs(e.clientX - sx) > 12) moved = true; });
  stage.addEventListener("pointerup", (e) => {
    if (!sw) return; sw = false;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.3) go(cur + (dx < 0 ? 1 : -1));
    if (e.pointerType === "touch") free();
  });
  stage.addEventListener("pointercancel", (e) => { sw = false; if (e.pointerType === "touch") free(); });
  stage.addEventListener("click", (e) => { if (moved) { e.preventDefault(); moved = false; } }, true);
  stage.setAttribute("role", "region"); stage.setAttribute("aria-roledescription", "carousel"); stage.setAttribute("aria-label", "How we build your home");
  stage.addEventListener("keydown", (e) => { if (e.key === "ArrowRight") { go(cur + 1); e.preventDefault(); } if (e.key === "ArrowLeft") { go(cur - 1); e.preventDefault(); } });
  document.addEventListener("keydown", (e) => { if (e.target.closest && e.target.closest("input,textarea,select")) return; if (e.altKey && e.key === "ArrowRight") go(cur + 1); if (e.altKey && e.key === "ArrowLeft") go(cur - 1); });

  /* a new set every 30 minutes, even if the page stays open */
  const refresh = () => { const sl = slotNow(); if (sl === mountedSlot) return; mountedSlot = sl; mount(pickSet(sl)); };
  refresh(); setInterval(refresh, 20000);
  window.hkBannerSet = () => ({ slot: mountedSlot, cycle: cycleOf(mountedSlot), layout: slides[0] && slides[0].className, nextChangeInMin: Math.ceil(((mountedSlot + 1) * SLOT_MS - Date.now()) / 60000), titles: slides.map((s) => $("h3", s).textContent) });

  /* sticks under the header, shrinks to a slim strip once you scroll */
  const onScroll = () => { const c = window.scrollY > 320; if (box.classList.contains("compact") !== c) box.classList.toggle("compact", c); };
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
})();
