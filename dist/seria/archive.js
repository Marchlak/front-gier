"use strict";
function renderArchive(days, error) {
  const status = document.querySelector("#archive-status");
  const list = document.querySelector("#days");
  list.replaceChildren();
  $(".archive-tools").hidden = !packaged;
  exportButton.disabled = !days?.length;
  transferStatus.textContent = "";
  status.textContent = "";
  if (!days?.length) {
    status.textContent = tekst(error || "archiwum_puste");
    return;
  }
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

const transferStatus = $("#transfer-status");
const filePicker = $("#backup-file");
const importButton = $("#import");
const exportButton = $("#export");
function busyTransfer(busy) {
  importButton.disabled = busy;
  exportButton.disabled = busy || !$("#days").childElementCount;
}
exportButton.addEventListener("click", async () => {
  busyTransfer(true);
  try {
    const backup = await chrome.runtime.sendMessage({ type: "exportArchive" });
    if (!backup?.runs?.length) throw Error();
    const url = URL.createObjectURL(new Blob([JSON.stringify(backup)], { type: "application/json" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "Front-Gier-" + new Intl.DateTimeFormat("sv-SE").format(new Date()) + ".json";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
    transferStatus.textContent = tekst("archiwum_eksport_ok", { liczba: backup.runs.length });
  } catch {
    transferStatus.textContent = tekst("archiwum_eksport_blad");
  } finally {
    busyTransfer(false);
  }
});
importButton.addEventListener("click", () => filePicker.click());
filePicker.addEventListener("change", async () => {
  const file = filePicker.files[0];
  if (!file) return;
  filePicker.value = "";
  busyTransfer(true);
  try {
    if (file.size > 10 * 1024 * 1024) {
      transferStatus.textContent = tekst("archiwum_duzy_plik");
      return;
    }
    const backup = JSON.parse(await file.text());
    if (backup?.format !== "front-gier" || backup.version !== 1 || !Array.isArray(backup.runs))
      throw new SyntaxError();
    if (!confirm(tekst("archiwum_potwierdz", { liczba: backup.runs.length }))) return;
    const result = await chrome.runtime.sendMessage({ type: "importArchive", backup });
    if (!result || result.error) {
      transferStatus.textContent = tekst(result?.error || "archiwum_zapis_blad");
      return;
    }
    if (result.added) await renderRoute();
    transferStatus.textContent = tekst("archiwum_import_ok", result);
  } catch (error) {
    transferStatus.textContent = tekst(
      error instanceof SyntaxError ? "archiwum_plik_blad" : "archiwum_zapis_blad",
    );
  } finally {
    busyTransfer(false);
  }
});
