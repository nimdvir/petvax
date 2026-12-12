import { randomUUID } from "node:crypto";
import { expect, it, vi } from "vitest";
import { leadSchema, processLeadNotice } from "@/lib/leads";
import { adminClient, anonClient, makeUser } from "./helpers";

it("saves one request, limits access and delivers a minimal alert through local Mailpit",async()=>{
  const db=adminClient();
  const id=randomUUID();
  const payload=leadSchema.parse({key:id,name:"Synthetic owner",contact:"synthetic@example.invalid",
    area:"Hell’s Kitchen",service:"chip",method:"email",consent:"yes",species:"dog"});
  expect((await anonClient().rpc("receive_visit_lead",{payload})).error).toBeTruthy();
  const results=await Promise.all([1,2].map(()=>db.rpc("receive_visit_lead",{payload})));
  expect(results.map(r=>r.data).sort()).toEqual([false,true]);
  const outsider=await makeUser(null);
  expect((await outsider.client.from("visit_leads").select("*").eq("id",id)).data).toEqual([]);
  const staff=await makeUser("staff");
  const read=await staff.client.from("visit_leads").select("name,lead_notifications(state)").eq("id",id).single();
  expect(read.data?.lead_notifications?.state).toBe("pending");
  const to="alert-"+id+"@example.test";
  try {
    for(const [key,val] of Object.entries({LEAD_DELIVERY_ENABLED:"true",LEAD_NOTIFY_TO:to,SMTP_HOST:"127.0.0.1",SMTP_PORT:"54325",
      SMTP_USER:"test",SMTP_PASSWORD:"test",EMAIL_FROM:"office@example.test",RESEND_API_KEY:""})) vi.stubEnv(key,val);
    expect(await processLeadNotice(db)).toBe(true);
    const job=await db.from("lead_notifications").select("*").eq("lead_id",id).single();
    expect(job.data?.state).toBe("sent");
    const messages=await fetch("http://127.0.0.1:54324/api/v1/search?query="+encodeURIComponent("to:"+to)).then(r=>r.json());
    expect(messages.messages.length).toBe(1);
    const msg=await fetch("http://127.0.0.1:54324/api/v1/message/"+messages.messages[0].ID).then(r=>r.json());
    expect(msg.Text).toContain("office.petvax.org/leads");
    expect(msg.Text).not.toContain(payload.contact);
  } finally {vi.unstubAllEnvs();}
});
