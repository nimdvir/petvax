import { after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { leadSchema, processLeadNotice } from "@/lib/leads";

const origin = "https://www.petvax.org";
const headers = { "Access-Control-Allow-Origin": origin, "Cache-Control":"no-store", "Vary":"Origin" };
const reject = (status:number) => Response.json({ok:false}, { status, headers });
export function OPTIONS(req: Request) {
  if (req.headers.get("origin") !== origin) return reject(403);
  return new Response(null, {status:204, headers:{...headers, "Access-Control-Allow-Methods":"POST", "Access-Control-Allow-Headers":"Content-Type"}});
}
const attempts = new Map<string, number[]>();
function limited(ip: string) {
  const now=Date.now(), start=now-600_000;
  if (attempts.size >= 5000) {
    for (const [key,times] of attempts) if (times[times.length-1] < start) attempts.delete(key);
    if (attempts.size >= 5000 && !attempts.has(ip)) return true;
  }
  const previous=(attempts.get(ip) ?? []).filter(time => time>start);
  if (previous.length >= 8) return true;
  attempts.set(ip,[...previous,now]);
  return false;
}
export async function POST(req: Request) {
  if (req.headers.get("origin") !== origin) return reject(403);
  if (req.headers.get("content-type")?.split(";")[0] !== "application/json") return reject(415);
  if (limited(req.headers.get("x-real-ip") || "unknown")) return reject(429);
  const len = Number(req.headers.get("content-length"));
  if (!len || len > 8192 || !req.body) return reject(413);
  let parsed;
  try {
    const reader=req.body.getReader(), decoder=new TextDecoder();
    let size=0, raw="";
    while (true) {
      const {done,value}=await reader.read();
      if (done) break;
      size+=value.length;
      if (size>8192) { await reader.cancel(); return reject(413); }
      raw+=decoder.decode(value,{stream:true});
    }
    parsed=leadSchema.safeParse(JSON.parse(raw+decoder.decode()));
  } catch { return reject(400); }
  if (!parsed.success) return reject(422);
  if (process.env.LEAD_INTAKE_ENABLED !== "true") return reject(503);
  try {
    const db=createAdminClient();
    const {data,error}=await db.rpc("receive_visit_lead",{payload:parsed.data});
    if (error || typeof data!=="boolean") return reject(503);
    if (data) after(async()=>{await processLeadNotice(db);});
    return Response.json({ok:true,created:data},{status:data?201:200,headers});
  } catch {return reject(503);}
}
