import { it, beforeEach, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { requireStaff } from "@/lib/auth";
import { findRecords } from "@/lib/find-records";
import Dashboard from "@/app/(office)/page";
import Leads from "@/app/(office)/leads/page";

vi.mock("@/lib/auth",()=>({requireStaff:vi.fn()}));
type Reply = {data:object[]; count:number|null; error:null|string};
const answers:Record<string,Reply> = {};
const calls:unknown[][]=[];
const from = (table:string) => {
  const query: Record<string,unknown> = {...(answers[table] ?? {data:[],count:0,error:null})};
  for (const method of ["select","eq","neq","gt","gte","lt","lte","is","or","not","in","limit","range","order","like","ilike"]) {
    query[method]=(...args:unknown[])=>{calls.push([table,method,...args]);return query;};
  }
  return query;
};
beforeEach(()=>{
  vi.mocked(requireStaff).mockResolvedValue({profile:{full_name:"Sample",role:"staff"},supabase:{from}} as unknown as Awaited<ReturnType<typeof requireStaff>>);
  for(const k of Object.keys(answers)) delete answers[k];
  calls.length=0;
});
const search = (term:string)=>{
  const fd = new FormData();
  fd.set("term",term);
  return findRecords({hits:[],message:""},fd);
};
it("uses normalized contacts and returns only links and labels", async()=>{
  answers.owners={data:[{id:"client",first_name:"A",last_name:"Sample",phone:"2125550177"}],count:1,error:null};
  const match=await search("(212) 555-0177");
  expect(calls).toContainEqual(["owners","like","phone_digits","%2125550177%"]);
  expect(match.hits).toEqual([{href:"/clients/client",label:"Client · A Sample"}]);
  await search("TEST.NAME@example.invalid");
  expect(calls).toContainEqual(["owners","eq","email_normalized","test.name@example.invalid"]);
  answers.pets={data:[],error:"offline",count:null};
  expect((await search("pet")).message).toContain("unavailable");
});
it("refuses search before loading data for an unsigned session",async()=>{
  vi.mocked(requireStaff).mockRejectedValueOnce(new Error("sign in"));
  await expect(search("Example")).rejects.toThrow("sign in");
  expect(calls).toHaveLength(0);
});
it("shows new requests and unavailable alerts without reporting a false zero",async()=>{
  answers.visit_leads={count:3,error:null,data:[]};
  answers.lead_notifications={count:null,error:"offline",data:[]};
  const html=renderToStaticMarkup(await Dashboard({searchParams:Promise.resolve({})}));
  expect(html).toContain("New website requests");
  expect(html).toContain(">3</strong>");
  expect(html).toContain("Unavailable");
  expect(html).toContain("Search Office records");
});
it("keeps the failed notification filter across pages and lead statuses",async()=>{
  answers.visit_leads={count:26,error:null,data:Array.from({length:26},(_,i)=>({id:String(i),status:"closed",name:"Example",created_at:"2026-12-12T00:00:00Z",lead_notifications:{state:"failed"}}))};
  const html=renderToStaticMarkup(await Leads({searchParams:Promise.resolve({alerts:"failed"})}));
  expect(calls).toContainEqual(["visit_leads","eq","lead_notifications.state","failed"]);
  expect(calls).not.toContainEqual(["visit_leads","eq","status","new"]);
  expect(html).toContain("alerts=failed&amp;page=2");
});
