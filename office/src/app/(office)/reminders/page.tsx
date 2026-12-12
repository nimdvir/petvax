import { reminderContact } from "@/lib/reminder-contact";
import Link from "next/link";
import { requireStaff } from "@/lib/auth";
import { addMonths, formatDate, todayInNy } from "@/lib/time";
import { Badge, Card, Empty, PageHeader, Table, Td } from "@/components/ui";

export const metadata = { title: "Due soon" };

export default async function RemindersPage({ searchParams }: { searchParams: Promise<{ months?: string }> }) {
  const sp = await searchParams;
  const { supabase } = await requireStaff();
  const today = todayInNy();
  const review=await supabase.from("followup_queue").select("vaccination_id, days_before").eq("review_on",today);
  const todayIds=new Set(review.data?.map(r=>r.vaccination_id));
  const months = Math.min(Math.max(Number(sp.months ?? 2), 1), 12);
  const { data, error } = await supabase.from("vaccinations")
    .select("id, pet_id, vaccine_type, vaccine_name, next_due_on, administered_on, pets(name, deceased), owners(id, first_name, last_name, phone, email, reminder_choice, merged_into_id)")
    .eq("status", "active").not("next_due_on", "is", null)
    .gte("next_due_on", addMonths(today, -3)).lte("next_due_on", addMonths(today, months)).order("next_due_on").limit(500);
  // Skip vaccines that have already been repeated (a newer active record of the same type for the same pet).
  const petIds = [...new Set((data ?? []).map((v) => v.pet_id))];
  const newer = petIds.length ? (await supabase.from("vaccinations").select("pet_id, vaccine_type, administered_on").in("pet_id", petIds).eq("status", "active")).data ?? [] : [];
  if (error) return <p role="alert">Cannot load due records. Check the Office connection.</p>;
  const rows = (data ?? []).filter((v) => !v.pets?.deceased && !newer.some((n) => n.pet_id === v.pet_id && n.vaccine_type === v.vaccine_type && n.administered_on > v.administered_on));
  return (
    <>
      <PageHeader title="Vaccines due" subtitle={`Overdue (last 3 months) and due in the next ${months} months`} />
      <p className="mb-3">{review.error?"Follow-up queue unavailable.":todayIds.size+" records to review today (30 or 7 days before, on the due date or 14 days after)."} Contact shortcuts require permission and a review date today, between 9 am and 6 pm New York time. No automatic messages.</p>
      <div className="mb-3 flex gap-2 text-sm">{[1, 2, 3, 6].map((m) => <Link key={m} href={`/reminders?months=${m}`} className={`rounded-full border px-3 py-1 ${m === months ? "border-brand-700 bg-brand-50" : ""}`}>{m} mo</Link>)}</div>
      <Card>
        {rows.length ? (
          <Table head={["Due", "Pet", "Vaccine", "Client", "Reach out"]}>
            {rows.map((v) => {
              const o = v.owners;
              const channel = todayIds.has(v.id) ? reminderContact(o) : null;
              const text = `Hi ${o?.first_name}, please contact PetVax about a follow-up visit.`;
              return (
                <tr key={v.id}>
                  <Td>{todayIds.has(v.id) && <Badge>Review today</Badge>} {formatDate(v.next_due_on)} {v.next_due_on! < today && <Badge color="red">overdue</Badge>}</Td>
                  <Td><Link className="text-brand-700 underline" href={`/pets/${v.pet_id}`}>{v.pets?.name}</Link></Td>
                  <Td>{v.vaccine_name}</Td>
                  <Td><Link className="underline" href={`/clients/${o?.id}`}>{o?.first_name} {o?.last_name}</Link></Td>
                  <Td className="space-x-2 whitespace-nowrap">
                    {channel?.method === "text" && <a className="underline" href={`sms:${channel.address}?&body=${encodeURIComponent(text)}`}>Text</a>}
                    {channel?.method === "phone" && <a className="underline" href={`tel:${channel.address}`}>Call</a>}
                    {channel?.method === "email" && <a className="underline" href={`mailto:${channel.address}?subject=PetVax%20follow-up&body=${encodeURIComponent(text)}`}>Email</a>}
                    {!channel && (o?.reminder_choice==="opted_out" ? "No reminders" : "Review only")}
                  </Td>
                </tr>
              );
            })}
          </Table>
        ) : <Empty>Nothing due in this window.</Empty>}
      </Card>
    </>
  );
}
