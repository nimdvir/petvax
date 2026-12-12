import { NextResponse, type NextRequest } from "next/server";
import { getApiStaff } from "@/lib/auth";
import { sha256Hex } from "@/lib/tokens";

export const dynamic = "force-dynamic";

/** Streams the stored certificate PDF to signed-in staff. */
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const s = await getApiStaff();
  if (!s?.profile?.active) return NextResponse.json({ error: "Not authorized" }, { status: 401 });
  const cert = (await s.supabase.from("certificates").select("certificate_number, pdf_path, pdf_sha256, status").eq("id", id).maybeSingle()).data;
  if (!cert) return NextResponse.json({ error: "Not found" }, { status: 404 });
  if (cert.status !== "issued") return NextResponse.json({ error: "Certificate voided" }, { status: 410 });
  if (!cert.pdf_path || !cert.pdf_sha256) return NextResponse.json({ error: "PDF needs review" }, {status:409});
  const {data}=await s.supabase.storage.from("certificates").download(cert.pdf_path);
  const bytes=data && Buffer.from(await data.arrayBuffer());
  if (!bytes || sha256Hex(bytes)!==cert.pdf_sha256)
    return NextResponse.json({error:"PDF unavailable or inconsistent"}, {status:409});
  const download = new URL(request.url).searchParams.has("download");
  return new NextResponse(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${cert.certificate_number}.pdf"`,
      "Cache-Control": "private, no-store",
    },
  });
}
