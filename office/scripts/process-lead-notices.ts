// Run from a trusted scheduler only. Never include credentials or recipients in logs.
import { createAdminClient } from "../src/lib/supabase/admin";
import { processLeadNotice } from "../src/lib/leads";

async function main() {
  if (process.env.LEAD_DELIVERY_ENABLED !== "true" || !process.env.LEAD_NOTIFY_TO)
    throw new Error("Lead delivery is disabled or the recipient is missing");
  const db=createAdminClient();
  for(let i=0;i<20;i++) if (!await processLeadNotice(db)) break;
}
main().catch(()=>{console.error("Lead worker stopped. Check configuration and pending jobs.");process.exitCode=1;});
