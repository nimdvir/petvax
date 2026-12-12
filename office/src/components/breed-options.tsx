import breeds from "@/lib/breeds.json";

export function BreedOptions({ id }: { id: string }) {
  return <datalist id={id}>{Object.values(breeds).flat().map(label =>
    <option key={label} value={label} />)}</datalist>;
}
