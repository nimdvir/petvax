import { randomUUID } from "node:crypto";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireStaff } from "@/lib/auth";
import { todayInNy } from "@/lib/time";
import { Button, Card, Field, Input, PageHeader, Select, Table, Td } from "@/components/ui";

async function adjust(form:FormData) {
  "use server";
  const {supabase}=await requireStaff(["vet","admin"]);
  const input=z.object({
    p_key:z.uuid(),p_product:z.uuid(),p_expiry:z.iso.date(),p_lot:z.string().trim().min(1).max(100),
    p_change:z.coerce.number().int().min(-10000).max(10000).refine(n=>n!==0),
    p_reason:z.string().trim().min(1).max(180)
  }).safeParse(Object.fromEntries(form));
  if (!input.success) redirect("/inventory?error=invalid");
  const {error}=await supabase.rpc("adjust_stock",input.data);
  redirect(error?"/inventory?error=save":"/inventory?saved=1");
}

export default async function Inventory({searchParams}:{searchParams:Promise<{error?:string;saved?:string}>}) {
  const {supabase,profile}=await requireStaff();
  const sp=await searchParams;
  const [stock,products]=await Promise.all([
    supabase.from("stock_lots").select("*").order("expires"),
    supabase.from("vaccine_products").select("id,name,species,active").order("name")
  ]);
  const today=todayInNy();
  return <>
    <PageHeader title="Inventory" subtitle="Track lots from the first count. A recorded dose reduces tracked stock. Reconcile corrections, voids and untracked lots manually."/>
    {sp.error && <p role="alert">Check the product, lot, expiry and nonzero adjustment. Nothing was confirmed.</p>}
    {sp.saved && <p role="status">Adjustment recorded.</p>}
    {stock.error || products.error ? <p role="alert">Inventory unavailable.</p> : <>
      <Card title="Tracked lots">
        <Table head={["Product","Lot","Expiry","On hand"]}>
          {stock.data.map(lot=><tr key={lot.id}>
            <Td>{products.data.find(p=>p.id===lot.product_id)?.name}</Td>
            <Td>{lot.lot}</Td><Td>{lot.expires}{lot.expires<today && " · Expired"}</Td>
            <Td>{lot.balance}{lot.balance<0?" · Recount":lot.balance===0?" · Empty":""}</Td>
          </tr>)}
        </Table>
        {!stock.data.length && <p>No lots counted yet.</p>}
      </Card>
      {profile.role!=="staff" && <Card title="Add or adjust a lot">
        <form action={adjust} className="grid gap-4 sm:grid-cols-2">
          <input type="hidden" name="p_key" value={randomUUID()}/>
          <Field label="Product"><Select name="p_product" required defaultValue="">
            <option value="" disabled>Choose a product</option>
            {products.data.map(p=><option key={p.id} value={p.id}>{p.name} · {p.species}{!p.active?" (inactive)":""}</option>)}
          </Select></Field>
          <Field label="Lot"><Input name="p_lot" required maxLength={100}/></Field>
          <Field label="Expiration"><Input name="p_expiry" type="date" required/></Field>
          <Field label="Change in doses (negative to remove)"><Input name="p_change" type="number" min="-10000" max="10000" required/></Field>
          <Field label="Reason"><Input name="p_reason" required maxLength={180}/></Field>
          <Button type="submit">Record adjustment</Button>
        </form>
      </Card>}
    </>}
  </>;
}
