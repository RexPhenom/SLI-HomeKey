# Single source of truth for crafts and building types (used by SQL and art generation)
CRAFTS = [
 # slug, name, phase, icon, description (None = keep existing description)
 ("land-surveyor","Land Surveyor","pre-build","📐",None),
 ("architect-draughtsman","Architect & Draughtsman","pre-build","✏️",None),
 ("structural-engineer","Structural Engineer","pre-build","🏗️",None),
 ("soil-tester","Soil Tester","pre-build","🧪",None),
 ("quantity-surveyor","Quantity Surveyor","pre-build","📊","Measures every material and cost so your budget is clear before any work begins."),
 ("approvals-agent","Approvals Agent","pre-build","📋",None),
 ("site-clearer","Site Clearer","pre-build","🚜",None),
 ("termite-treatment-specialist","Termite Treatment Specialist","pre-build","🐜","Treats the soil and foundation against termites before the concrete is poured."),
 ("site-foreman","Site Foreman","pre-build","👷","Runs the site every day, supervises the workers and reports progress to SLI HomeKey."),
 ("excavator","Excavator","structure","⛏️",None),
 ("iron-bender","Iron Bender","structure","🔩",None),
 ("formwork-carpenter","Formwork Carpenter","structure","🪚",None),
 ("concretor","Concretor","structure","🏗️",None),
 ("block-layer","Block Layer","structure","🧱",None),
 ("staircase-builder","Staircase Builder","structure","🪜","Builds strong concrete or steel stairs for storey buildings, duplexes and mansions."),
 ("roofing-carpenter","Roofing Carpenter","structure","🏠",None),
 ("roofing-sheet-installer","Roofing Sheet Installer","structure","🏘️",None),
 ("waterproofing-specialist","Waterproofing Specialist","structure","💦","Seals roofs, slabs, tanks and wet areas so water never gets into your home."),
 ("gutter-fascia-installer","Gutter & Fascia Installer","structure","🌧️","Fits gutters, fascia boards and downpipes to carry rain water away from the walls."),
 ("electrician","Electrician","services","⚡",None),
 ("plumber","Plumber","services","🚰",None),
 ("borehole-driller","Borehole Driller","services","💧",None),
 ("septic-tank-builder","Septic Tank Builder","services","🕳️",None),
 ("solar-installer","Solar Installer","services","☀️",None),
 ("generator-inverter-installer","Generator & Inverter Installer","services","🔋","Sets up the generator house, inverter and battery backup so power never stops."),
 ("elevator-installer","Elevator Installer","services","🛗","Installs, tests and certifies lifts for mansions, flats and multi storey buildings."),
 ("smart-home-installer","Smart Home Installer","services","📡","Installs intercom, smart locks, lighting control and network cabling."),
 ("fire-safety-installer","Fire Safety Installer","services","🧯","Fits smoke alarms, extinguishers and escape signs to keep the building safe."),
 ("plasterer","Plasterer","finishing","🪣",None),
 ("pop-ceiling-installer","POP & Ceiling Installer","finishing","🏛️",None),
 ("screeder","Screeder","finishing","📏",None),
 ("tiler","Tiler","finishing","🔲",None),
 ("stone-marble-installer","Stone & Marble Installer","finishing","🪨","Installs granite, marble and stone cladding on floors, walls, stairs and worktops."),
 ("painter","Painter","finishing","🎨",None),
 ("door-window-fitter","Door & Window Fitter","finishing","🚪",None),
 ("welder","Welder","finishing","🔥",None),
 ("balcony-railing-fabricator","Balcony & Railing Fabricator","finishing","🛡️","Makes balcony, staircase and terrace railings in steel, iron or stainless steel."),
 ("glazier","Glazier","finishing","🪟",None),
 ("kitchen-cabinet-maker","Kitchen Cabinet Maker","finishing","🍳",None),
 ("bathroom-fitter","Bathroom Fitter","finishing","🛁",None),
 ("locksmith","Locksmith","finishing","🔑",None),
 ("interior-designer","Interior Designer","finishing","🖼️","Plans colours, layouts and fittings so the home looks finished and feels right."),
 ("furniture-carpenter","Furniture Carpenter","furniture","🪑",None),
 ("wardrobe-maker","Wardrobe & Closet Maker","furniture","👗","Builds fitted wardrobes and closets sized exactly to your rooms."),
 ("upholsterer","Upholsterer","furniture","🛋️",None),
 ("curtain-blind-maker","Curtain & Blind Maker","furniture","🧵",None),
 ("ac-installer","AC Installer","furniture","❄️",None),
 ("appliance-supplier","Appliance Supplier","furniture","📺",None),
 ("fence-builder","Fence Builder","exterior","🚧",None),
 ("gate-welder","Gate Welder","exterior","⛩️",None),
 ("gatehouse-builder","Gatehouse Builder","exterior","🛖","Builds the security gatehouse and generator house at the entrance of your compound."),
 ("interlock-paver","Interlock Paver","exterior","🟫",None),
 ("landscaper","Landscaper","exterior","🌳",None),
 ("swimming-pool-builder","Swimming Pool Builder","exterior","🏊","Designs and builds pools with tiling, pumps and filtration for mansions and estates."),
 ("drainage-worker","Drainage Worker","exterior","🌊",None),
 ("cctv-security-installer","CCTV & Security Installer","exterior","📹",None),
 ("cleaner","Cleaner","handover","🧹",None),
 ("snagging-inspector","Snagging Inspector","handover","🔍",None),
]
ALL=[c[0] for c in CRAFTS]
OPTIONAL={"staircase-builder","elevator-installer","balcony-railing-fabricator","swimming-pool-builder","gatehouse-builder","smart-home-installer","fire-safety-installer","stone-marble-installer","interior-designer"}
core=[s for s in ALL if s not in OPTIONAL]
story=core+["staircase-builder","balcony-railing-fabricator"]
duplex=story+["interior-designer","stone-marble-installer","smart-home-installer","gatehouse-builder"]
FURN={"furniture-carpenter","wardrobe-maker","upholsterer","curtain-blind-maker","appliance-supplier","kitchen-cabinet-maker"}
flats=[s for s in core if s not in FURN]+["staircase-builder","balcony-railing-fabricator","fire-safety-installer","elevator-installer","gatehouse-builder","stone-marble-installer"]
commercial=[s for s in core if s not in {"wardrobe-maker","upholsterer","curtain-blind-maker","appliance-supplier","kitchen-cabinet-maker","septic-tank-builder"}]+["staircase-builder","elevator-installer","fire-safety-installer","smart-home-installer","gatehouse-builder","stone-marble-installer","septic-tank-builder"]
fence=["land-surveyor","quantity-surveyor","site-clearer","site-foreman","excavator","iron-bender","formwork-carpenter","concretor","block-layer","plasterer","painter","welder","electrician","fence-builder","gate-welder","gatehouse-builder","interlock-paver","landscaper","drainage-worker","cctv-security-installer","cleaner","snagging-inspector"]
BUILDINGS = [
 # slug, name, floors, description, crafts
 ("bungalow","Bungalow","1 floor","A comfortable single floor home with every room on one level. Simple to build, easy to maintain and perfect for families who want no stairs.",core),
 ("story-building","Story Building","2 or more floors","A multi floor family home with a staircase and balconies. Makes the most of your plot by building upward.",story),
 ("duplex","Duplex","2 floors","A modern two floor home with a grand staircase, upstairs bedrooms and optional smart home features and a gatehouse.",duplex),
 ("mansion","Mansion","2 to 3 floors","A luxury home with every craft included: elevator, swimming pool, smart home, fire safety, stone finishes and a gatehouse.",ALL),
 ("block-of-flats","Block of Flats","3 or more floors","A rental or family apartment block with stairs, lift, fire safety and balconies. Built to earn income.",flats),
 ("terrace-houses","Terrace Houses","2 floors, row of units","A row of matching homes sharing walls. A cost effective way to build several family homes or sell them.",story+["gatehouse-builder"]),
 ("commercial-building","Commercial Building","1 to 4 floors","Shops, offices or a plaza with strong floors, lift, fire safety, CCTV and generator backup.",commercial),
 ("fence-and-gate","Fence & Gate Only","Perimeter works","Secure your plot first with a block fence, gate, gatehouse, paving, drainage and CCTV.",fence),
]
