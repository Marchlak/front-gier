"use strict";
// Keep controls in sync across extension pages, without enabling sound in new tabs.
const sceneSession = location.protocol === "chrome-extension:" ? sessionStorage : null;
let scenePaused = sceneSession?.getItem("scene.paused") === "true";
const $ = (q) => document.querySelector(q);

const paths = {
  play: "M6 3h3v2h3v2h3v2h3v2h2v2h-2v2h-3v2h-3v2H9v2H6z",
  file: "M3 4h18v5H3zM5 9v11h14V9M10 13h4",
  back: "M20 12H4M11 5l-7 7 7 7",
  down: "M6 9l6 6 6-6",
  forward: "M9 6l6 6-6 6",
  full: "M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6",
  shrink: "M9 3v6H3m18 0h-6V3m0 18v-6h6M3 15h6v6",
  pause: "M7 5h2v14H7zM15 5h2v14h-2z",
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
    (["star", "play", "pause"].includes(k) ? "currentColor" : "none") +
    '" stroke="currentColor" stroke-width="' +
    (["star", "play", "pause"].includes(k) ? 0 : 2) +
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
    "</defs>" +
    [2, 1, 0]
      .map((y) =>
        paths
          .map(
            (d, i) =>
              '<path transform="translate(0 ' +
              y +
              ')" d="' +
              d +
              '" fill="' +
              (y === 2
                ? "#161222"
                : y === 1
                  ? i < 5
                    ? "#946c58"
                    : "#ad382d"
                  : "url(#t" + (i < 5 ? 0 : 1) + ")") +
              '" paint-order="stroke" stroke="' +
              (y === 2 ? "#171320" : "none") +
              '" stroke-width="' +
              (y === 2 ? 1 : 0) +
              '"/>',
          )
          .join(""),
      )
      .join("") +
    "</svg>"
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
for (const el of document.querySelectorAll("#scene-controls button"))
  el.title = el.getAttribute("aria-label");
window.addEventListener("keydown", (e) => {
  if (e.ctrlKey || e.altKey || e.metaKey || e.repeat || e.target.type === "range") return;
  if (e.key === "ArrowRight") $("#next").click();
  if (e.key === "Escape" && !document.fullscreenElement && document.body.dataset.view !== "start")
    $("header a").click();
});
const motion = matchMedia("(prefers-reduced-motion: reduce)");
function update() {
  $("#pause").hidden = motion.matches;
  $("#pause").innerHTML = icon(scenePaused ? "play" : "pause");
  $("#pause").title = scenePaused ? tekst("scena_wznow") : tekst("scena_pauza");
  $("#pause").setAttribute("aria-label", $("#pause").title);
  $("#full").innerHTML = icon(document.fullscreenElement ? "shrink" : "full");
  $("#full").title = document.fullscreenElement ? tekst("scena_zamknij") : tekst("scena_pelny");
  $("#full").setAttribute("aria-label", $("#full").title);
}
$("#pause").onclick = () => {
  scenePaused = !scenePaused;
  sceneSession?.setItem("scene.paused", String(scenePaused));
  update();
  window.dispatchEvent(new Event("motion"));
};
$("#full").hidden = !document.fullscreenEnabled;
$("#full").onclick = async () => {
  if (document.fullscreenElement) await document.exitFullscreen();
  else await document.documentElement.requestFullscreen();
};
document.addEventListener("fullscreenchange", update);
motion.addEventListener("change", update);
update();
