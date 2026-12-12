import { describe, it, expect, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import VerifyPage from "@/app/verify/[code]/page";
import { getApiStaff } from "@/lib/auth";

const {select,getClaims,getUser,profile}=vi.hoisted(()=>({
  select:vi.fn(),getClaims:vi.fn(),getUser:vi.fn(),profile:vi.fn()
}));
vi.mock("@/lib/supabase/admin",()=>({createAdminClient:()=>({from:()=>({select})})}));
vi.mock("@/lib/supabase/server",()=>({createClient:()=>({
  auth:{getClaims,getUser},from:()=>({select:()=>({eq:()=>({maybeSingle:profile})})})
})}));

describe("certificate disclosure",()=>{
  it("queries only status and number for both generations of links",async()=>{
    select.mockReturnValue({eq:()=>({maybeSingle:async()=>({data:{
      certificate_number:"PVX-TEST",status:"issued",snapshot:{pet:{name:"Private"}}
    }})})});
    for (const code of ["a".repeat(18),"b".repeat(48)]){
      const html=renderToStaticMarkup(await VerifyPage({params:Promise.resolve({code})}));
      expect(select).toHaveBeenCalledWith("certificate_number, status");
      expect(html).toContain("PVX-TEST");
      expect(html).not.toContain("Private");
    }
  });
  it("requires a second factor for enrolled staff on export and PDF routes",async()=>{
    getUser.mockResolvedValue({data:{user:{id:"actor",factors:[{status:"verified"}]}}});
    profile.mockResolvedValue({data:{active:true,role:"vet"}});
    getClaims.mockResolvedValue({data:{claims:{sub:"actor",aal:"aal1"}}});
    expect(await getApiStaff()).toBeNull();
    getClaims.mockResolvedValue({data:{claims:{sub:"actor",aal:"aal2"}}});
    expect((await getApiStaff())?.profile?.role).toBe("vet");
  });
});
