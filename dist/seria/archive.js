"use strict";
async function loadArchive() {
  const status = document.querySelector("#archive-status");
  if (location.protocol !== "chrome-extension:") {
    status.textContent = tekst("archiwum_wymaga_wtyczki");
    return;
  }
  const days = await chrome.runtime.sendMessage({ type: "archive" });
  if (!days?.length) {
    status.textContent = tekst("archiwum_puste");
    return;
  }
  const list = document.querySelector("#days");
  for (const { day, total, isRecord } of days) {
    const item = document.createElement("li");
    const link = document.createElement("a");
    link.href = "index.html?day=" + day;
    const date = document.createElement("time");
    date.dateTime = day;
    date.textContent = new Date(day + "T12:00:00").toLocaleDateString("pl-PL", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    const score = document.createElement("strong");
    score.textContent = total === null ? tekst("archiwum_zobacz_wyniki") : tekst("punkty", { liczba: total });

    const record = document.createElement("span");
    record.className = "record";
    if (isRecord) {
      record.title = tekst("wynik_nowy_rekord");
      record.setAttribute("role", "img");
      record.setAttribute("aria-label", record.title);
      record.innerHTML = icon("trophy");
    }
    link.append(date, record, score);
    link.insertAdjacentHTML("beforeend", icon("forward"));
    item.append(link);
    list.append(item);
  }
}
loadArchive().catch(() => {
  document.querySelector("#archive-status").textContent = tekst("archiwum_blad");
});
