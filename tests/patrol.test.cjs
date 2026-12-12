"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { readFileSync } = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

function loadWorker() {
  const local = {};
  const session = { activeTab: 1 };
  const destinations = [];
  function storage(db) {
    return {
      get: async () => structuredClone(db),
      set: async (changes) => Object.assign(db, structuredClone(changes)),
    };
  }
  const chrome = {
    runtime: { getURL: (file) => "chrome-extension://test/" + file, onMessage: { addListener() {} } },
    action: { onClicked: { addListener() {} } },
    tabs: { update: async (id, { url }) => destinations.push(url) },
    storage: { local: storage(local), session: storage(session) },
  };
  const ctx = vm.createContext({ chrome, URL, importScripts: load });
  function load(file) {
    const source = readFileSync(path.join(__dirname, "../dist/wtyczka/tlo", file), "utf8");
    vm.runInContext(source, ctx, { filename: file });
  }
  load("worker.js");
  const home = chrome.runtime.getURL("seria/index.html");
  const day = ctx.localDay();
  const key = "patrol:" + day;
  const send = (url, type, extra = {}, id = 1) =>
    ctx.handle({ type, day, index: local[key].index, ...extra }, { tab: { id }, frameId: 0, url });
  return { local, key, home, send, destinations };
}

test("Wznowienie ostatniej gry czeka na Podsumowanie, a wyniki są dostępne tylko we wtyczce", async () => {
  const { local, key, home, send, destinations } = loadWorker();
  const game = "https://wnisze.pl/";
  local[key] = {
    index: 16,
    startedAt: Date.now() - 60000,
    scores: [
      ...Array(5).fill("Annie · próby: 1"),
      ...Array(4).fill("1/6"),
      ...Array(5).fill("1/5"),
      "1/6",
      "700 pkt",
    ],
    rounds: { 15: Array(7).fill(100) },
  };
  const result = { score: "595 pkt", rounds: Array(7).fill(85) };
  assert.equal(await send(game, "result", result, 2), null);
  const response = await send(game, "result", result);
  assert.equal(response.ok, true);
  assert.equal(response.advanceAt, undefined);
  await send(home + "?resume=1", "resume");
  assert.equal(destinations.at(-1), game);
  assert.equal(await send(game, "advance"), null);
  assert.equal((await send(home, "archive")).length, 0);
  await send(game, "next");
  assert.match(destinations.at(-1), /proby\/index\.html/);
  assert.equal((await send(home, "summary")).total, 630);
  assert.equal((await send(home + "?archive=1", "archive")).length, 1);
  const site = "https://marchlak.github.io/front-gier/seria/";
  assert.equal(await send(site, "summary"), null);
  assert.equal(await send(site, "archive"), null);
  assert.equal((await send(site, "progress")).inProgress, false);
});

test("Jaki to hit? zaczyna odliczanie po komplecie wyników i zachowuje Stop", async () => {
  const { local, key, send, destinations } = loadWorker();
  const game = "https://jakitohit.pl/";
  local[key] = { index: 5, scores: Array(5).fill("Annie · próby: 1") };
  const part = await send(game, "songResults", { songs: { Wszystkie: "2/6", Rock: "Pudło", Pop: "1/6" } });
  assert.equal(part.progress, "Kategorie 3/4");
  assert.equal(part.advanceAt, undefined);
  assert.equal(await send(game, "next"), null);
  const done = await send(game, "songResults", { songs: { "Hip-Hop/Rap": "4/6" } });
  assert.equal(done.progress, "Kategorie 4/4");
  assert.ok(done.advanceAt > Date.now());
  await send(game, "stop");
  assert.equal((await send(game, "state")).advanceAt, null);
  assert.equal(await send(game, "advance"), null);
  await send(game, "next");
  assert.deepEqual(destinations, ["https://lessgames.com/songless"]);
});
