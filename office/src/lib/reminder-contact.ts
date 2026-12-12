import { utcToNyParts } from "./time";

type Contact = { reminder_choice: string; email: string | null; phone: string | null; merged_into_id: string | null };

// Internal contact window only. No business hours or service availability are inferred.
export function reminderContact(owner: Contact | null, now = new Date()) {
  if (!owner || owner.merged_into_id || !["text", "email", "phone"].includes(owner.reminder_choice)) return null;
  const { time } = utcToNyParts(now);
  if (time < "09:00" || time >= "18:00") return null;
  if (owner.reminder_choice === "email") {
    return owner.email && /^[^\s@?&#]+@[^\s@?&#]+$/.test(owner.email) ? { method: "email", address: owner.email } : null;
  }
  const digits = owner.phone?.replace(/\D/g, "");
  return digits && /^1?[2-9]\d{9}$/.test(digits) ? { method: owner.reminder_choice, address: digits } : null;
}
