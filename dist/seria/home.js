"use strict";
const date = document.querySelector("#summary time");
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
function renderResults(run, fromArchive) {
  const back = $("#back");
  back.href = fromArchive ? "index.html?archive=1" : "index.html?menu=1";
  back.querySelector("span").textContent = tekst(fromArchive ? "patrol_archiwum" : "patrol_menu");
  $("#past").hidden = fromArchive;
  $("#results").replaceChildren();
  $("#record").hidden = true;
  $("#comparison").textContent = "";
  const result = document.querySelector("#total");

  result.replaceChildren();
  result.classList.toggle("legacy", run.total === null);
  if (run.total === null) {
    result.textContent = tekst("wynik_archiwalny");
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
}

// Keep the canvas and its audio context alive while changing the foreground.
const panels = [...document.querySelectorAll("[data-panel]")];
function showPanel(view) {
  for (const panel of panels) panel.inert = panel.dataset.panel !== view;
  document.body.dataset.view = view;
  document.title = tekst(view === "archiwum" ? "archiwum_tytul" : "patrol_tytul");
  const active = $(".panel:not([inert])");
  if (view !== "archiwum") active.scrollTop = 0;
  const heading = active.querySelector("h1,h2");
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}

function renderMenu(label, error, previousDay) {
  const previous = $("#yesterday");
  previous.hidden = !previousDay;
  if (previousDay) {
    previous.dataset.day = previousDay;
    const date = new Date(previousDay + "T12:00:00").toLocaleDateString("pl-PL", {
      day: "2-digit",
      month: "2-digit",
    });
    previous.textContent = tekst("patrol_wczoraj", { data: date });
  }
  if (label) $("#start-label").textContent = tekst(label);
  start.hidden = !label;
  start.toggleAttribute("data-result", label === "patrol_wynik");
  help.hidden = !error;
  if (error) help.textContent = tekst(error);
  showPanel("start");
}

let requestId = 0;
async function renderRoute(initial = false) {
  const id = ++requestId;
  const params = new URLSearchParams(location.search);
  const archive = params.get("archive") === "1";
  const day = params.get("day");
  try {
    if (archive) {
      const days = packaged ? await chrome.runtime.sendMessage({ type: "archive" }) : [];
      if (id !== requestId) return;
      renderArchive(days, packaged ? null : "archiwum_wymaga_wtyczki");
      showPanel("archiwum");
      return;
    }
    if (!packaged) {
      help.hidden = true;
      showPanel("start");
      return;
    }
    let previousDay;
    if (!day) {
      const type = initial && params.get("resume") === "1" ? "resume" : "progress";
      const status = await chrome.runtime.sendMessage({ type });
      if (id !== requestId || status?.ok) return;
      previousDay = status?.previousDay;
      if (status?.inProgress) return renderMenu("przycisk_dalej", null, previousDay);
    }
    const run = await chrome.runtime.sendMessage({ type: "summary", day });
    if (id !== requestId) return;
    if (run && (day || params.get("menu") !== "1")) {
      renderResults(run, Boolean(day));
      showPanel("wynik");
    } else if (day) {
      renderMenu(null, "patrol_brak_ukonczonego");
    } else {
      renderMenu(run ? "patrol_wynik" : "przycisk_start", null, previousDay);
    }
  } catch {
    if (id !== requestId) return;
    if (archive) {
      renderArchive([], "archiwum_blad");
      showPanel("archiwum");
    } else renderMenu("przycisk_start", "patrol_blad_postepu");
  }
}

function navigate(href) {
  history.pushState(null, "", href);
  renderRoute();
}

$("#stage").addEventListener("click", (event) => {
  const link = event.target.closest("a[href]");
  if (
    !link ||
    event.defaultPrevented ||
    event.button ||
    event.ctrlKey ||
    event.metaKey ||
    event.altKey ||
    event.shiftKey
  )
    return;
  // The public page's bridge opens the private archive inside the extension.
  if (!packaged && link.id === "archive-link" && document.documentElement.hasAttribute("data-front-gier"))
    return;
  event.preventDefault();
  navigate(link.href);
});
window.addEventListener("popstate", () => renderRoute());
renderRoute(true);
$("#yesterday").addEventListener("click", () => startPatrol($("#yesterday").dataset.day));
start.addEventListener("click", () => startPatrol());
async function startPatrol(previousDay) {
  if (!previousDay && start.hasAttribute("data-result")) {
    navigate("index.html");
    return;
  }
  if (packaged) {
    start.disabled = $("#yesterday").disabled = true;
    try {
      const response = await chrome.runtime.sendMessage({ type: "start", previousDay });
      if (!response?.ok) throw Error();
    } catch {
      help.textContent = tekst("patrol_blad_startu");
      help.hidden = false;
    } finally {
      start.disabled = $("#yesterday").disabled = false;
    }
  } else if (!document.documentElement.hasAttribute("data-front-gier")) {
    help.hidden = false;
  }
}
