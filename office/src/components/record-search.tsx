"use client";
import Link from "next/link";
import { useActionState } from "react";
import { findRecords } from "@/lib/find-records";
import { Input } from "./ui";
import { SubmitButton } from "./submit-button";

export function RecordSearch() {
  const [result, search] = useActionState(findRecords, { hits: [], message: "" });
  return <section className="mb-5">
    <form role="search" action={search} className="flex gap-2">
      <Input name="term" className="min-w-0" autoComplete="off" required minLength={2} maxLength={80}
        aria-label="Search Office records" placeholder="Client, pet, phone, email or certificate"/>
      <SubmitButton pendingText="Searching…">Search</SubmitButton>
    </form>
    <p role="status" className="mt-2 text-sm">{result.message}</p>
    {result.hits.length>0 && <ul className="divide-y rounded-lg bg-white">
      {result.hits.map(hit=><li key={hit.href}><Link className="block break-words p-3 underline" href={hit.href}>{hit.label}</Link></li>)}
    </ul>}
  </section>;
}
