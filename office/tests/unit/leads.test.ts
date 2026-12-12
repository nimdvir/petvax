import { describe, it, expect, vi, beforeEach } from "vitest";
import { leadSchema, nextAttempt } from "@/lib/leads";
import { POST, OPTIONS } from "@/app/api/public/leads/route";

const rpc = vi.hoisted(()=>vi.fn());
vi.mock("@/lib/supabase/admin",()=>({createAdminClient:()=>({rpc})}));
vi.mock("next/server",()=>({after:vi.fn()}));

const example={name:"Test", contact:"test@example.invalid", method:"email", species:"cat",
  service:"vaccine", area:"Hell’s Kitchen", consent:"yes", key:"72cedfc3-de81-405b-8a01-922ea89764c0"};
function request(data:unknown,origin="https://www.petvax.org",ip="192.0.2.1"){
  const body=JSON.stringify(data);
  return new Request("https://office.example.invalid/api/public/leads",{method:"POST",body,
    headers:{origin,"content-type":"application/json","content-length":String(Buffer.byteLength(body)),"x-real-ip":ip}});
}
describe("inquiries",()=>{
  beforeEach(()=>{rpc.mockReset();vi.stubEnv("LEAD_INTAKE_ENABLED","true");});
  it("rejects invalid or excess fields",()=>{
    for(const patch of [{method:"phone"},{contact:"not.an.address"},{area:"Chelsea"},{consent:"no"},
      {status:"scheduled"},{utm:"test@example.com"},{_honey:"spam"},{message:"A".repeat(501)},{name:"  "}])
        expect(leadSchema.safeParse({...example,...patch}).success).toBe(false);
    expect(leadSchema.safeParse({...example,method:"text",contact:"+1 (212) 555-0100"}).success).toBe(true);
  });
  it("does not acknowledge failed persistence or disabled writes",async()=>{
    vi.stubEnv("LEAD_INTAKE_ENABLED","false");
    expect((await POST(request(example))).status).toBe(503);
    expect(rpc).not.toHaveBeenCalled();
    vi.stubEnv("LEAD_INTAKE_ENABLED","true");
    rpc.mockResolvedValue({error:{message:"private"}});
    expect((await POST(request(example))).status).toBe(503);
  });
  it("restricts origins, payloads and bursts",async()=>{
    expect(OPTIONS(request(example)).status).toBe(204);
    expect((await POST(request(example,"https://example.invalid"))).status).toBe(403);
    expect((await POST(request({...example,area:"Albany"}))).status).toBe(422);
    expect((await POST(request("A".repeat(9000)))).status).toBe(413);
    for(let i=0;i<9;i++){
      expect((await POST(request({},undefined,"192.0.2.9"))).status).toBe(i<8?422:429);
    }
    expect(rpc).not.toHaveBeenCalled();
  });
  it("accepts a saved request and recognises its retry without exposing contact",async()=>{
    for(const created of [true,false]){
      rpc.mockResolvedValueOnce({data:created});
      const response=await POST(request(example));
      expect(response.status).toBe(created?201:200);
      expect(await response.json()).toEqual({ok:true,created});
      expect(rpc).toHaveBeenCalledWith("receive_visit_lead",{payload:leadSchema.parse(example)});
    }
  });
  it("bounds retries and records successful delivery",()=>{
    const now=new Date("2026-12-12T16:00:00Z");
    expect(nextAttempt(2,false,now)).toEqual({state:"pending",available_at:"2026-12-12T16:02:00.000Z"});
    expect(nextAttempt(5,false,now)).toEqual({state:"failed"});
    expect(nextAttempt(3,true,now)).toEqual({state:"sent",delivered_at:now.toISOString()});
  });
});
