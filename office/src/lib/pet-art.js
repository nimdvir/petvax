// Shared by the static site and Office. Keep the two rotations independent.
const turns = new Map();
export function nextPet(channel = "loader") {
  const key = "petvax.pets." + channel;
  let last = turns.get(key);
  try {
    const stored = sessionStorage.getItem(key);
    if (stored !== null && /^(?:[0-9]|[12][0-9])$/.test(stored)) last = Number(stored);
  } catch { /* Storage can be blocked. */ }
  const turn = last === undefined ? Math.floor(Math.random() * 30) : (last + 1) % 30;
  turns.set(key, turn);
  try { sessionStorage.setItem(key, String(turn)); } catch { /* Use the in-memory turn. */ }
  return turn;
}

export function petArt(turn, kind = "") {
  // A step of 11 interleaves dogs, cats and duos and visits every number before repeating.
  const index = kind === "dog" ? turn % 10 : kind === "cat" ? 10 + turn % 10 : (turn * 11) % 30;
  const base = "/pet-art/" + String(index + 1).padStart(2, "0");
  return { animation: base + ".svg", still: base + "-still.svg" };
}

export function isPaused() {
  try { return sessionStorage.getItem("petvax.pause") === "1"; }
  catch { return false; }
}
