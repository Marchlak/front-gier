"use strict";
const gameLimits = {"LoLdle":100,"Jaki to hit?":80,Songless:100,Bandle:50,Krillion:200,"Celuj w niszę!":100};
const patrolLimit = Object.values(gameLimits).reduce((sum,n) => sum+n,0);
const attempts = {"Jaki to hit?":[20,16,12,8,4,2],Songless:[20,16,12,8,4],Bandle:[50,42,34,26,18,10]};

function patrolPoints(game, score, rounds) {
  if (typeof score !== "string") return null;
  if (score === "Pominięto") return 0;
  if (game === "LoLdle") {
    const n = Number(score.match(/próby: (\d+)$/)?.[1]);
    return n >= 1 ? ([20,17,14,11,9][n-1] ?? (n <= 10 ? 6 : 3)) : null;
  }
  if (attempts[game]) {
    if (score.startsWith("Pudło")) return 0;
    const n = Number(score.match(/^(\d+)\/\d+/)?.[1]);
    return attempts[game][n-1] ?? null;
  }
  // Old runs only retained the native total. Different sets of seven
  // answers can produce that total but earn different patrol points.
  if (!Array.isArray(rounds) || rounds.length !== 7 || !rounds.every(n => Number.isFinite(n) && n >= 0)) return null;
  const weight = rounds.reduce((sum,n) => {
    if (game === "Krillion" && n === 100) return sum+170;
    return sum+Math.min(n,85);
  },0);
  return Math.round(100*weight/(7*85));
}

function finishedPatrols(storage) {
  const days = Object.keys(storage).filter(key => /^patrol:\d{4}-\d{2}-\d{2}$/.test(key)).sort();
  const history = [];
  let record = null;
  let previous = null;
  for (const key of days) {
    const run = storage[key];
    if (run?.index !== sequence.length || !Array.isArray(run.scores)) continue;
    const games = {};
    for (const [i,step] of sequence.entries()) {
      const group = games[step.game] ??= {game:step.game,limit:gameLimits[step.game],points:0,rows:[]};
      const score = run.scores[i];
      const points = patrolPoints(step.game,score,run.rounds?.[i]);
      group.rows.push({mode:step.mode,score,points});
      if (step.game === "Krillion" && Array.isArray(run.krillionAnswers)) group.answers = run.krillionAnswers;
      if (step.game === "Celuj w niszę!" && Array.isArray(run.niszaAnswers)) group.answers = run.niszaAnswers;
      group.points = group.points === null || points === null ? null : group.points+points;
    }
    const groups = Object.values(games);
    const total = groups.every(g => g.points !== null) ? groups.reduce((s,g) => s+g.points,0) : null;
    const isRecord = total !== null && (record === null || total > record);
    if (isRecord) record = total;
    history.push({day:key.slice(7),groups,total,limit:patrolLimit,isRecord,record,previous});
    if (total !== null) previous = total;
  }
  return history.reverse();
}
