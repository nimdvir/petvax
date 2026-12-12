import { z } from "zod";
import type { AdminClient } from "./supabase/admin";
import { sendEmail, emailConfigFromEnv } from "./email";

const line = (max: number) => z.string().trim().max(max).regex(/^[^\r\n\0]*$/);
export const leadSchema = z.strictObject({
  key: z.uuid(), name: line(90).min(1), contact: line(254).min(7),
  method: z.enum(["text", "phone", "email"]), species: z.enum(["dog", "cat", "both"]),
  service: z.enum(["vaccine", "multiple", "chip", "unsure"]),
  timing: line(100).default(""), message: z.string().trim().max(500).default(""),
  source: z.enum(["", "Google", "Maps", "AI assistant", "Yelp", "Bing", "Social", "Referral", "Other"]).default(""),
  utm: z.enum(["", "gbp", "yelp", "bing", "chatgpt", "google", "instagram", "referral"]).default(""),
  area: z.literal("Hell’s Kitchen"), consent: z.literal("yes"), _honey: z.literal("").optional()
}).refine(v => v.method === "email" ? z.email().safeParse(v.contact).success :
  /^[+0-9() .-]+$/.test(v.contact) && /^1?[2-9]\d{9}$/.test(v.contact.replace(/\D/g, "")));

export function nextAttempt(attempts: number, sent: boolean, now: Date) {
  if (sent) return { state: "sent", delivered_at: now.toISOString() };
  if (attempts >= 5) return { state: "failed" };
  return { state: "pending", available_at: new Date(+now + 60_000 * 2 ** (attempts - 1)).toISOString() };
}

// No private information in an external notification. Staff authenticate to view leads.
export async function processLeadNotice(db: AdminClient) {
  const to = process.env.LEAD_NOTIFY_TO;
  if (!to || process.env.LEAD_DELIVERY_ENABLED !== "true") return false;
  const {data, error} = await db.rpc("claim_lead_notification");
  if (error) throw new Error("Could not claim notification");
  const job = data?.[0];
  if (!job) return false;
  const result = await sendEmail({
    to, subject: "New PetVax visit request",
    text: "Sign in to review requests at https://office.petvax.org/leads",
    html: '<a href="https://office.petvax.org/leads">Review visit requests in PetVax Office</a>'
  }, emailConfigFromEnv());
  const update = nextAttempt(job.attempts, result.status === "sent", new Date());
  const ack = await db.from("lead_notifications").update(update)
    .eq("lead_id",job.lead_id).eq("attempts",job.attempts).eq("state","sending").select("lead_id").single();
  if (ack.error) throw new Error("Could not confirm notification");
  return true;
}
