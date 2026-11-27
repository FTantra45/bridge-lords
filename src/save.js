// Saved progress: the level to open next, kept in localStorage.
// Junk values fall back to level 1, and blocked storage (privacy mode, sandboxed iframe) never stops the game.
const SAVE_KEY = 'bridgelords.level'; // tests/playtest.py writes it to pick the level

export function readLevel() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    return /^[1-9]\d{0,5}$/.test(raw ?? '') ? Number(raw) : 1;
  } catch {
    return 1;
  }
}

export function writeLevel(n) {
  try {
    localStorage.setItem(SAVE_KEY, String(n));
  } catch {
    // Storage blocked: progress just isn't remembered between visits.
  }
}
