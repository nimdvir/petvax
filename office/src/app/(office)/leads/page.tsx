import { requireStaff } from "@/lib/auth";
import { formatNyDateTime } from "@/lib/time";
import { revalidatePath } from "next/cache";
import { PageHeader, Card, Empty, Flash } from "@/components/ui";
import { redirect } from "next/navigation";
import { msg } from "@/lib/fd";
import { SubmitButton } from "@/components/submit-button";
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

async function matchVisit(form: FormData) {
  "use server";
  const { supabase } = await requireStaff();
  const id = z.uuid().parse(form.get("id"));
  const back = "/leads?status=" + z.enum(statuses).parse(form.get("status"));
  let appointment_id: string | null = null;
  if (form.get("unlink") !== "yes") {
    const input = String(form.get("appointment")).trim().split(/[?#]/)[0];
    const parsed = z.uuid().safeParse(input.replace(/^https:\/\/office\.petvax\.org\/appointments\//, ""));
    if (!parsed.success || form.get("verified") !== "yes") {
      redirect(msg(back, "error", "Check the appointment link and verify the client first."));
    }
    appointment_id = parsed.data;
  }
  const { error } = await supabase.from("visit_leads").update({ appointment_id })
    .eq("id", id).eq("updated_at", String(form.get("version"))).select("id").single();
  if (error) redirect(msg(back, "error", "Check the visit, refresh the request and make sure it isn’t linked elsewhere."));
  revalidatePath("/leads");
  redirect(msg(back, "ok", appointment_id ? "Appointment linked." : "Link removed. Appointment unchanged."));
}

export default async function Leads({searchParams}:{searchParams:Promise<Record<string,string>>}) {
  const {supabase}=await requireStaff();
  const params=await searchParams;
  const status=z.enum(statuses).catch("new").parse(params.status);
  const page=z.coerce.number().int().min(1).max(100000).catch(1).parse(params.page);
  const outcomes = await supabase.from("request_outcomes").select("*").order("requests",{ascending:false});
  const failed=params.alerts==="failed";
  const filter=failed ? "alerts=failed" : "status="+status;
  const query=supabase.from("visit_leads").select("*,lead_notifications(state)");
  const {data,error}=await (failed ? query.eq("lead_notifications.state","failed").not("lead_notifications","is",null)
    : query.eq("status",status)).order("created_at",{ascending:false}).range((page-1)*25,page*25);
  return <>
    <PageHeader title="Visit requests" subtitle="Verify the owner before creating a client. Changing status does not book a visit or send a message."/>
    <Flash params={params} />
    <details className="mb-5 rounded-xl border border-gray-200 bg-white p-4">
      <summary className="cursor-pointer font-semibold">Request outcomes · past 90 days</summary>
      <p className="my-3 text-sm">All website requests by source. The client’s answer takes priority over the campaign tag. Only linked appointments count toward confirmed or completed totals. Each appointment has one current status.</p>
      {outcomes.error ? <p role="alert">Metrics unavailable.</p> : !outcomes.data.length ? <p>No recorded requests in this period.</p> :
        <div className="overflow-x-auto"><table className="w-full text-left text-sm">
          <caption className="sr-only">Website requests and current appointment outcomes by channel</caption>
          <thead><tr>{["Source","Requests","Linked","Confirmed","Completed"].map(label=><th scope="col" className="p-2" key={label}>{label}</th>)}</tr></thead>
          <tbody>{outcomes.data.map(r=><tr key={r.channel} className="border-t">
            <th scope="row" className="p-2">{r.channel}</th>
            {[r.requests,r.linked,r.confirmed,r.completed].map((n,i)=><td className="p-2" key={i}>{n}</td>)}
          </tr>)}</tbody>
        </table></div>}
    </details>
    <nav className="mb-5 flex flex-wrap gap-4">{statuses.map(s=><a className="underline capitalize" aria-current={!failed && s===status?"page":undefined} key={s} href={"/leads?status="+s}>{s}</a>)}<a className="underline" aria-current={failed?"page":undefined} href="/leads?alerts=failed">Failed alerts</a></nav>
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
          </select><SubmitButton>Save</SubmitButton>
        </form>
        <details className="mt-3">
          <summary className="cursor-pointer py-2">{row.appointment_id ? "Linked appointment" : "Link an existing appointment"}</summary>
          <form action={matchVisit} className="grid justify-items-start gap-3">
            <input type="hidden" name="id" value={row.id}/><input type="hidden" name="version" value={row.updated_at}/>
            <input type="hidden" name="status" value={row.status}/>
            {row.appointment_id ? <>
              <a className="underline" href={"/appointments/"+row.appointment_id}>Open appointment</a>
              <input type="hidden" name="unlink" value="yes"/>
              <SubmitButton variant="secondary">Remove link only</SubmitButton>
            </> : <>
              <label className="w-full">Office appointment URL or ID<input className="block w-full rounded border p-2" name="appointment" required maxLength={256}/></label>
              <label><input type="checkbox" name="verified" required value="yes"/> I checked the client and visit against this request.</label>
              <SubmitButton variant="secondary">Link appointment</SubmitButton>
            </>}
          </form>
        </details>
      </Card>)}
    {page>1 && <a href={"/leads?"+filter+"&page="+(page-1)}>Previous </a>}
    {data && data.length>25 && <a href={"/leads?"+filter+"&page="+(page+1)}>Next</a>}
  </>;
}
