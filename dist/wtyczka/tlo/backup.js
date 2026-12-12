"use strict";

function validDate(day) {
  if (typeof day !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return false;
  const date = new Date(day + "T00:00:00Z");
  return Number.isFinite(date.valueOf()) && date.toISOString().slice(0, 10) === day;
}

// Only completed runs are portable. Never restore timers, tabs or extension settings.
function archiveEntry(day, run) {
  if (!validDate(day) || !Array.isArray(run?.scores) || run.scores.length !== sequence.length) throw Error();
  const entry = {
    day,
    scores: run.scores.map((score) => {
      if (score !== null && (typeof score !== "string" || score.length > 300 || !score.trim())) throw Error();
      return score;
    }),
  };
  for (const field of ["startedAt", "finishedAt"]) {
    if (run[field] === undefined) continue;
    if (!Number.isSafeInteger(run[field]) || run[field] < 0) throw Error();
    entry[field] = run[field];
  }
  if (run.rounds !== undefined) {
    if (!run.rounds || typeof run.rounds !== "object" || Array.isArray(run.rounds)) throw Error();
    entry.rounds = {};
    for (const [i, scores] of Object.entries(run.rounds)) {
      if (
        !sequence[i]?.review ||
        !Array.isArray(scores) ||
        scores.length !== 7 ||
        !scores.every((n) => Number.isFinite(n) && n >= 0 && n <= 100)
      )
        throw Error();
      entry.rounds[i] = scores;
    }
  }
  for (const field of ["krillionAnswers", "niszaAnswers"]) {
    if (run[field] === undefined) continue;
    if (!validAnswers(run[field])) throw Error();
    entry[field] = run[field].map(({ question, answer, gamePoints }) => ({ question, answer, gamePoints }));
  }
  return entry;
}

async function exportArchive() {
  const storage = await chrome.storage.local.get(null);
  const runs = finishedPatrols(storage).map(({ day }) => {
    const run = storage["patrol:" + day];
    // Older archives can have gaps. Keep their unknown scores distinct from deliberate skips.
    const scores = sequence.map((_, i) => run.scores[i] ?? null);
    return archiveEntry(day, { ...run, scores });
  });
  return { format: "front-gier", version: 1, runs };
}

async function importArchive(backup) {
  if (backup?.format !== "front-gier" || backup.version !== 1 || !Array.isArray(backup.runs))
    return { error: "archiwum_plik_blad" };
  const existing = await chrome.storage.local.get(null);
  const additions = {};
  try {
    for (const run of backup.runs) {
      const { day, ...data } = archiveEntry(run.day, run);
      const key = "patrol:" + day;
      if (Object.hasOwn(existing, key) || Object.hasOwn(additions, key)) continue;
      additions[key] = { ...data, index: sequence.length };
    }
  } catch {
    return { error: "archiwum_plik_blad" };
  }
  const added = Object.keys(additions).length;
  if (added) {
    try {
      await chrome.storage.local.set(additions);
    } catch {
      return { error: "archiwum_zapis_blad" };
    }
  }
  return { added, skipped: backup.runs.length - added };
}
