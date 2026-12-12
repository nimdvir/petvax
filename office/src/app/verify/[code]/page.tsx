import { createAdminClient } from "@/lib/supabase/admin";
export const dynamic = "force-dynamic";
export const metadata = { title: "Verify certificate", robots: { index: false } };

/** Public check that a certificate is genuine. Never load clinical or personal data here. */
export default async function VerifyPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const cert = /^(?:[0-9a-f]{18}|[0-9a-f]{48})$/.test(code)
    ? (await createAdminClient().from("certificates").select("certificate_number, status").eq("verification_code", code).maybeSingle()).data
    : null;
  return (
    <main className="mx-auto max-w-lg px-4 py-10">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src="/logo.jpg" alt="PetVax" className="mb-4 h-12 w-auto rounded" />
      {!cert ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6"><h1 className="text-lg font-bold text-red-900">Certificate not found</h1><p className="text-sm text-red-800">Check the code, or contact PetVax.</p></div>
      ) : (
        <div className={`rounded-xl border p-6 ${cert.status === "issued" ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"}`}>
          <h1 className="text-lg font-bold">{cert.status === "issued" ? "Issued certificate" : "✗ This certificate has been voided"}</h1>
          <p className="text-sm">{cert.certificate_number}</p>
        </div>
      )}
    </main>
  );
}
