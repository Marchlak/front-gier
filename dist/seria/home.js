"use strict";
const date = document.querySelector("time");
const start = document.querySelector("#start");
const packaged = location.protocol === "chrome-extension:";
const help = document.querySelector("#help");
function answerHistory(group) {
  const details = document.createElement("details");
  details.className = "krill-history";
  const summary = document.createElement("summary");
  summary.textContent = tekst("wynik_historia", { liczba: group.answers.length });
  const list = document.createElement("ol");
  for (const { question, answer, gamePoints } of group.answers) {
    const item = document.createElement("li");
    const prompt = document.createElement("strong");
    prompt.textContent = question;
    const value = document.createElement("p");
    value.textContent =
      answer === null
        ? group.game === "Celuj w niszę!"
          ? tekst("wynik_brak_zaliczonej")
          : tekst("wynik_brak_odpowiedzi")
        : tekst("wynik_odpowiedz", { odpowiedz: answer });
    const points = document.createElement("small");
    points.textContent = tekst("wynik_punkty_gry", { liczba: gamePoints });
    item.append(prompt, value, points);
    list.append(item);
  }
  details.append(summary, list);
  return details;
}
function showResults(run) {
  const result = document.querySelector("#total");

  if (run.total === null) {
    result.textContent = tekst("wynik_archiwalny");
    result.classList.add("legacy");
  } else {
    const unit = document.createElement("small");
    unit.textContent = tekst("patrol_jednostka");
    result.append(run.total, " ", unit);
  }
  if (run.record !== null && run.total !== null) {
    const record = document.querySelector("#record");
    record.hidden = false;
    record.querySelector("span").textContent = run.isRecord
      ? tekst("wynik_nowy_rekord")
      : tekst("wynik_rekord", { punkty: run.record });
  }
  if (run.total !== null && run.previous !== null) {
    const delta = run.total - run.previous;
    document.querySelector("#comparison").textContent = tekst("wynik_poprzedni", {
      punkty: run.previous,
      roznica: (delta > 0 ? "+" : "") + delta,
    });
  }
  date.dateTime = run.day;
  date.textContent = new Date(run.day + "T12:00:00").toLocaleDateString("pl-PL", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
  for (const group of run.groups) {
    const card = document.createElement("details");
    const heading = document.createElement("summary");
    const name = document.createElement("span");
    name.textContent = nazwaGry(group.game);
    const meter = document.createElement("meter");
    meter.max = group.limit;
    meter.setAttribute("aria-label", name.textContent);
    const points = document.createElement("strong");
    if (group.points !== null) {
      meter.value = group.points;
      points.textContent = tekst("punkty", { liczba: group.points });
    } else {
      meter.style.visibility = "hidden";
      meter.setAttribute("aria-hidden", "true");
    }
    heading.append(name, meter, points);
    heading.insertAdjacentHTML("beforeend", icon("down"));
    const list = document.createElement("dl");
    list.className = "sub";
    for (const { mode, score, points } of group.rows) {
      const row = document.createElement("div");
      const term = document.createElement("dt");
      const value = document.createElement("dd");
      term.textContent = mode ? nazwaTrybu(mode) : tekst("wynik_gry");
      value.textContent = opisWyniku(group.game, score);
      row.append(term, value);
      if (mode || group.game === "Bandle") {
        row.className = "scored-row";
        const earned = document.createElement("dd");
        earned.className = "earned";
        earned.textContent =
          points === null ? tekst("wynik_brak_punktacji") : tekst("punkty", { liczba: points });
        earned.title = tekst("wynik_punkty_patrolu");
        row.append(earned);
      }
      list.append(row);
    }
    card.append(heading, list);

    if (group.answers?.length) card.append(answerHistory(group));
    document.querySelector("#results").append(card);
  }
  document.querySelector(".home").hidden = true;
  document.querySelector("#summary").hidden = false;
  document.body.dataset.view = "wynik";
}
async function loadHome() {
  const params = new URLSearchParams(location.search);
  const day = params.get("day");
  if (day) {
    start.hidden = true;
    const back = document.querySelector("#back");
    back.href = "archive.html";
    back.querySelector("span").textContent = tekst("patrol_archiwum");
    document.querySelector("#past").hidden = true;
  } else {
    const type = params.get("resume") === "1" ? "resume" : "progress";
    const status = await chrome.runtime.sendMessage({ type });
    if (status?.ok) return;
    if (status?.inProgress) {
      document.querySelector("#start-label").textContent = tekst("przycisk_dalej");
      return;
    }
  }
  const run = await chrome.runtime.sendMessage({ type: "summary", day });
  if (run && !day && params.get("menu") === "1") {
    document.querySelector("#start-label").textContent = tekst("patrol_wynik");
    start.dataset.result = "true";
  } else if (run) showResults(run);
  else if (day) {
    help.textContent = tekst("patrol_brak_ukonczonego");
    help.hidden = false;
  }
}
if (packaged) {
  start.disabled = true;
  loadHome()
    .catch(() => {
      help.textContent = tekst("patrol_blad_postepu");
      help.hidden = false;
    })
    .finally(() => {
      start.disabled = false;
    });
}
start.addEventListener("click", async () => {
  if (start.dataset.result) {
    location.href = "index.html";
    return;
  }
  if (packaged) {
    start.disabled = true;
    try {
      const response = await chrome.runtime.sendMessage({ type: "start" });
      if (!response?.ok) throw Error();
    } catch {
      help.textContent = tekst("patrol_blad_startu");
      help.hidden = false;
    } finally {
      start.disabled = false;
    }
  } else if (!document.documentElement.hasAttribute("data-front-gier")) {
    help.hidden = false;
  }
});
