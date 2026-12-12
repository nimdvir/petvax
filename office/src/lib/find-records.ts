"use server";
import { requireStaff } from "@/lib/auth";
import { searchSafe } from "@/lib/fd";

type Results = { hits: { href: string; label: string }[]; message: string };

// A form action keeps search terms out of page URLs and browser history.
export async function findRecords(_previous: Results, form: FormData): Promise<Results> {
  const { supabase } = await requireStaff();
  const term = String(form.get("term") ?? "").trim().slice(0,80);
  const q = searchSafe(term).replace(/[_\\]/g," ").trim();
  if (q.length < 2) return {hits:[],message:"Enter at least two letters or digits."};
  const digits = term.replace(/\D/g,"");
  const parts = q.split(/\s+/);
  let clients = supabase.from("owners").select("id,first_name,last_name").is("merged_into_id",null);
  if (term.includes("@")) clients=clients.eq("email_normalized",term.toLowerCase());
  else if (digits.length>=3 && /^[+()\d .-]+$/.test(term)) clients=clients.like("phone_digits","%"+digits+"%");
  else {
    const names = ["first_name.ilike.*"+q+"*","last_name.ilike.*"+q+"*"];
    if (parts.length===2) names.push("and(first_name.ilike.*"+parts[0]+"*,last_name.ilike.*"+parts[1]+"*)");
    clients=clients.or(names.join(","));
  }
  const [owners,pets,certs] = await Promise.all([
    clients.order("last_name").limit(6),
    supabase.from("pets").select("id,name,species").ilike("name","%"+q+"%").order("name").limit(6),
    supabase.from("certificates").select("id,certificate_number,status").ilike("certificate_number","%"+q+"%").limit(6),
  ]);
  if (owners.error || pets.error || certs.error) return {hits:[],message:"Records unavailable. Try again."};
  const hits = [
    ...owners.data.map(o=>({href:"/clients/"+o.id,label:"Client · "+o.first_name+" "+o.last_name})),
    ...pets.data.map(p=>({href:"/pets/"+p.id,label:"Pet · "+p.name+" · "+p.species})),
    ...certs.data.map(c=>({href:"/certificates/"+c.id,label:"Certificate · "+c.certificate_number+" · "+c.status})),
  ];
  return {hits,message:hits.length ? "Showing up to six matches per category." : "No matching records."};
}
