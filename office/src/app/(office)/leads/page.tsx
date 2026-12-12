import { requireStaff } from "@/lib/auth";
import { formatNyDateTime } from "@/lib/time";
import { revalidatePath } from "next/cache";
import { PageHeader, Card, Empty } from "@/components/ui";
import { z } from "zod";

const statuses = ["new","contacted","scheduled","closed"] as const;
async function setStatus(form:FormData) {
  "use server";
  const {supabase}=await requireStaff();
  const status=z.enum(statuses).parse(form.get("status"));
  const id=z.uuid().parse(form.get("id"));
  const {error}=await supabase.from("visit_leads").update({status}).eq("id",id)
    .eq("updated_at",String(form.get("version"))).select("id").single();
  if (error) throw new Error("Could not update. Refresh and check for changes.");
  revalidatePath("/leads");
}

export default async function Leads({searchParams}:{searchParams:Promise<{status?:string,page?:string}>}) {
  const {supabase}=await requireStaff();
  const params=await searchParams;
  const status=z.enum(statuses).catch("new").parse(params.status);
  const page=z.coerce.number().int().min(1).max(100000).catch(1).parse(params.page);
  const {data,error}=await supabase.from("visit_leads").select("*,lead_notifications(state)")
    .eq("status",status).order("created_at",{ascending:false}).range((page-1)*25,page*25);
  return <>
    <PageHeader title="Visit requests" subtitle="Verify the owner before creating a client. Changing status does not book a visit or send a message."/>
    <nav className="mb-5 flex flex-wrap gap-4">{statuses.map(s=><a className="underline capitalize" aria-current={s===status?"page":undefined} key={s} href={"/leads?status="+s}>{s}</a>)}</nav>
    {error ? <p role="alert">Requests unavailable. Check the Office connection and migrations.</p> :
      data.length===0 ? <Empty>No requests in this view.</Empty> : data.slice(0,25).map(row =>
      <Card key={row.id} title={row.name}>
        <p>{formatNyDateTime(row.created_at)} · {row.species} · {row.service}</p>
        <p className="break-all">{row.method} · {row.contact}</p>
        <p className="whitespace-pre-wrap break-words">{row.timing} {row.message}</p>
        <p className="my-2 text-sm">Source: {row.source || row.utm || "unspecified"} · Staff alert: {row.lead_notifications?.state ?? "unknown"}</p>
        <form action={setStatus} className="flex gap-4">
          <input type="hidden" name="id" value={row.id}/><input type="hidden" name="version" value={row.updated_at}/>
          <select className="rounded border p-2" aria-label={"Status for "+row.name} name="status" defaultValue={row.status}>
            {statuses.map(s=><option key={s}>{s}</option>)}
          </select><button className="rounded bg-brand-700 p-3 text-white">Save</button>
        </form>
      </Card>)}
    {page>1 && <a href={"/leads?status="+status+"&page="+(page-1)}>Previous </a>}
    {data && data.length>25 && <a href={"/leads?status="+status+"&page="+(page+1)}>Next</a>}
  </>;
}
