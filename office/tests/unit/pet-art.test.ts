import { afterEach, expect, it, vi } from "vitest";
import { isPaused, nextPet, petArt } from "@/lib/pet-art";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

it("cycles through all 30 pets before repeating, independently on pages and loaders", () => {
  const storage = new Map([["petvax.pets.loader", "29"], ["petvax.pets.page", "19"]]);
  vi.stubGlobal("sessionStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value),
  });
  const expected = Array.from({ length: 30 }, (_, i) => "/pet-art/" + String(i + 1).padStart(2, "0") + ".svg");
  const loaders = expected.map(() => petArt(nextPet()).animation);
  expect(loaders.slice(0, 3)).toEqual([expected[0], expected[11], expected[22]]);
  expect([...loaders].sort()).toEqual(expected);
  expect(petArt(nextPet()).animation).toEqual(loaders[0]);
  expect(nextPet("page")).toBe(20);
  for (let i = 0; i < 5; i++) {
    expect(expected.map(() => petArt(nextPet("page") * 7 + i).animation).sort()).toEqual(expected);
  }
  storage.set("petvax.pause", "1");
  expect(isPaused()).toBe(true);
});

it("selects species and matching posters across the full rotation", () => {
  for (let i = 0; i < 30; i++) {
    expect(petArt(i, "dog").animation).toBe("/pet-art/" + String(i % 10 + 1).padStart(2, "0") + ".svg");
    expect(petArt(i, "cat").animation).toBe("/pet-art/" + (11 + i % 10) + ".svg");
    const art = petArt(i);
    expect(art.still).toBe(art.animation.replace(".svg", "-still.svg"));
  }
});

it("ignores corrupt storage and keeps rotating when storage is unavailable", () => {
  vi.spyOn(Math, "random").mockReturnValue(0.5);
  vi.stubGlobal("sessionStorage", { getItem: () => "300", setItem: () => { throw Error("denied"); } });
  expect(nextPet("blocked")).toBe(15);
  vi.stubGlobal("sessionStorage", undefined);
  expect(nextPet("blocked")).toBe(16);
  expect(isPaused()).toBe(false);
});
