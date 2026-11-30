// Public (browser-safe) Supabase settings. Security comes from Row Level Security in the database.
window.HK = {
  SUPABASE_URL: "https://sqfdjvwpnjpymyubnuwx.supabase.co",
  SUPABASE_KEY: "sb_publishable_Q_Ysgcir3JQuVzsqL6BT_w_NJUC9jBC",
  BRAND: "SLI HomeKey",
  WHATSAPP: "2349063650986", // used for the floating WhatsApp button (digits only, with country code)
  PHASES: [
    { key: "pre-build", label: "Pre-build", blurb: "Plans, soil tests, approvals, site ready" },
    { key: "structure", label: "Structure", blurb: "Foundation, walls and roof" },
    { key: "services", label: "Services", blurb: "Power, water, drainage, solar" },
    { key: "finishing", label: "Finishing", blurb: "Plaster, tiles, paint, doors" },
    { key: "furniture", label: "Furniture", blurb: "Furnish and equip the home" },
    { key: "exterior", label: "Fence & Outside", blurb: "Fence, gate, paving, security" },
    { key: "handover", label: "Handover", blurb: "Clean, inspect, get your key" }
  ]
};
