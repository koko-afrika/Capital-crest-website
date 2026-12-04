export interface Env {
  DB: D1Database;
  ADMIN_TOKEN: string;
  ASSETS: Fetcher;
}
const json = (data: unknown, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" } });
const fail = (message: string, status = 400) => json({ error: message }, status);
function authorized(request: Request, env: Env) {
  const header = request.headers.get("Authorization") || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : new URL(request.url).searchParams.get("token");
  return Boolean(env.ADMIN_TOKEN && token && token === env.ADMIN_TOKEN);
}
const seed = {
  brand: "CAPITALCREST", tagline: "RISE. INVEST. THRIVE.", phone: "+234 000 000 0000",
  email: "hello@capitalcrestrealty.com", nav: ["Home","Properties","Developments","About","Contact"],
  heroEyebrow: "REAL ESTATE, REDEFINED", heroTitle: "A higher standard of living.",
  heroText: "Discover exceptional homes and prime land in Abuja’s most sought-after locations.",
  heroImage: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=2000&q=85",
  accent: "#c99a32", navy: "#102d50", font: "Cormorant Garamond", bodyFont: "DM Sans",
  aboutTitle: "Built on trust. Defined by excellence.",
  aboutText: "CapitalCrest Realty helps discerning buyers and investors secure exceptional property opportunities with confidence, clarity and care.",
  properties: [
    {id:"katampe",name:"The Elegant City",location:"Katampe Main, Abuja",type:"Luxury residences",image:"https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1200&q=85",price:"₦360,000,000",description:"600sqm · 4 Bedroom Luxury Town House"},
    {id:"kurudu",name:"New Dawn Estate",location:"Kurudu, Abuja",type:"Residential estate",image:"https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1200&q=85",price:"₦1,800,000",description:"180sqm · 3 Bedroom Terrace Duplex with BQ"},
    {id:"apo",name:"Crest View",location:"Apo Tafyi, Abuja",type:"Premium plots",image:"https://images.unsplash.com/photo-1600047509807-ba8f99d2cdde?auto=format&fit=crop&w=1200&q=85",price:"₦9,000,000",description:"180sqm · FCDA R of O"},
    {id:"guzape",name:"Crest View",location:"Apo-Guzape II, Abuja",type:"Luxury homes & land",image:"https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1200&q=85",price:"₦9,000,000",description:"180sqm · 3 Bedroom Terrace Duplex with BQ"}
  ],
  footerText:"Exceptional property. Enduring value.", office:"Puskin Mall, beside GTB, Jabi, Abuja"
};
async function bodyJson(request: Request) { try { return await request.json() as Record<string, any>; } catch { return {}; } }
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url), path = url.pathname, method = request.method;
    if (method === "OPTIONS") return new Response(null, {status:204,headers:{ "Access-Control-Allow-Origin":"*", "Access-Control-Allow-Methods":"GET,POST,PUT,DELETE,OPTIONS", "Access-Control-Allow-Headers":"Content-Type,Authorization" }});
    try {
      if (path === "/api/site" && method === "GET") {
        const row = await env.DB.prepare("SELECT value FROM settings WHERE key = 'site'").first<{value:string}>();
        return json({site: row ? JSON.parse(row.value) : seed});
      }
      if (path === "/api/admin/check" && method === "GET") return authorized(request,env) ? json({ok:true,role:"owner"}) : fail("Administrator access required",401);
      if (!authorized(request,env)) return fail("Administrator access required",401);
      if (path === "/api/site" && method === "PUT") {
        const b = await bodyJson(request); if (!b.site || !Array.isArray(b.site.properties)) return fail("Invalid website content");
        await env.DB.prepare("INSERT INTO settings (key,value) VALUES ('site',?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").bind(JSON.stringify(b.site)).run();
        return json({ok:true});
      }
      if (path === "/api/leads" && method === "POST") {
        const b = await bodyJson(request); if (!b.name || !b.email) return fail("Name and email are required");
        await env.DB.prepare("INSERT INTO leads (name,email,phone,message,created_at,status) VALUES (?,?,?,?,?,?)").bind(String(b.name),String(b.email),String(b.phone||""),String(b.message||""),new Date().toISOString(),"new").run();
        return json({ok:true});
      }
      if (path === "/api/leads" && method === "GET") {
        const {results} = await env.DB.prepare("SELECT id,name,email,phone,message,created_at AS createdAt,status FROM leads ORDER BY id DESC LIMIT 100").all();
        return json({items:results});
      }
      if (path.startsWith("/api/files")) return fail("File uploads require an external storage service. This feature is temporarily disabled on the no-card setup.",501);
      return path.startsWith("/api/") ? fail("Not found",404) : env.ASSETS.fetch(request);
    } catch (error) { return fail(error instanceof Error ? error.message : "Server error",500); }
  }
};
