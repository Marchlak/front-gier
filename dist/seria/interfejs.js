"use strict";
const insideExtension = location.protocol === "chrome-extension:";
// The extension remembers sound and volume for good. The public page always starts muted.
const sceneMemory = insideExtension ? localStorage : null;
const $ = (q) => document.querySelector(q);

const paths = {
  play: "M6 3h3v2h3v2h3v2h3v2h2v2h-2v2h-3v2h-3v2H9v2H6z",
  file: "M3 4h18v5H3zM5 9v11h14V9M10 13h4",
  back: "M20 12H4M11 5l-7 7 7 7",
  down: "M6 9l6 6 6-6",
  forward: "M9 6l6 6-6 6",
  full: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  shrink: "M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6",
  star: "M12 1l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z",
  trophy: "M6 3h12v5c0 11-12 11-12 0zM6 5H2q0 7 6 7m10-7h4q0 7-6 7m-4 4v5m-5 0h10",
};
function icon(k) {
  return (
    '<svg class="icon ' +
    k +
    '" viewBox="0 0 24 24" aria-hidden="true"><path d="' +
    paths[k] +
    '" fill="' +
    (["star", "play"].includes(k) ? "currentColor" : "none") +
    '" stroke="currentColor" stroke-width="' +
    (["star", "play"].includes(k) ? 0 : 2) +
    '"/></svg>'
  );
}
const glyphs = {
  F: [127, 127, 96, 96, 124, 124, 96, 96, 96],
  R: [126, 127, 99, 99, 127, 126, 108, 102, 99],
  O: [62, 127, 99, 99, 99, 99, 99, 127, 62],
  N: [99, 99, 115, 123, 127, 111, 103, 99, 99],
  T: [255, 255, 24, 24, 24, 24, 24, 24, 24],
  G: [62, 127, 99, 96, 111, 111, 99, 127, 62],
  I: [63, 63, 12, 12, 12, 12, 12, 63, 63],
  E: [127, 127, 96, 96, 124, 124, 96, 127, 127],
};
function word(s) {
  let x = 0,
    paths = [];
  for (const a of s) {
    if (a === " ") {
      x += 3;
      continue;
    }
    const size = a === "I" ? 6 : a === "T" ? 8 : 7;
    let d = "";
    glyphs[a].forEach((bits, y) => {
      for (let k = 0; k < size; k++)
        if (bits & (1 << (size - 1 - k))) d += "M" + (x + k) + " " + y + "h1v1h-1z";
    });
    paths.push(d);
    x += size + 1;
  }
  return (
    '<svg class="letters" viewBox="-1 -1 ' +
    (x + 1) +
    ' 13" shape-rendering="crispEdges" aria-hidden="true"><defs>' +
    [
      ["#fff8df", "#f7e7c1", "#e1bf99"],
      ["#ffcb71", "#ff9c43", "#ff7234"],
    ]
      .map(
        ([a, b, c], i) =>
          '<linearGradient id="t' +
          i +
          '" x2="0%" y2="100%"><stop stop-color="' +
          a +
          '"/><stop offset=".54" stop-color="' +
          b +
          '"/><stop offset=".55" stop-color="' +
          c +
          '"/></linearGradient>',
      )
      .join("") +
    '<clipPath id="letter-shape"><path d="' +
    paths.join("") +
    '"/></clipPath></defs>' +
    paths.map(letter).join("") +
    '<g clip-path="url(#letter-shape)"><path class="heat" opacity="0" fill="#fff" d="M-1-1h' +
    (x + 2) +
    'v12h-' +
    (x + 2) +
    'z"/><g transform="skewX(-20)" fill="#fff"><rect class="gleam" x="-20" y="-1" width="5" height="12"/>' +
    '<rect class="gleam late" x="-20" y="-1" width="2" height="12"/></g></g></svg>'
  );
}
// Outline, thickness and face move together, so that every letter can land on its own.
function letter(d, i) {
  const hot = i >= 5;
  const part = (y, fill, extra = "") =>
    '<path transform="translate(0 ' + y + ')" d="' + d + '" fill="' + fill + '"' + extra + "/>";
  return (
    '<g class="letter' +
    (hot ? " hot-letter" : "") +
    '">' +
    part(2, "#161222", ' paint-order="stroke" stroke="#171320" stroke-width="1"') +
    part(1, hot ? "#ad382d" : "#946c58") +
    part(0, "url(#t" + (hot ? 1 : 0) + ")") +
    "</g>"
  );
}
function wings() {
  return '<div class="wings" aria-hidden="true"><i></i>' + icon("star") + "<i></i></div>";
}

const title = $("#title");
if (title) {
  title.innerHTML = word("FRONT GIER");
  title.insertAdjacentHTML("beforebegin", wings());
}
for (const el of document.querySelectorAll("[data-icon]"))
  el.insertAdjacentHTML("afterbegin", icon(el.dataset.icon));
// Browsers end a page's own fullscreen on every navigation. The extension switches the whole
// window instead, so fullscreen lasts through all the games and back to the results.
let fullscreen = false,
  windowBefore = insideExtension ? sessionStorage.getItem("scene.window") : null;
window.addEventListener("keydown", (e) => {
  if (e.key !== "Escape" || e.repeat || document.fullscreenElement) return;
  // The browser itself closes a fullscreen window only with F11.
  if (fullscreen && windowBefore) toggleFullscreen();
  else $(".panel:not([inert]) header a")?.click();
});
async function updateFullscreen() {
  fullscreen = insideExtension
    ? (await chrome.windows.getCurrent()).state === "fullscreen"
    : Boolean(document.fullscreenElement);
  $("#full").innerHTML = icon(fullscreen ? "shrink" : "full");
  $("#full").title = fullscreen ? tekst("scena_zamknij") : tekst("scena_pelny");
  $("#full").setAttribute("aria-label", $("#full").title);
}
async function toggleFullscreen() {
  if (!insideExtension) {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
    return;
  }
  const { id, state } = await chrome.windows.getCurrent();
  if (state === "fullscreen") {
    await chrome.windows.update(id, { state: windowBefore ?? "normal" });
    windowBefore = null;
    sessionStorage.removeItem("scene.window");
  } else {
    await chrome.windows.update(id, { state: "fullscreen" });
    windowBefore = state;
    sessionStorage.setItem("scene.window", state);
  }
  await updateFullscreen();
}
$("#full").hidden = !insideExtension && !document.fullscreenEnabled;
$("#full").onclick = toggleFullscreen;
document.addEventListener("fullscreenchange", updateFullscreen);
if (insideExtension) window.addEventListener("resize", updateFullscreen);
updateFullscreen();
