import { z } from "zod";
import { getApiStaff } from "@/lib/auth";
import { buildCertificateDraft, finalizeSnapshot } from "@/lib/certificates/data";
import { renderCertificatePdf } from "@/lib/certificates/pdf";

// Render the selected records without reserving a number, loading a signature or writing a file.
export async function POST(req: Request) {
  if (req.headers.get("origin") !== new URL(req.url).origin) return new Response(null,{status:403});
  const staff=await getApiStaff();
  if (staff?.profile?.role!=="vet") return new Response(null,{status:403});
  const size=Number(req.headers.get("content-length"));
  if (!size || size>16384) return new Response(null,{status:413});
  const form=await req.formData().catch(()=>null);
  const ids=z.array(z.uuid()).min(1).max(50).safeParse(form?.getAll("vaccination_ids"));
  if (!ids.success) return new Response("Select vaccinations first.",{status:422});
  const draft=await buildCertificateDraft(staff.supabase,{vaccinationIds:ids.data,issuerId:staff.userId});
  if (draft.readiness.blocking.length) return new Response("Check required fields before preview.",{status:422});
  const snap=finalizeSnapshot(draft,"DRAFT","",new Date(),"https://example.invalid");
  const bytes=await renderCertificatePdf(snap,{draft:true});
  return new Response(Buffer.from(bytes),{headers:{"Content-Type":"application/pdf","Cache-Control":"private, no-store","Content-Disposition":'inline; filename="draft.pdf"'}});
}
