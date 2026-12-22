"use strict";
// Sound design: field recordings (CC0 and public domain) and a little synthesis. Sources: audio/ZRODLA.md.
// The voices are synthetic and belong to nobody: our own cast with our own lines.
// `stage` is a live view of the scene: who is passing, where the shells fall and what the mouse is over.
function soundScene(stage) {
  const { preference } = stage;
  // Needed from the first second. Everything else arrives later, without holding up the start.
  const urgent = ["wind", "flame", "switch", "boom", "far", "crack", "rush", "flyby", "generator", "radio", "lamp"];
  urgent.push("boot0", "boot1", "boot2", "boot3");
  const later = ["engine0", "engine1", "engine2", "engine3", "engine4", "rotor", "prop", "plane", "jet", "warthog"];
  later.push("rocket", "boom1", "boom2", "crack1", "crack2", "cannon", "autocannon", "gau8", "launcher", "sniper");
  later.push("sniper1", "smg", "shotgun", "pump", "thump", "torch", "hum", "miners", "purr", "snore", "drip0", "drip1");
  later.push("drip2", "ratchet", "wrench", "pliers", "solder", "dust", "grit", "bed", "tuning", "squelch", "squelch1", "beep");
  later.push("flare", "sizzle", "hydraulics", "latch", "lid", "rummage", "find", "gear", "lighter", "exhale", "goggles");
  // Several recordings of the same thing: a different one every time.
  const takes = { boom: ["boom", "boom1", "boom2"], crack: ["crack", "crack1", "crack2"], sniper: ["sniper", "sniper1"] };
  takes.squelch = ["squelch", "squelch1"];
  // These loops carry LEAD seconds of themselves on both ends, so that the codec never touches the seam.
  const LEAD = 0.1;
  const seamless = new Set(["engine0", "engine1", "engine2", "engine3", "engine4", "rotor", "prop", "plane", "jet"]);
  for (const name of ["warthog", "rocket", "generator", "hum", "miners", "purr", "snore", "sizzle"]) seamless.add(name);
  // Who speaks with which voice. `about` lists lines kept for a `topic` given by the model.
  const cast = {
    hecu: { voice: "radio", lines: 14, about: { granat: [12, 13] } },
    szturman: { voice: "lesnik", lines: 7 },
    swita: { voice: "straz", lines: 9 },
    knight: { voice: "dowodca", lines: 6 },
    bigpipe: { voice: "osilek", lines: 6 },
    birdeye: { voice: "zwiad", lines: 6 },
    scav: { voice: "zbieracz", lines: 8, about: { przyjscie: [0, 1], szuka: [2, 3], skarb: [4, 5], ucieka: [6, 7] } },
  };
  const button = document.querySelector("#audioToggle"),
    level = document.querySelector("#volume");
  const hums = {
    czolg: "engine0",
    btr: "engine1",
    ciezarowka: "engine2",
    himars: "engine2",
    bv: "engine3",
    eagle: "engine4",
    smiglowiec: "rotor",
    mysliwiec: "jet",
    a10: "warthog",
    samolot: "plane",
    transportowy: "prop",
    rakieta: "rocket",
  };
  const voices = new Set(),
    clips = {};
  const clamp = (n) => Math.max(-1, Math.min(1, n));
  const rnd = (a, b) => a + (b - a) * Math.random();
  let ac,
    master,
    bus,
    front,
    cellar,
    room,
    loading,
    ready = false,
    wanted = false,
    live = false;
  let motor = null,
    genset = null,
    receiver = null,
    pass,
    prev = -1,
    steps = [];
  let below = false,
    power = 1,
    places = null,
    nextChore = 0,
    lastChore = "",
    here = null,
    doors = {},
    indoors = {};
  const fizzing = new Map();
  let speaker = null,
    silence = 0,
    waiting = null;
  const gain = () => 0.68 * Math.pow(Number(level.value) / 100, 1.25);
  function ui(err) {
    const on = wanted && ready;
    button.setAttribute("aria-pressed", String(on));
    button.setAttribute("aria-busy", String(wanted && !ready));
    const text = tekst(
      err ? "audio_blad" : !wanted ? "audio_wlacz" : ready ? "audio_wycisz" : "audio_ladowanie",
    );
    button.title = text;
    button.setAttribute("aria-label", text);
    button.innerHTML =
      '<svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3Z"/>' +
      (on ? '<path d="M15 8q4 4 0 8m3-11q7 7 0 14"/>' : '<path d="m16 9 6 6m0-6-6 6"/>') +
      "</svg>";
  }
  function create() {
    ac = new AudioContext({ latencyHint: "interactive" });
    master = ac.createGain();
    master.gain.value = 0;
    const limit = ac.createDynamicsCompressor();
    limit.threshold.value = -16;
    limit.knee.value = 9;
    limit.ratio.value = 8;
    limit.attack.value = 0.004;
    limit.release.value = 0.24;
    bus = ac.createGain();
    bus.gain.value = 0.93;
    bus.connect(limit);
    limit.connect(master);
    master.connect(ac.destination);
    front = ear();
    cellar = ear();
    room = ear();
    follow(true);
  }
  // A place the ear can be in or out of: a steep low-pass and a level.
  function ear(out = bus) {
    const amp = ac.createGain(),
      walls = [0.54, 1.31].map((q) => {
        const low = ac.createBiquadFilter();
        low.type = "lowpass";
        low.frequency.value = 18000;
        low.Q.value = 20 * Math.log10(q);
        return low;
      });
    amp.connect(walls[0]);
    walls[0].connect(walls[1]);
    walls[1].connect(out);
    return { amp, walls };
  }
  // The cut-off slides in cents, so the wall closes evenly over all octaves in about 0.4 s.
  function move({ amp, walls }, level, cut, at) {
    const cents = 1200 * Math.log2(cut / 18000);
    for (const [param, value] of [[amp.gain, level], ...walls.map((low) => [low.detune, cents])])
      if (at) (param.cancelScheduledValues(0), param.setValueAtTime(value, ac.currentTime));
      else param.setTargetAtTime(value, ac.currentTime, 0.12);
  }
  // Under the road only the dull bottom of the front is left; above it the bunker is a murmur from the ground.
  function follow(at = false) {
    move(front, below ? 0.62 : 1, below ? 230 : 18000, at);
    move(cellar, below ? 2.5 : 0.8, below ? 15000 : 420, at);
    move(room, below ? 1 : 0, below ? 15000 : 420, at);
  }
  async function fetchClip(name) {
    const response = await fetch("audio/" + name + ".ogg");
    if (!response.ok) throw new Error(name);
    clips[name] = await ac.decodeAudioData(await response.arrayBuffer());
  }
  async function load() {
    const entries = urgent.slice();
    async function decode() {
      while (entries.length) await fetchClip(entries.shift());
    }
    await Promise.all([decode(), decode(), decode()]);
    ready = true;
    rest();
  }
  // Whoever is on the road first, then engines, voices and the rest. A missing file only means one sound less.
  async function rest() {
    await ownRecordings();
    const words = (who) => (cast[who] ? script(who).map(({ clip }) => clip) : []);
    const arms = (test) => Object.keys(takes).filter((key) => key.includes("/") && test(key)).flatMap((key) => takes[key]);
    const mine = arms((key) => key.startsWith(stage.current.id + "/"));
    const now = [hums[stage.current.id] ?? [], mine, ...(stage.current.talk ?? []).map(({ who }) => words(who))].flat();
    const all = Object.keys(cast).flatMap(words);
    const entries = [...new Set([...now, ...later.slice(0, 11), ...all, ...arms(() => true), ...later])];
    async function decode() {
      while (entries.length) {
        const name = entries.shift();
        if (!clips[name]) await fetchClip(name).catch(() => {});
      }
    }
    await Promise.all([decode(), decode()]);
  }
  // Recordings the user keeps on this computer only: audio/gry/spis.json,
  // { who: [{ file, topic? }], bron: { unit: { sound: [file] } } }. Weapons replace a cue or a blast of that unit.
  // The package is asked first whether the list exists, because a failed request would leave an error in the console.
  async function ownRecordings() {
    if (location.protocol !== "chrome-extension:" || !chrome.runtime.getPackageDirectoryEntry) return;
    const clipOf = (file) => "gry/" + file.replace(/\.ogg$/, "");
    try {
      const root = await new Promise((ok) => chrome.runtime.getPackageDirectoryEntry(ok));
      const here = await new Promise((ok) =>
        root.getFile("seria/audio/gry/spis.json", {}, () => ok(true), () => ok(false)),
      );
      if (!here) return;
      const list = await (await fetch("audio/gry/spis.json")).json();
      for (const [who, lines] of Object.entries(list))
        if (cast[who] && lines.length)
          cast[who].own = lines.map(({ file, topic }) => ({ clip: clipOf(file), topic }));
      for (const [unit, sounds] of Object.entries(list.bron ?? {}))
        for (const [name, files] of Object.entries(sounds)) takes[unit + "/" + name] = files.map(clipOf);
    } catch (e) {
      console.warn("audio/gry/spis.json", e);
    }
  }
  // The unit's own recording of a sound, once it is loaded.
  function original(unit, name) {
    const key = unit + "/" + name;
    return takes[key]?.some((take) => clips[take]) ? key : null;
  }
  function target(param, value, duration = 0.05) {
    param.setTargetAtTime(value, ac.currentTime, duration);
  }
  function stop(v, duration = 0.03) {
    if (!v || v.ending) return;
    v.ending = true;
    target(v.amp.gain, 0, duration);
    v.node.stop(ac.currentTime + duration * 5 + 0.01);
  }
  function play(name, vol, { pan = 0, rate = 1, cut = 10500, loop = false, delay = 0, beat = 0, out = front?.amp } = {}) {
    if (!live) return null;
    const pool = (takes[name] ?? [name]).filter((take) => clips[take]);
    if (!pool.length) return null;
    const node = ac.createBufferSource(),
      amp = ac.createGain(),
      lr = ac.createStereoPanner(),
      low = ac.createBiquadFilter();
    name = pool[Math.floor(Math.random() * pool.length)];
    node.buffer = clips[name];
    node.playbackRate.value = rate;
    node.loop = loop || beat > 0;
    const lead = seamless.has(name) ? LEAD : 0,
      length = node.buffer.duration - 2 * lead;
    if (beat) node.loopEnd = beat;
    else if (lead) {
      node.loopStart = lead;
      node.loopEnd = lead + length;
    }
    low.type = "lowpass";
    low.frequency.value = cut;
    low.Q.value = -0.4;
    lr.pan.value = clamp(pan);
    amp.gain.value = loop ? 0 : vol;
    node.connect(low);
    low.connect(lr);
    lr.connect(amp);
    amp.connect(out);
    const v = { node, amp, lr, low, name };
    voices.add(v);
    node.onended = () => {
      voices.delete(v);
      node.disconnect();
      amp.disconnect();
      low.disconnect();
      lr.disconnect();
    };
    node.start(ac.currentTime + delay, loop ? lead + Math.random() * length : 0);
    if (loop) target(amp.gain, vol, 0.17);
    return v;
  }
  // A burst: either a recorded one, or with `beat` a single shot repeated faster than the ear can count.
  function volley({ name, vol, rate, cut, span, beat }, near, pan) {
    const v = play(name, vol * near, { pan, rate, cut, beat });
    if (!v) return;
    const end = ac.currentTime + span;
    v.amp.gain.setTargetAtTime(0, end, beat ? 0.07 : 0.16);
    v.node.stop(end + (beat ? 0.5 : 1.1));
    if (beat) play("boom", vol * near * 0.5, { pan, rate: 0.8, cut: 900, delay: span });
  }
  function sync() {
    const next = wanted && ready && !document.hidden && stage.visible && !preference.matches;
    if (next === live) return;
    live = next;
    prev = -1;
    pass = undefined;
    motor = genset = receiver = speaker = waiting = null;
    fizzing.clear();
    indoors = {};
    silence = 0;
    for (const v of voices) stop(v, 0.012);
    if (!live) {
      if (master) target(master.gain, 0, 0.009);
      return;
    }
    target(master.gain, gain(), 0.03);
    below = !!stage.inBunker;
    follow(true);
    play("wind", 0.094, { pan: -0.48, rate: 0.96, cut: 3200, loop: true });
    play("wind", 0.082, { pan: 0.55, rate: 1.045, cut: 3600, loop: true });
    play("flame", 0.042, { pan: -0.58, rate: 0.85, cut: 3800, loop: true });
    play("flame", 0.034, { pan: 0.61, rate: 1.03, cut: 3200, loop: true });
  }
  async function setEnabled(on) {
    wanted = on;
    sceneMemory?.setItem("scene.sound", String(on));
    ui();
    if (!on) {
      sync();
      return;
    }
    try {
      if (!ac) create();
      const started = ac.resume();
      if (!loading) loading = load();
      await Promise.all([started, loading]);
      ui();
      sync();
      if (live) play("switch", 0.28, { out: bus });
    } catch (e) {
      console.error("Audio", e);
      loading = null;
      wanted = false;
      sceneMemory?.removeItem("scene.sound");
      sync();
      ui(true);
    }
  }
  button.onclick = () => {
    if (!wanted && +level.value === 0) {
      level.value = "45";
      sceneMemory?.setItem("scene.volume", level.value);
    }
    setEnabled(!wanted);
  };
  level.oninput = () => {
    sceneMemory?.setItem("scene.volume", level.value);
    if (+level.value > 0 && !wanted) setEnabled(true);
    else if (+level.value === 0) setEnabled(false);
    if (live) target(master.gain, gain(), 0.025);
  };
  window.addEventListener("keydown", (e) => {
    if (
      !document.getElementById("mixer").hidden &&
      !e.altKey &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.repeat &&
      e.key.toLowerCase() === "m"
    )
      button.click();
  });
  document.addEventListener("click", (e) => {
    const ctrl = e.target.closest("button,a,summary");
    if (live && ctrl && ctrl !== button) play("switch", 0.18, { rate: rnd(0.85, 1.15), out: bus });
  });
  function engine(pan, proximity, { speed = 0 }) {
    const name = hums[stage.current.id];
    if (!name) return;
    const fly = stage.current.flies;
    const level = (fly ? 0.39 : 0.35) * proximity;
    if (!motor) motor = play(name, 0, { pan, cut: 6800, loop: true });
    if (!motor) return;
    target(motor.amp.gain, level, 0.1);
    target(motor.lr.pan, pan, 0.063);
    // Ground vehicles idle low and rev up with speed.
    const revs = fly ? 1 : 0.8 + 0.2 * Math.min(1.35, speed / 75);
    target(
      motor.node.playbackRate,
      revs - (fly ? 0.12 : 0.066) * Math.tanh(pan * 3) + 0.011 * Math.sin(stage.elapsed * 3),
      0.09,
    );
    target(motor.low.frequency, 700 + proximity * (fly ? 7200 : 4700), 0.11);
  }
  const side = (x) => clamp(((2 * x) / stage.w - 1) * 0.92);
  // Curtains between the rooms: the one under the mouse is loud and clear, its neighbours are a murmur.
  const ORDER = ["gen", "bunk", "radio", "bench", "gpu"];
  const CLOSE = { gen: 2, bunk: 3, radio: 3, bench: 1.6, gpu: 2.1 };
  function door(id, out) {
    const key = id + (out === room ? "" : "+");
    if (!doors[key]) {
      doors[key] = { id, ...ear(out.amp) };
      listen(doors[key], true);
    }
    // A silent door does not follow the mouse, so bring it up to date before the next sound goes through.
    if (ac.currentTime - doors[key].moved > 0.7) listen(doors[key], true);
    return doors[key].amp;
  }
  function listen(one, at) {
    const present = ORDER.filter((id) => !places || places[id] !== undefined),
      away = Math.abs(present.indexOf(one.id) - present.indexOf(here));
    one.moved = ac.currentTime;
    if (!here) move(one, 1, 18000, at);
    else if (!away) move(one, CLOSE[one.id], 16000, at);
    else move(one, [0.34, 0.17, 0.1, 0.06][away - 1], [1100, 700, 500, 400][away - 1], at);
  }
  // Life below the road: a generator that chokes with every power cut, a radio and lamps coming back.
  function bunkerNoise({ generator, run, radio, clicks, cut, rooms }) {
    if (!live) return;
    power = run;
    places = rooms;
    if (below !== !!stage.inBunker) {
      below = !below;
      follow();
      nextChore = stage.elapsed + rnd(0.5, 1.2);
    }
    if (here !== stage.room) {
      here = stage.room;
      for (const one of Object.values(doors)) listen(one);
      if (here) nextChore = Math.min(nextChore, stage.elapsed + rnd(0.25, 0.6));
    }
    if (generator !== undefined) {
      genset ??= play("generator", 0, { pan: side(generator), cut: 6500, loop: true, out: door("gen", cellar) });
      if (genset) {
        target(genset.amp.gain, 0.11 * run, 0.07);
        target(genset.node.playbackRate, 0.4 + 0.6 * run, 0.09);
        target(genset.lr.pan, side(generator), 0.06);
      }
    }
    if (radio !== undefined) {
      receiver ??= play("radio", 0, { pan: side(radio), cut: 5200, loop: true, out: door("radio", cellar) });
      if (receiver) {
        target(receiver.amp.gain, 0.034, 0.2);
        target(receiver.lr.pan, side(radio), 0.06);
      }
    }
    if (cut) {
      play("lamp", 0.2, { rate: 0.5, cut: 1900, out: cellar.amp });
      crumble(0.5);
    }
    for (const { x, tube } of clicks)
      play("lamp", tube ? 0.075 : 0.06, { pan: side(x), rate: (tube ? 1.25 : 0.95) * rnd(0.93, 1.07), out: cellar.amp });
    chores();
  }
  // Which room, how loud, and whether it needs electricity.
  const household = {
    hum: { room: "bench", vol: 0.2, wired: true },
    miners: { room: "gpu", vol: 0.34, wired: true },
    snore: { room: "bunk", vol: 0.2 },
    purr: { room: "radio", vol: 0.085 },
  };
  const jobs = [
    { name: "ratchet", room: "bench", vol: 0.34, wait: 3.2 },
    { name: "wrench", room: "bench", vol: 0.32, wait: 3.4 },
    { name: "pliers", room: "bench", vol: 0.3, wait: 3 },
    { name: "solder", room: "bench", vol: 0.42, wait: 2.4, wired: true },
    { name: "drip0", room: "bunk", vol: 0.32, wait: 2.6 },
    { name: "bed", room: "bunk", vol: 0.24, wait: 4 },
    { name: "tuning", room: "radio", vol: 0.13, wait: 4 },
    { name: "squelch", room: "radio", vol: 0.12, wait: 2.4 },
    { name: "beep", room: "gpu", vol: 0.1, wait: 2.6, wired: true },
    { name: "drip1", room: "gpu", vol: 0.3, wait: 2.6 },
    { name: "drip2", room: "gen", vol: 0.3, wait: 2.6 },
  ];
  // Where a room is; undefined when a narrow screen leaves it out. The scene may not tell, then its usual place is assumed.
  const usual = { gen: -0.75, bunk: -0.4, radio: 0, bench: 0.4, gpu: 0.75 };
  const panOf = (name) => (!places ? usual[name] : places[name] === undefined ? undefined : side(places[name]));
  // What can only be heard down there.
  function chores() {
    for (const [name, { room: where, vol, wired }] of Object.entries(household)) {
      const pan = panOf(where);
      if (!below || pan === undefined) {
        stop(indoors[name], 0.16);
        indoors[name] = null;
        continue;
      }
      indoors[name] ??= play(name, 0, { pan, cut: 9000, loop: true, out: door(where, room) });
      if (!indoors[name]) continue;
      target(indoors[name].amp.gain, vol * (wired ? power : 1), 0.12);
      if (name === "miners") target(indoors[name].node.playbackRate, 0.55 + 0.45 * power, 0.35);
    }
    if (!below || stage.elapsed < nextChore) return;
    const free = jobs.filter((job) => job.name !== lastChore && panOf(job.room) !== undefined && !(job.wired && power < 0.7));
    // Mostly somebody in this very room; now and then a noise from behind the curtain.
    const mine = free.filter((job) => job.room === here),
      from = mine.length && Math.random() < 0.82 ? mine : free;
    const job = from[Math.floor(Math.random() * from.length)];
    if (!job) return;
    lastChore = job.name;
    play(job.name, job.vol * rnd(0.75, 1.1), { pan: panOf(job.room) + rnd(-0.08, 0.08), rate: rnd(0.94, 1.06), out: door(job.room, room) });
    nextChore = stage.elapsed + job.wait * rnd(0.8, 1.7);
  }
  // Dust from the ceiling after a blast overhead.
  function crumble(force, pan = rnd(-0.5, 0.5)) {
    if (below) play(Math.random() < 0.5 ? "dust" : "grit", force * rnd(0.7, 1), { pan, rate: rnd(0.85, 1.1), delay: rnd(0.15, 0.4), out: room.amp });
  }
  // ---- Voices ----
  const decks = {};
  // All lines of a voice: the user's own recordings or ours.
  function script(who) {
    const { voice, lines, about = {}, own } = cast[who];
    if (own) return own;
    const topicOf = (i) => Object.keys(about).find((key) => about[key].includes(i));
    return Array.from({ length: lines }, (_, i) => ({ clip: "glosy/" + voice + i, topic: topicOf(i) }));
  }
  // The next line of a voice. The whole set goes round before anything is repeated.
  function draw(who, topic) {
    const all = script(who);
    let fit = all.filter((line) => line.topic === topic);
    if (!fit.length) {
      topic = undefined;
      fit = all.filter((line) => !line.topic);
    }
    fit = fit.filter(({ clip }) => clips[clip]);
    if (!fit.length) return null;
    const deck = (decks[who + (topic ?? "")] ??= { left: [], last: null });
    deck.left = deck.left.filter((clip) => clips[clip]);
    if (!deck.left.length) {
      deck.left = fit.map(({ clip }) => clip).filter((clip) => clip !== deck.last || fit.length === 1);
      for (let i = deck.left.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [deck.left[i], deck.left[j]] = [deck.left[j], deck.left[i]];
      }
    }
    return (deck.last = deck.left.pop());
  }
  // Even at the edge of the screen the words must stay clear.
  const spoken = (near) => 0.62 * (0.5 + 0.5 * near);
  // One person at a time: whoever comes in too early waits up to 2 s, or keeps it to himself.
  function talk(near, pan) {
    if (speaker && voices.has(speaker)) {
      target(speaker.lr.pan, clamp(pan * 0.8), 0.08);
      target(speaker.amp.gain, spoken(near), 0.1);
    }
    if (!waiting || ac.currentTime < silence) return;
    const { who, topic, at } = waiting;
    const clip = stage.elapsed - at < 2 && cast[who] ? draw(who, topic) : null;
    // Still loading: try again in the next frame.
    if (!clip && stage.elapsed - at < 2 && cast[who]) return;
    waiting = null;
    if (!clip) return;
    speaker = play(clip, spoken(near), { pan: pan * 0.8, cut: 14000 });
    silence = ac.currentTime + clips[clip].duration + 0.25;
  }
  function frame(pose, age, view) {
    if (!live) return;
    const fresh = pass !== stage.passStart;
    if (fresh) {
      pass = stage.passStart;
      steps = [];
      waiting = null;
      stop(motor, 0.047);
      motor = null;
    }
    const closeness = (x, reach, far) => Math.max(0, Math.min(1, (x + far) / reach, (stage.w - x + far) / reach));
    const pan = side(pose.x);
    const near = pose.out ? 0 : closeness(pose.x, stage.w * 0.21 + 100, 100) * (1 - 0.38 * pan * pan);
    engine(pan, near, pose);
    (stage.current.feet?.(age, view) ?? []).forEach(({ x, beat, vol }, i) => {
      const step = Math.floor(beat),
        distance = closeness(x, 100, 24);
      if (step > steps[i] && distance > 0)
        play("boot" + ((step + i) % 4), vol * distance, { pan: side(x), rate: rnd(0.84, 1.08), cut: 5500 });
      steps[i] = step;
    });
    const crossed = (at) => prev >= 0 && prev < at && stage.elapsed >= at && stage.elapsed - prev < 0.15;
    for (let j = 0; j < 6; j++) {
      const d = j % 3,
        at = stage.salvoStart + stage.blastOffsets[j];
      const pos = (stage.plans[stage.cycle][j] - 0.5) * 1.78;
      if (crossed(at)) play("rush", [0.032, 0.059, 0.11][d], { pan: pos, rate: rnd(0.88, 1.12), cut: [1700, 2900, 6800][d] });
      if (crossed(at + stage.fallTime(d))) {
        play(["far", "far", "boom"][d], [0.34, 0.45, 0.63][d], {
          pan: pos,
          rate: rnd(0.89, 1.07),
          cut: [700, 2200, 7900][d],
          delay: [0.29, 0.135, 0.022][d],
        });
        if (d === 2) crumble(0.34, pos * 0.6);
      }
    }
    if (!fresh)
      for (const cue of stage.current.cues ?? []) {
        if (!crossed(stage.passStart + cue.at)) continue;
        if (cue.when && !cue.when(view)) continue;
        const real = original(stage.current.id, cue.own ?? cue.name);
        if (real) play(real, cue.vol * near, { pan, rate: rnd(0.98, 1.02), cut: 15000 });
        else if (cue.span) volley(cue, near, pan);
        else play(cue.name, cue.vol * near, { pan, rate: cue.rate * rnd(0.94, 1.06), cut: cue.cut });
      }
    // A slow frame may spoil a shot, but not a joke.
    const due = (at) => prev >= 0 && prev < at && stage.elapsed >= at && stage.elapsed - at < 1;
    // An `extra` remark is only made by a voice that has a line for that very moment.
    const able = (who, topic) => script(who).some((line) => line.topic === topic);
    for (const { at, who, topic, extra } of stage.current.talk ?? [])
      if (due(stage.passStart + at) && (!extra || able(who, topic))) waiting ??= { who, topic, at: stage.elapsed };
    talk(near, pan);
    // Flares under parachutes hiss as long as they burn.
    for (const flare of stage.torches) {
      if (!fizzing.has(flare)) {
        const v = play("sizzle", 0, { pan: side(flare.at), cut: 5200, loop: true });
        if (v) fizzing.set(flare, v);
      }
      const v = fizzing.get(flare);
      if (!v) continue;
      target(v.amp.gain, 0.05 * flare.power, 0.12);
      target(v.lr.pan, side(flare.at), 0.1);
    }
    for (const [flare, v] of fizzing)
      if (!stage.torches.includes(flare)) {
        stop(v, 0.2);
        fizzing.delete(flare);
      }
    for (const s of stage.skyPass.shots) {
      if (crossed(stage.skyPass.start + s.delay)) {
        const far = s.depth === "far",
          v = play("rush", far ? 0.05 : 0.102, { pan: -s.direction * 0.81, rate: rnd(0.79, 1.2), cut: far ? 1200 : 4700 });
        if (v) v.lr.pan.linearRampToValueAtTime(s.direction * 0.81, ac.currentTime + 0.32);
      }
    }
    prev = stage.elapsed;
  }
  function audioAvailability() {
    document.getElementById("mixer").hidden = preference.matches || location.protocol === "file:";
  }
  preference.addEventListener("change", audioAvailability);
  audioAvailability();
  level.value = sceneMemory?.getItem("scene.volume") ?? level.value;
  // On until somebody mutes it.
  if (sceneMemory && !preference.matches && sceneMemory.getItem("scene.sound") !== "false") setEnabled(true);
  else ui();
  // Muting one tab mutes the others. Storage events only reach the tabs that did not write.
  if (sceneMemory)
    window.addEventListener("storage", ({ key, newValue }) => {
      if (key === "scene.volume" && newValue !== null) {
        level.value = newValue;
        if (live) target(master.gain, gain(), 0.025);
      }
      if (key === "scene.sound" && newValue !== null && wanted !== (newValue === "true") && !preference.matches)
        setEnabled(newValue === "true");
    });
  function hit(name, vol, x = stage.w / 2, rate = 1, cut = 9000, by = null) {
    const pan = ((2 * x) / stage.w - 1) * 0.9;
    const real = by && original(by, name);
    if (name === "boom" && vol > 0.35) crumble(vol * 0.6, pan);
    if (real) return play(real, vol, { pan, rate: rnd(0.97, 1.03), cut: 15000 });
    return play(name, vol, { pan, rate: rate * rnd(0.93, 1.08), cut });
  }
  return { frame, sync, hit, bunker: bunkerNoise };
}
