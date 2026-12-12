import { expect, it } from "vitest";
import { reminderContact } from "@/lib/reminder-contact";

const owner = {reminder_choice:"text", email:"test@example.invalid", phone:"(212) 555-0150", merged_into_id:null};
const day = new Date("2026-12-12T15:00:00Z");
it("requires permission for the selected channel and a valid, unmerged contact",()=>{
  expect(reminderContact(owner,day)).toEqual({method:"text",address:"2125550150"});
  expect(reminderContact({...owner,reminder_choice:"email"},day)?.address).toBe(owner.email);
  for (const change of [{reminder_choice:"unknown"},{reminder_choice:"opted_out"},{phone:null},{merged_into_id:"other"}]) {
    expect(reminderContact({...owner,...change},day)).toBeNull();
  }
});
it("respects quiet hours across New York daylight saving transitions",()=>{
  for (const [instant,allowed] of [
    ["2026-03-08T12:59Z",false], ["2026-03-08T13:00Z",true], ["2026-03-08T22:00Z",false],
    ["2026-11-01T13:59Z",false], ["2026-11-01T14:00Z",true], ["2026-11-01T23:00Z",false]
  ] as const) expect(!!reminderContact(owner,new Date(instant))).toBe(allowed);
});
