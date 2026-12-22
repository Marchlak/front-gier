"use strict";
// The bunker under the road: up to five rooms, lit only by their own lamps, and a power supply that fails when a shell lands above.
function createBunker({ brush, noise, rig }) {
  const kit = landscapeKit(noise),
    { mix } = kit,
    squad = createSquad(rig),
    { sit, person } = squad,
    { smooth, blob } = motionArt;
  const clamp = (n) => Math.max(0, Math.min(1, n));
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((n) => (n + 0.5) / 16);
  const NEED = { gen: 104, bunk: 130, radio: 152, bench: 128, gpu: 126 };
  const WALL = {
    gen: ["#4d3f48", "#3b3140", "#6a5358"],
    bunk: ["#604840", "#4a3735", "#805b49"],
    radio: ["#65464a", "#4d3339", "#8a5c59"],
    bench: ["#565058", "#423d48", "#746b72"],
    gpu: ["#3f4257", "#313447", "#5a5f7a"],
  };
  const map = document.createElement("canvas"),
    mapCtx = map.getContext("2d");
  let S = null;

  // ---- Power ----
  const grid = { at: -99, off: 0, busy: 0, dipAt: -99, dip: 0 };
  // A strong shock cuts the light, a weak one only dims it. Either way the lamps start to swing.
  function jolt(amount, t) {
    if (!S) return;
    S.lamps.forEach(
      (l, i) => (l.spin += amount * 7.5 * (i % 2 ? 1 : -1) * (0.75 + 0.5 * Math.abs(Math.sin(t * 7 + i)))),
    );
    if (t - grid.at < grid.busy) return;
    // A direct hit always cuts the power, a salvo further away at most once in 7 s.
    if (amount >= 0.45 || (amount >= 0.24 && t - grid.at > 7))
      Object.assign(grid, { at: t, off: 0.3 + amount * 1.3, busy: 0.3 + amount * 1.3 + 1.7 });
    else Object.assign(grid, { dipAt: t, dip: Math.min(0.75, amount * 5) });
  }
  // Attempts to come back: [from, to, brightness]. Never more than three flashes a second.
  const RETURN = {
    bulb: [
      [0, 0.12, 0.6],
      [0.12, 0.44, 0.03],
      [0.44, 0.58, 0.8],
      [0.58, 0.96, 0.12],
    ],
    tube: [
      [0.3, 0.37, 0.45],
      [0.37, 0.8, 0.02],
      [0.8, 0.88, 0.6],
      [0.88, 1.35, 0.05],
    ],
    led: [[0, 1.25, 0]],
  };
  function level(kind, order, t) {
    if (kind === "flame") return 0.86 + 0.08 * Math.sin(t * 11 + order) + 0.06 * Math.sin(t * 17.3);
    if (kind === "battery") return 1;
    const since = t - grid.at,
      after = since - grid.off - order * 0.07;
    if (since >= 0 && since < grid.off + 5) {
      // A filament cools down for a moment, tubes and LEDs go out at once.
      if (after < 0) return kind === "bulb" ? Math.max(0, 1 - since / 0.16) ** 2 : 0;
      const plan = RETURN[kind],
        step = plan.find(([a, b]) => after >= a && after < b);
      if (step) return step[2];
      if (after < plan[0][0]) return 0;
      return Math.min(1, 0.55 + (after - plan.at(-1)[1]) * 2.2);
    }
    const low = t - grid.dipAt,
      sag = low >= 0 && low < 0.9 ? grid.dip * Math.exp(-low * 4) * (0.6 + 0.4 * Math.cos(low * 16)) : 0;
    return clamp(1 - sag - (kind === "bulb" ? 0.02 + 0.02 * Math.sin(t * 21 + order) : 0));
  }
  const engine = (t) => {
    const a = t - grid.at;
    return a < 0 || a > grid.off + 1.4 ? 1 : a < grid.off ? Math.max(0.12, 1 - a * 5) : 0.35 + 0.46 * (a - grid.off);
  };

  function plan(w) {
    const pick = [];
    let sum = 0;
    for (const id of ["radio", "bench", "bunk", "gpu", "gen"])
      if (!pick.length || sum + NEED[id] <= w + 14) (pick.push(id), (sum += NEED[id]));
    const order = ["gen", "bunk", "radio", "bench", "gpu"].filter((id) => pick.includes(id)),
      extra = (w - sum) / order.length;
    let x = 0;
    return Object.fromEntries(
      order.map((id) => {
        const room = { x: Math.round(x), wide: Math.round(x + NEED[id] + extra) - Math.round(x) };
        x += NEED[id] + extra;
        room.cx = room.x + room.wide / 2;
        return [id, room];
      }),
    );
  }
  const tools = (ctx) => {
    const b = brush(ctx);
    const line = (x0, y0, x1, y1, color, wide = 1) => {
      const n = Math.max(1, Math.round(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
      for (let i = 0; i <= n; i++) b.box(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, wide, 1, color);
    };
    const crate = (x, y, wide, tall, p = ["#4d3a37", "#7a5440", "#c08a58", "#2f2430"]) => {
      b.box(x, y - tall, wide, tall, p[0]);
      b.box(x + 1, y - tall + 1, wide - 2, tall - 2, p[1]);
      for (let j = 4; j < tall - 1; j += 4) b.box(x + 1, y - tall + j, wide - 2, 1, p[0]);
      b.box(x, y - tall, wide, 1, p[2]);
      b.box(x + 2, y - tall, 2, tall, p[0]);
      b.box(x + wide - 4, y - tall, 2, tall, p[0]);
      b.box(x + wide - 1, y - tall, 1, tall, p[2]);
      b.box(x, y, wide, 1, p[3]);
    };
    return { ...b, line, crate };
  };
  function at(ctx, x, y, turn, paint) {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    if (turn < 0) ctx.scale(-1, 1);
    paint(ctx);
    ctx.restore();
  }

  function paint({ ctx, w, h, ground }) {
    const { box, poly, line, crate } = tools(ctx),
      r = noise(515),
      top = ground + 5,
      floor = h - 5,
      ceil = Math.max(ground + 15, floor - 60),
      rooms = plan(w),
      list = Object.values(rooms);
    S = { w, h, ground, ceil, floor, rooms, lamps: [], slabs: [], doors: [], fan: 0, fanSpeed: 22, last: null };
    const slab = (x0, x1, y, pass = 0.42) => S.slabs.push({ x0, x1, y, pass });

    // Earth: turf, layers of clay, stones, roots.
    for (let x = 0; x < w; x++) {
      const y = top + Math.round(1.2 * Math.sin(x * 0.05) + 0.8 * Math.sin(x * 0.19));
      box(x, y, 1, h - y, "#2b202b");
      box(x, y, 1, 1, "#8a5a4c");
      box(x, y + 1, 1, 1 + r() * 2, "#553c41");
      if (ceil - y > 14)
        (box(x, y + 13 + 2 * Math.sin(x * 0.03), 1, 2, "#3a2a33"),
          box(x, y + 24 + 2 * Math.sin(x * 0.05), 1, 1, "#46323a"));
      if (r() < 0.34) box(x, y - 1 - r() * 3, 1, 3, r() < 0.4 ? "#6b5c46" : r() < 0.6 ? "#4a3d3e" : "#8d6a50");
    }
    for (let i = 0; i < w * 0.05 * (ceil - top); i++)
      box(r() * w, top + 3 + r() * (ceil - top - 7), 1 + r() * 4, 1 + r() * 2, r() < 0.4 ? "#5a464a" : "#1d1621");
    for (let i = 0; i < w / 46; i++) {
      let x = r() * w;
      const long = 4 + r() * 6;
      for (let j = 0; j < long; j++) box((x += (r() - 0.5) * 1.6), top + 2 + j, 1, 1, "#6b4b41");
    }

    for (const [id, room] of Object.entries(rooms)) {
      const [face, dark, light] = WALL[id],
        x0 = room.x + 3,
        x1 = room.x + room.wide - 3;
      box(room.x, ceil - 5, room.wide, floor - ceil + 10, "#6d5b5c"); // reinforced concrete
      box(room.x, ceil - 5, room.wide, 1, "#a87a68");
      for (let i = 0; i < room.wide; i += 7) box(room.x + i + r() * 5, ceil - 4 + r() * 3, 2, 1, "#4f4146");
      for (let i = 4; i < room.wide; i += 16) box(room.x + i, ceil - 2, 1, 1, "#9a5a42");
      box(x0, ceil, x1 - x0, floor - ceil, face);
      if (id === "radio")
        for (let y = ceil, n = 0; y < floor; y += 4, n++) {
          box(x0, y + 3, x1 - x0, 1, dark);
          for (let x = x0 + (n % 2) * 4; x < x1; x += 8)
            (box(x, y, 1, 3, dark), r() < 0.14 && box(x + 1, y, 6, 3, light));
        }
      else if (id === "bunk")
        for (let x = x0; x < x1; x += 7) {
          box(x, ceil, 1, floor - ceil, dark);
          box(x + 1, ceil, 1, floor - ceil, light);
          if (r() < 0.6) box(x + 3, ceil + 5 + r() * 40, 2, 1, dark);
        }
      else if (id === "gen" || id === "gpu")
        for (let x = x0; x < x1; x += 3)
          (box(x, ceil, 1, floor - ceil, dark), x % 2 && box(x + 1, ceil, 1, floor - ceil, light));
      else {
        for (let y = ceil + 11; y < floor; y += 12) box(x0, y, x1 - x0, 1, dark);
        for (let x = x0 + 14; x < x1; x += 22) box(x, ceil, 1, floor - ceil, dark);
        for (let i = 0; i < 9; i++) box(x0 + r() * (x1 - x0 - 5), ceil + r() * 48, 2 + r() * 4, 1, light);
      }
      // Damp below the ceiling, beams, floor.
      for (let i = 0; i < 5; i++) {
        const x = x0 + r() * (x1 - x0 - 4);
        for (let j = 0; j < 5 + r() * 9; j++) box(x + (j % 3 === 2 ? 1 : 0), ceil + j, 1 + (j < 4), 1, dark);
      }
      for (let x = x0 + 8; x < x1 - 4; x += 30) (box(x, ceil, 4, 3, "#80594a"), box(x, ceil + 2, 4, 1, "#33262b"));
      box(x0, floor, x1 - x0, 5, "#4a363a");
      box(x0, floor, x1 - x0, 1, "#a87558");
      for (let x = x0 + 5; x < x1; x += 11) box(x, floor + 1, 1, 4, "#2f222b");
    }
    // Doorways: some open, some with a blanket. Light gets through the open ones only.
    list.slice(1).forEach((room, i) => {
      const x = room.x,
        curtain = i % 2 === 0;
      S.doors.push({ x, pass: curtain ? 0.1 : 0.8 });
      box(x - 7, floor - 40, 14, 40, curtain ? "#241c29" : "#57454a");
      if (!curtain) (box(x - 1, floor - 40, 2, 40, "#66525480"), box(x - 7, floor - 40, 14, 2, "#33272f"));
      box(x - 8, floor - 42, 16, 2, "#9a786a");
      box(x - 8, floor - 41, 1, 41, "#7d6162");
      box(x + 7, floor - 41, 1, 41, "#9a786a");
      if (curtain)
        for (let j = 0; j < 12; j++)
          box(x - 6 + j, floor - 40, 1, 34 + (j % 4), j % 4 === 0 ? "#454a45" : j % 4 === 2 ? "#7c8165" : "#626750");
    });
    // A cable along the ceiling.
    for (let x = 0; x < w; x++)
      (box(x, ceil + 4 + Math.round(2 * Math.abs(Math.sin(x * 0.07))), 1, 1, "#1b1620"),
        x % 45 < 1 && box(x, ceil + 2, 2, 4, "#8a675c"));

    const has = (id, draw) => rooms[id] && draw(rooms[id].x, rooms[id].wide);
    const lamp = (o) =>
      S.lamps.push({
        order: S.lamps.length,
        swing: 0,
        spin: 0,
        cord: 0,
        shaded: true,
        reach: 46,
        power: 1,
        bounce: 0.12,
        points: [[0, 0]],
        ...o,
      });
    has("gen", (x) => {
      box(x + 70, ceil + 12, 16, 20, "#20202b");
      box(x + 71, ceil + 13, 14, 18, "#6b7078");
      box(x + 71, ceil + 13, 14, 1, "#b8b6b4");
      box(x + 74, ceil + 16, 3, 7, "#23232d");
      box(x + 80, ceil + 16, 3, 7, "#23232d");
      box(x + 75, ceil + 17, 1, 3, "#e0523f");
      box(x + 81, ceil + 17, 1, 3, "#e0523f");
      box(x + 74, ceil + 26, 9, 2, "#e0a24e");
      line(x + 78, ceil + 5, x + 78, ceil + 12, "#1b1620");
      for (const [i, c] of [
        [66, "#9c4a3f"],
        [78, "#7a7d50"],
      ]) {
        box(x + i, floor - 14, 10, 14, "#1d1822");
        box(x + i + 1, floor - 13, 8, 12, c);
        box(x + i + 1, floor - 13, 8, 1, "#f0a56a");
        line(x + i + 2, floor - 10, x + i + 7, floor - 3, "#1d1822");
        line(x + i + 7, floor - 10, x + i + 2, floor - 3, "#1d1822");
        box(x + i + 2, floor - 16, 5, 2, "#1d1822");
      }
      box(x + 5, ceil + 6, 3, floor - ceil - 6, "#6a5550");
      box(x + 7, ceil + 6, 1, floor - ceil - 6, "#b08268");
      box(x + 17, ground - 6, 4, floor - ground - 18, "#4a3f45");
      box(x + 20, ground - 6, 1, floor - ground - 18, "#b07c62");
      box(x + 15, ground - 8, 8, 3, "#5f5054");
      box(x + 15, ground - 8, 8, 1, "#d69a74");
      // A caged lamp above the generator.
      lamp({
        id: "gen",
        room: rooms.gen,
        look: "cage",
        kind: "bulb",
        x: x + 47,
        y: ceil + 12,
        tint: [1, 0.68, 0.38],
        reach: 40,
      });
      slab(x + 13, x + 53, floor - 22);
    });
    has("bunk", (x, wide) => {
      const bx = x + 14;
      for (const i of [0, 60])
        (box(bx + i, floor - 45, 3, 45, "#2a1f26"), box(bx + i + 1, floor - 45, 1, 45, "#b98056"));
      for (const y of [floor - 30, floor - 10]) {
        box(bx, y, 62, 3, "#7d5440");
        box(bx, y, 62, 1, "#cc9462");
        box(bx + 3, y - 4, 57, 4, "#8b8576");
        box(bx + 3, y - 4, 57, 1, "#c7bb9e");
        slab(bx, bx + 62, y);
      }
      box(bx + 6, floor - 43, 15, 10, "#565d49");
      box(bx + 6, floor - 43, 15, 1, "#b3b07a");
      box(bx + 9, floor - 40, 9, 5, "#444b3d");
      box(bx + 44, floor - 40, 14, 6, "#8a5347");
      box(bx + 44, floor - 40, 14, 1, "#d68a62");
      box(bx + 48, floor - 40, 1, 6, "#5a3837");
      box(bx + 54, floor - 40, 1, 6, "#5a3837");
      line(bx + 66, floor - 44, bx + 70, floor, "#7d5440", 2);
      for (let j = 8; j < 42; j += 8) box(bx + 62, floor - j, 8, 1, "#c98f60");
      for (const i of [30, 38])
        (box(bx + i, floor - 6, 4, 5, "#5a4036"),
          box(bx + i, floor - 2, 6, 2, "#5a4036"),
          box(bx + i, floor - 6, 4, 1, "#b98056"));
      const px = x + wide - 36;
      box(px, ceil + 10, 20, 15, "#1f1a25");
      box(px + 1, ceil + 11, 18, 13, "#d6966b");
      poly(
        [
          [px + 1, ceil + 24],
          [px + 7, ceil + 15],
          [px + 11, ceil + 19],
          [px + 14, ceil + 16],
          [px + 19, ceil + 24],
        ],
        "#6b5872",
      );
      box(px + 13, ceil + 12, 3, 3, "#ffe8b0");
      box(px - 5, floor - 25, 29, 2, "#9a694c");
      box(px - 5, floor - 25, 29, 1, "#d99a66");
      slab(px - 5, px + 24, floor - 25, 0.6);
      for (const [i, c] of [
        [-3, "#8d8f96"],
        [2, "#b55a48"],
        [7, "#8d8f96"],
        [14, "#6d805c"],
        [19, "#c99a56"],
      ])
        (box(px + i, floor - 31, 4, 6, c),
          box(px + i, floor - 31, 4, 1, "#f0dab4"),
          box(px + i, floor - 29, 4, 2, mix(c, "#1b1520", 0.35)));
      crate(px - 2, floor, 24, 12);
      S.lantern = [px + 9, floor - 12];
      lamp({
        id: "bunk",
        room: rooms.bunk,
        look: "shade",
        kind: "bulb",
        x: bx + 70,
        y: ceil,
        cord: 9,
        tint: [1, 0.75, 0.44],
        reach: 42,
      });
      // The paraffin lamp does not need the generator.
      lamp({
        id: "lantern",
        room: rooms.bunk,
        look: "none",
        kind: "flame",
        x: px + 9,
        y: floor - 17,
        tint: [1, 0.55, 0.24],
        reach: 17,
        shaded: false,
        power: 0.85,
        bounce: 0.03,
      });
    });
    has("radio", (x, wide) => {
      const mx = x + 14;
      box(mx, ceil + 8, 40, 26, "#2a1f26");
      box(mx + 1, ceil + 9, 38, 24, "#d6b888");
      box(mx + 1, ceil + 9, 38, 1, "#f7e0b0");
      for (let i = 0; i < 9; i++) {
        let y = ceil + 12 + r() * 17,
          px = mx + 2 + r() * 10;
        for (let j = 0; j < 12 + r() * 16; j++)
          box(px + j, (y += (r() - 0.5) * 0.9), 1, 1, i % 3 ? "#b0966a" : "#7f9fa0");
      }
      for (let i = 0; i < 8; i++) box(mx + 4 + r() * 30, ceil + 12 + r() * 17, 2 + r() * 3, 1 + r() * 2, "#a08a62");
      line(mx + 6, ceil + 27, mx + 17, ceil + 14, "#c44a3e");
      line(mx + 17, ceil + 14, mx + 33, ceil + 23, "#c44a3e");
      for (const [i, j] of [
        [6, 27],
        [17, 14],
        [33, 23],
      ])
        (box(mx + i - 1, ceil + j - 1, 3, 3, "#1f1a25"), box(mx + i, ceil + j - 1, 2, 2, "#ff6a50"));
      const tx = x + 74,
        tw = wide - 90;
      box(tx, floor - 21, tw, 3, "#8a5c48");
      box(tx, floor - 21, tw, 1, "#e0a570");
      box(tx + 3, floor - 18, 3, 18, "#583c3a");
      box(tx + tw - 7, floor - 18, 3, 18, "#583c3a");
      slab(tx, tx + tw, floor - 21);
      box(tx + 14, floor - 45, 30, 24, "#1c1a24");
      box(tx + 15, floor - 44, 28, 22, "#5a6152");
      box(tx + 15, floor - 44, 28, 1, "#b8b888");
      box(tx + 42, floor - 44, 1, 22, "#7d8469");
      for (const y of [-38, -28]) box(tx + 17, floor + y, 24, 7, "#2c302e");
      for (let i = 0; i < 4; i++)
        (box(tx + 19 + i * 6, floor - 26, 3, 3, "#a09c7c"), box(tx + 20 + i * 6, floor - 26, 1, 1, "#1c1a24"));
      box(tx + 40, ceil + 4, 1, floor - 45 - ceil - 4, "#c7ba92");
      box(tx + 4, floor - 26, 5, 5, "#a0a6ac");
      box(tx + 4, floor - 26, 5, 1, "#eeefe4");
      box(tx + 9, floor - 25, 1, 3, "#a0a6ac");
      S.scope = [tx + 18, floor - 37];
      lamp({
        id: "radio",
        room: rooms.radio,
        look: "shade",
        kind: "bulb",
        x: x + Math.round((34 + wide) / 2),
        y: ceil,
        cord: 8,
        tint: [1, 0.76, 0.46],
        reach: 48,
      });
      lamp({
        id: "scope",
        room: rooms.radio,
        look: "none",
        kind: "battery",
        x: tx + 22,
        y: floor - 34,
        tint: [0.3, 1, 0.55],
        reach: 11,
        shaded: false,
        power: 0.7,
        bounce: 0.02,
      });
      // The radio aerial comes out on the surface.
      box(tx + 40, ground - 25, 1, ceil - ground + 25, "#d6b58a");
      box(tx + 38, ground - 20, 5, 1, "#a88668");
      box(tx + 37, ground - 14, 7, 1, "#a88668");
      for (const i of [-5, 1])
        (box(tx + 38 + i, ground, 7, 5, "#3a3338"),
          box(tx + 39 + i, ground, 5, 4, "#836d5c"),
          box(tx + 39 + i, ground, 5, 1, "#cc9870"));
    });
    has("bench", (x) => {
      box(x + 66, ceil + 9, 50, 22, "#2a2328");
      box(x + 67, ceil + 10, 48, 20, "#7a5e4e");
      box(x + 67, ceil + 10, 48, 1, "#b98a64");
      for (let i = 1; i < 48; i += 4) for (let j = 3; j < 19; j += 4) box(x + 67 + i, ceil + 10 + j, 1, 1, "#574239");
      box(x + 72, ceil + 14, 2, 13, "#cc9462");
      box(x + 69, ceil + 13, 8, 4, "#454752");
      box(x + 69, ceil + 13, 8, 1, "#c6c8cd");
      box(x + 82, ceil + 16, 2, 11, "#b9bdc3");
      box(x + 80, ceil + 13, 2, 4, "#b9bdc3");
      box(x + 84, ceil + 13, 2, 4, "#b9bdc3");
      box(x + 81, ceil + 16, 4, 2, "#eff0ec");
      box(x + 90, ceil + 13, 3, 5, "#b95344");
      for (let j = 0; j < 12; j++) box(x + 91 + j * 0.45, ceil + 18 + j * 0.8, 3, 1, j % 2 ? "#9fa5ab" : "#dfe2e2");
      for (const [i, c] of [
        [102, "#d99f50"],
        [106, "#b95344"],
        [110, "#6f8f9c"],
      ])
        (box(x + i, ceil + 13, 2, 5, c),
          box(x + i, ceil + 13, 1, 5, mix(c, "#ffe0b0", 0.4)),
          box(x + i, ceil + 18, 1, 7, "#c9ccd0"));
      const tx = x + 56;
      box(tx, floor - 22, 60, 4, "#7d5644");
      box(tx, floor - 22, 60, 1, "#e6aa70");
      box(tx + 3, floor - 18, 4, 18, "#533a38");
      box(tx + 52, floor - 18, 4, 18, "#533a38");
      box(tx + 6, floor - 8, 48, 2, "#6b483e");
      slab(tx, tx + 60, floor - 22);
      box(tx + 6, floor - 23, 44, 1, "#4f6b62"); // service mat
      crate(tx + 12, floor - 8, 20, 9, ["#33382f", "#626a4e", "#b3ae76", "#1d1822"]);
      // A graphics card waiting for repair and a chest of drawers.
      box(tx + 35, floor - 16, 15, 8, "#262733");
      box(tx + 36, floor - 15, 13, 6, "#4a4d5e");
      box(tx + 38, floor - 14, 4, 4, "#1d1e28");
      box(tx + 44, floor - 14, 4, 4, "#1d1e28");
      box(tx + 35, floor - 8, 13, 1, "#d6a850");
      box(x + 11, floor - 26, 15, 26, "#2a2830");
      for (let j = 0; j < 4; j++)
        (box(x + 12, floor - 25 + j * 6, 13, 5, "#6a705a"),
          box(x + 12, floor - 25 + j * 6, 13, 1, "#a8ab84"),
          box(x + 17, floor - 23 + j * 6, 3, 1, "#24232b"));
      // A fluorescent tube above the bench.
      lamp({
        id: "bench",
        room: rooms.bench,
        look: "tube",
        kind: "tube",
        x: x + 88,
        y: ceil + 5,
        tint: [0.84, 0.95, 1],
        reach: 44,
        points: [
          [-22, 0],
          [-8, 0],
          [8, 0],
          [22, 0],
        ],
        power: 1.05,
      });
    });
    has("gpu", (x) => {
      const gx = x + 14;
      box(gx - 2, ceil + 8, 62, floor - ceil - 8, "#1b1b26");
      for (let q = 0; q < 3; q++) {
        const y = ceil + 11 + q * 14;
        box(gx - 2, y + 11, 62, 2, "#6b6e7a");
        box(gx - 2, y + 11, 62, 1, "#a0a3ae");
        slab(gx - 2, gx + 60, y + 11, 0.6);
        for (let c = 0; c < 4; c++) {
          box(gx + c * 14 + 1, y, 13, 10, "#4a4d5e");
          box(gx + c * 14 + 1, y, 13, 1, "#a5a9bd");
          box(gx + c * 14 + 12, y + 1, 1, 9, "#8a5f4a");
        }
        lamp({
          id: "led" + q,
          room: rooms.gpu,
          look: "none",
          kind: "led",
          x: gx + 29,
          y: y + 3,
          tint: [0.36, 0.6, 1],
          reach: 24,
          shaded: false,
          power: 0.62,
          bounce: 0.05,
          points: [
            [-20, 0],
            [0, 0],
            [20, 0],
          ],
        });
      }
      const lx = (S.ladder = x + 100);
      box(lx - 3, ground + 3, 21, ceil - ground - 2, "#241c25");
      for (let y = ground + 2; y < floor; y++) (box(lx, y, 2, 1, "#6e6064"), box(lx + 13, y, 2, 1, "#c08a68"));
      for (let y = ground + 4; y < floor - 2; y += 6) (box(lx, y, 15, 1, "#d69c6e"), box(lx, y + 1, 15, 1, "#2f252b"));
      line(lx + 17, ground + 2, lx + 27, ground - 11, "#7b7f82", 3);
      line(lx + 17, ground + 1, lx + 27, ground - 12, "#dba986");
      for (const i of [-23, -16, -9, 20, 27])
        (box(lx + i, ground, 9, 5, "#3a3338"),
          box(lx + i + 1, ground, 7, 4, "#836d5c"),
          box(lx + i + 1, ground, 7, 1, "#cc9870"));
      for (const i of [-19, -12])
        (box(lx + i, ground - 4, 9, 5, "#3a3338"),
          box(lx + i + 1, ground - 4, 7, 4, "#8d7562"),
          box(lx + i + 1, ground - 4, 7, 1, "#dba67c"));
      // Daylight or moonlight through the open hatch: a narrow, slanting shaft.
      for (const [id, tint] of [
        ["day", [1, 0.74, 0.5]],
        ["moon", [0.42, 0.55, 1]],
      ])
        lamp({
          id,
          room: rooms.gpu,
          look: "none",
          kind: "battery",
          x: lx + 8,
          y: ceil - 9,
          tint,
          reach: 62,
          shaded: false,
          power: 0,
          bounce: 0,
          points: [
            [-4, 0],
            [0, 0],
            [4, 0],
          ],
          aim: [-0.3, 0.95],
        });
    });
    map.width = w;
    map.height = h - ceil;
    S.lamps.forEach(bake);
  }

  // ---- Light map: every lamp is baked once, with shadows of shelves, tables and walls ----
  function bake(l) {
    const { ceil, floor, h, slabs, doors } = S,
      x0 = Math.round(l.room.x - 74),
      wide = l.room.wide + 148,
      tall = h - ceil,
      image = document.createElement("canvas");
    image.width = wide;
    image.height = tall;
    const g = image.getContext("2d"),
      data = g.createImageData(wide, tall),
      sy = l.y + l.cord + (l.cord ? 3 : 0);
    for (let py = 0; py < tall; py++)
      for (let px = 0; px < wide; px++) {
        const X = x0 + px + 0.5,
          Y = ceil + py + 0.5;
        let sum = 0;
        for (const [ox, oy] of l.points) {
          const x = l.x + ox + 0.5,
            y = sy + oy,
            dx = X - x,
            dy = Y - y,
            d = Math.hypot(dx, dy) + 0.001;
          let f = (1.18 / (1 + (d / l.reach) ** 2 * 1.5)) * clamp(1.6 - d / (l.reach * 1.9));
          if (l.shaded) f *= 0.1 + 0.9 * smooth(-0.02, 0.34, dy / d); // a shade throws light downwards
          if (l.aim) f *= smooth(0.8, 0.97, (dx * l.aim[0] + dy * l.aim[1]) / d);
          if (f < 0.01) continue;
          for (const door of doors)
            if (door.x > x !== door.x > X) {
              const cross = y + ((door.x - x) / dx) * dy;
              f *= cross > floor - 40 && cross < floor ? door.pass : 0;
            }
          for (const s of slabs)
            if (s.y + 0.5 > y && s.y + 1.5 < Y) {
              const cross = x + ((s.y - y) / dy) * dx;
              if (cross > s.x0 && cross < s.x1) f *= s.pass;
            }
          sum += f;
        }
        const value = Math.min(1, sum / l.points.length),
          step = Math.floor(value * 11 + BAYER[(py & 3) * 4 + (px & 3)]) / 11,
          i = (py * wide + px) * 4;
        for (let k = 0; k < 3; k++) data.data[i + k] = 255 * l.tint[k];
        data.data[i + 3] = 255 * Math.min(1, step);
      }
    g.putImageData(data, 0, 0);
    Object.assign(l, { image, x0, sy });
  }

  // Swinging lamps, fans and the brightness of every lamp in this frame.
  function step({ t, night, flash }) {
    const clicks = [];
    const dt = S.last === null ? 0 : Math.min(0.05, Math.max(0, t - S.last));
    S.last = t;
    for (const l of S.lamps) {
      if (l.cord) {
        l.spin += (-34 * l.swing - 1.15 * l.spin) * dt;
        l.swing = Math.max(-0.75, Math.min(0.75, l.swing + l.spin * dt));
      }
      const before = l.now;
      l.now = l.power * level(l.kind, l.order, t);
      if (before < 0.3 && l.now >= 0.3 && (l.kind === "bulb" || l.kind === "tube"))
        clicks.push({ x: l.x, tube: l.kind === "tube" });
      if (l.id === "day") l.now = 0.95 * (1 - night) + 0.5 * flash;
      if (l.id === "moon") l.now = 0.5 * night;
    }
    const led = S.lamps.find((l) => l.id === "led1");
    S.fanSpeed += ((led?.now > 0.2 ? 22 : 0) - S.fanSpeed) * (1 - Math.exp(-dt * 1.7));
    S.fan += S.fanSpeed * dt;
    // What the ear needs to know about this frame.
    return {
      generator: S.rooms.gen?.cx,
      run: engine(t),
      radio: S.rooms.radio?.cx,
      rooms: Object.fromEntries(Object.entries(S.rooms).map(([id, room]) => [id, room.cx])),
      clicks,
      cut: t > grid.at && t - dt <= grid.at,
    };
  }
  const sway = (l) => (l.cord ? [l.cord * Math.sin(l.swing), l.cord * (Math.cos(l.swing) - 1)] : [0, 0]);

  function live({ ctx, ball, t, trauma }) {
    const { box, line } = tools(ctx),
      { rooms, floor, ceil, ground, w } = S;
    const has = (id, draw) => rooms[id] && draw(rooms[id].x, rooms[id].wide);
    has("gen", (x) => {
      const run = engine(t),
        y = floor - 1 - (run > 0.3 && Math.sin(t * 31 * run) > 0.3 ? 1 : 0);
      box(x + 12, floor - 3, 42, 3, "#1d1822");
      box(x + 13, y - 22, 40, 20, "#1d1822");
      box(x + 14, y - 21, 38, 18, "#a07a3e");
      box(x + 14, y - 21, 38, 1, "#ffcf72");
      box(x + 51, y - 20, 1, 16, "#e0a858");
      for (let i = 0; i < 6; i++) box(x + 17 + i * 3, y - 17, 2, 10, "#3f3229");
      box(x + 38, y - 18, 11, 7, "#23232d");
      line(x + 43, y - 12, x + 43 + 5 * (run - 0.55) + Math.sin(t * 9) * 0.6, y - 16, "#ffcf7a");
      box(x + 17, y - 27, 4, 7, "#4a3f45");
      // Exhaust above the ground, with a dark puff after a restart.
      const start = t - grid.at - grid.off;
      for (let i = 7; i >= 0; i--) {
        const f = (t * 0.5 + i / 8) % 1;
        ctx.globalAlpha = 0.42 * run * (1 - f);
        ball(
          x + 19 + f * f * 22,
          ground - 9 - f * 24,
          1.5 + f * 5,
          start > 0 && start < 2.4 ? "#2f2630" : f < 0.3 ? "#7d6a70" : "#5d4f5a",
        );
      }
      ctx.globalAlpha = 1;
    });
    has("bunk", (x) => {
      const bx = x + 14,
        up = 1.2 + 1.2 * Math.sin(t * 1.3),
        y = floor - 14,
        jump = trauma > 0.25 ? 1 : 0;
      box(bx + 4, y - 5, 13, 5, "#e8d9be");
      box(bx + 4, y - 5, 13, 1, "#fff6dc");
      box(bx + 7, y - 10, 10, 8, "#1d1822");
      box(bx + 8, y - 9, 8, 6, "#d28a5d");
      box(bx + 8, y - 9, 8, 1, "#f7b578");
      box(bx + 7, y - 9, 3, 6, "#573f30");
      box(bx + 13, y - 7, 2, 1, "#5f392c");
      box(bx + 10, y - 4, 5, 1, "#976741");
      for (let i = 0; i < 43; i++) {
        const f = i / 42,
          high = Math.round(
            7 + 2.5 * Math.sin(f * 3) + up * Math.sin(Math.min(1, f * 2.4) * Math.PI) + (f > 0.86 ? 4 : 0),
          );
        box(bx + 17 + i, y - high, 1, high + 1, i % 9 < 2 ? "#565d49" : "#72785c");
        box(bx + 17 + i, y - high, 1, 1, "#bab680");
      }
      // The cat jumps up after a blast.
      const cx = bx + 27,
        cy = floor - 34 - jump;
      box(cx, cy - 6 - jump, 12, 6 + jump, "#1d1822");
      box(cx + 1, cy - 5 - jump, 10, 5 + jump, "#d98a50");
      box(cx + 1, cy - 5 - jump, 10, 1, "#ffc27a");
      box(cx + 4, cy - 5, 1, 4, "#9a583a");
      box(cx + 7, cy - 5, 1, 4, "#9a583a");
      box(cx + 9, cy - 9, 7, 6, "#1d1822");
      box(cx + 10, cy - 8, 5, 5, "#d98a50");
      box(cx + 10, cy - 10, 1, 2, "#d98a50");
      box(cx + 14, cy - 10, 1, 2, "#d98a50");
      box(cx + 11, cy - 6, 1, 1, "#5a3228");
      box(cx + 14, cy - 6, 1, 1, "#5a3228");
      for (let i = 0; i < 9; i++)
        box(
          cx - 1 - i * 0.5 + (i > 4 ? Math.sin(t * 2.2) * (i - 4) * 0.4 : 0),
          cy - 1 + i * 0.9,
          2,
          1,
          i % 3 ? "#d98a50" : "#9a583a",
        );
      // The paraffin lamp.
      const [px, py] = S.lantern;
      box(px - 3, py - 2, 7, 2, "#3a3036");
      box(px - 2, py - 8, 5, 6, "#5b4a3c");
      box(px - 1, py - 8, 3, 6, "#ffb558");
      box(px - 2, py - 10, 5, 2, "#4d4047");
      box(px - 3, py - 12, 1, 5, "#6d5b58");
      box(px + 3, py - 12, 1, 5, "#6d5b58");
      box(px - 3, py - 13, 7, 1, "#6d5b58");
    });
    has("radio", (x, wide) => {
      const tx = x + 74;
      box(x + 52, floor - 14, 15, 14, "#2a1f26");
      box(x + 53, floor - 13, 13, 12, "#7d5440");
      box(x + 53, floor - 14, 13, 1, "#d9995f");
      const talk = smooth(0.2, 0.5, t % 9) * (1 - smooth(3.8, 4.2, t % 9));
      at(ctx, x + 63, floor, 1, (g) =>
        person(g, squad.radio, sit(t, { seat: 14, reach: 11, lean: 0.16, nod: talk * 0.6 * Math.sin(t * 8) }), t, {
          hands: [
            [21 - 7 * talk, -25 - 11 * talk],
            [25 + Math.round(Math.sin(t * 1.6)), -28],
          ],
          held: () =>
            talk > 0.5 &&
            ((g.fillStyle = "#1b1b24"),
            g.fillRect(14, -41, 5, 6),
            (g.fillStyle = "#8f959b"),
            g.fillRect(15, -40, 3, 2)),
        }),
      );
      ctx.fillStyle = "#e8d3c4";
      for (let j = 0; j < 6; j++) {
        const f = (t * 0.45 + j / 6) % 1;
        ctx.globalAlpha = 0.4 * (1 - f) * Math.min(1, f * 5);
        blob(ctx, tx + 6 + Math.sin(f * 6 + j) * 2, floor - 28 - f * 14, 0.6 + f * 2);
      }
      ctx.globalAlpha = 1;
      // A wounded soldier with a mug of coffee.
      const sip = smooth(5, 5.6, t % 11) * (1 - smooth(7.4, 8, t % 11));
      at(ctx, x + wide - 14, floor, -1, (g) => {
        g.fillStyle = "#33262b";
        g.fillRect(-14, -14, 15, 14);
        g.fillStyle = "#7d5440";
        g.fillRect(-13, -13, 13, 12);
        g.fillStyle = "#d9995f";
        g.fillRect(-13, -14, 13, 1);
        person(g, squad.wounded, sit(t, { seat: 14, reach: 9, lean: 0.06 - 0.08 * sip, k: 2 }), t, {
          hands: [
            [14 + sip, -23 - 13 * sip],
            [17, -19],
          ],
          held: () => {
            const mx = Math.round(15 + sip),
              my = Math.round(-29 - 13 * sip);
            g.fillStyle = "#1b1b24";
            g.fillRect(mx, my, 7, 7);
            g.fillStyle = "#b9bec0";
            g.fillRect(mx + 1, my + 1, 5, 5);
            g.fillStyle = "#eef0ec";
            g.fillRect(mx + 1, my + 1, 5, 1);
          },
        });
      });
    });
    has("bench", (x) => {
      // Mechanic lowers his loupe and works on a rifle, then straightens up to look at it.
      const lap = t % 12,
        work = smooth(0.4, 1, lap) * (1 - smooth(8.6, 9.2, lap)),
        busy = work > 0.9;
      squad.mechanic.loupe = work;
      S.solder = busy && lap % 2.6 < 1.7 ? [x + 78, floor - 27] : null;
      rig.weapons.carbine.art(ctx, x + 86, floor - 27, 0);
      box(x + 74, floor - 24, 3, 2, "#2a2830");
      box(x + 104, floor - 24, 3, 2, "#2a2830");
      at(ctx, x + 43, floor, 1, (g) => {
        g.fillStyle = "#2a1f26";
        g.fillRect(-14, -14, 15, 14);
        g.fillStyle = "#8a5c48";
        g.fillRect(-13, -13, 13, 3);
        g.fillStyle = "#e0a570";
        g.fillRect(-13, -14, 13, 1);
        g.fillStyle = "#583c3a";
        g.fillRect(-11, -10, 2, 10);
        g.fillRect(-3, -10, 2, 10);
        const tap = busy ? Math.round(Math.sin(t * 9)) * 0.7 : 0;
        person(g, squad.mechanic, sit(t, { seat: 14, reach: 10, lean: 0.1 + 0.19 * work, k: 1, nod: 1.4 * work }), t, {
          hands: [
            [21 + 5 * work + tap, -27 + 1 * work],
            [20 + 12 * work, -21 - 4 * work],
          ],
          held: () => {
            const hx = Math.round(24 + 5 * work + tap),
              hy = Math.round(-28 + work);
            g.fillStyle = "#1b1620";
            g.fillRect(hx, hy - 1, 5, 3);
            g.fillStyle = "#e0a24e";
            g.fillRect(hx, hy, 4, 1);
            g.fillStyle = "#c9ccd0";
            g.fillRect(hx + 5, hy + 1, 4, 1);
          },
        });
      });
    });
    has("gpu", (x) => {
      const gx = x + 14;
      for (let q = 0; q < 3; q++)
        for (let c = 0; c < 4; c++) {
          const y = ceil + 11 + q * 14,
            fx = gx + c * 14 + 5,
            f = Math.floor(S.fan + c * 2 + q) % 2;
          box(fx - 2, y + 2, 7, 7, "#1b1b26");
          f
            ? (box(fx + 1, y + 2, 1, 7, "#9095aa"), box(fx - 2, y + 5, 7, 1, "#9095aa"))
            : (line(fx - 1, y + 3, fx + 3, y + 7, "#9095aa"), line(fx + 3, y + 3, fx - 1, y + 7, "#9095aa"));
        }
    });
    // Lamp fittings: cords and shades swing after a shock.
    for (const l of S.lamps) {
      const [dx, dy] = sway(l),
        lx = Math.round(l.x + dx),
        ly = Math.round(l.y + l.cord + dy);
      if (l.look === "shade") {
        const tilt = Math.round(l.swing * 3);
        line(l.x, ceil, lx, ly - 1, "#15111b");
        box(lx - 1, ly - 2, 3, 2, "#2a2830");
        for (let j = 0; j < 4; j++)
          box(lx - 2 - j + (j < 2 ? 0 : tilt), ly + j, 5 + j * 2, 1, j < 1 ? "#6f8a7a" : "#3f5a52");
        box(lx - 5 + tilt, ly + 3, 11, 1, "#e8dcc0");
      } else if (l.look === "cage") {
        box(lx - 4, ceil, 9, 3, "#3b3a44");
        box(lx - 4, ceil, 9, 1, "#8f8a92");
        box(lx - 1, ceil + 3, 3, 4, "#55525c");
      } else if (l.look === "tube") {
        line(l.x - 20, ceil, l.x - 20, l.y - 2, "#15111b");
        line(l.x + 20, ceil, l.x + 20, l.y - 2, "#15111b");
        box(l.x - 27, l.y - 2, 55, 2, "#7b7f8a");
        box(l.x - 27, l.y - 2, 55, 1, "#b5b9c2");
        box(l.x - 27, l.y, 2, 2, "#3b3a44");
        box(l.x + 26, l.y, 2, 2, "#3b3a44");
      }
    }
    // Dust from the ceiling after a blast.
    if (trauma > 0.04)
      for (let i = 0; i < 64; i++) {
        const f = (t * (0.9 + (i % 5) * 0.17) + i * 0.618) % 1;
        ctx.globalAlpha = Math.min(1, trauma * 2.4) * (1 - f);
        box(((i * 97.3) % w) + Math.sin(i + t) * 2, ceil + 1 + f * f * (floor - ceil - 4), 1, 1 + (i % 2), "#e0c0a2");
      }
    ctx.globalAlpha = 1;
  }

  function shade(ctx) {
    const { w, h, ceil, floor } = S,
      g = mapCtx;
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
    g.imageSmoothingEnabled = false;
    g.fillStyle = "#2a2539"; // what remains visible in the dark
    g.fillRect(0, 0, w, h - ceil);
    g.globalCompositeOperation = "lighter";
    for (const l of S.lamps) {
      if (l.now < 0.01) continue;
      const [dx] = sway(l),
        lean = l.cord ? Math.tan(l.swing) * 0.75 : 0;
      g.globalAlpha = Math.min(1, l.now);
      g.setTransform(1, 0, lean, 1, l.x0 + dx - lean * (l.sy - ceil), 0);
      g.drawImage(l.image, 0, 0);
      g.setTransform(1, 0, 0, 1, 0, 0);
      // Light bounced off the walls.
      g.globalAlpha = Math.min(1, l.now) * l.bounce;
      g.fillStyle = `rgb(${l.tint.map((v) => Math.round(v * 255)).join(" ")})`;
      g.fillRect(l.room.x, 0, l.room.wide, floor - ceil + 5);
    }
    ctx.save();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "multiply";
    ctx.drawImage(map, 0, ceil);
    // Dust glowing in the cones of light.
    ctx.globalCompositeOperation = "lighter";
    ctx.beginPath();
    ctx.rect(0, ceil, w, floor - ceil);
    ctx.clip();
    for (const l of S.lamps) {
      if (l.now < 0.02 || l.kind === "led" || l.kind === "flame") continue;
      const [dx] = sway(l),
        lean = l.cord ? Math.tan(l.swing) * 0.75 : 0;
      ctx.save();
      ctx.globalAlpha = Math.min(1, l.now) * (l.aim ? 0.16 : 0.1);
      ctx.transform(1, 0, lean, 1, l.x0 + dx - lean * (l.sy - ceil), ceil);
      ctx.drawImage(l.image, 0, 0);
      ctx.restore();
    }
    ctx.restore();
  }

  // Things that shine on their own: drawn after shading and once more on the glow canvas.
  function emit({ ctx, t, bloom = false }) {
    const { box, line } = tools(ctx),
      { rooms, ceil, floor } = S;
    const put = (alpha) => (ctx.globalAlpha = clamp(alpha) * (bloom ? 0.55 : 1));
    for (const l of S.lamps) {
      const [dx, dy] = sway(l),
        lx = Math.round(l.x + dx),
        ly = Math.round(l.y + l.cord + dy),
        on = l.now;
      if (l.look === "shade") {
        const tilt = Math.round(l.swing * 3);
        if (!bloom) (put(1), box(lx - 1 + tilt, ly + 4, 3, 2, "#5a4a40"));
        put(on * 1.4);
        box(lx - 1 + tilt, ly + 4, 3, 2, on > 0.45 ? "#fff4d0" : "#ff9a48");
        box(lx + tilt, ly + 6, 1, 1, "#ffd890");
      } else if (l.look === "cage") {
        if (!bloom) (put(1), box(lx - 1, ceil + 7, 3, 5, "#6a5140"));
        put(on * 1.4);
        box(lx - 1, ceil + 7, 3, 5, on > 0.45 ? "#ffeab8" : "#ff8a3c");
        if (!bloom)
          (put(1),
            box(lx - 3, ceil + 7, 1, 6, "#2a2830"),
            box(lx + 3, ceil + 7, 1, 6, "#2a2830"),
            box(lx - 3, ceil + 10, 7, 1, "#2a2830"),
            box(lx - 2, ceil + 13, 5, 1, "#2a2830"));
      } else if (l.look === "tube") {
        if (!bloom) (put(1), box(l.x - 25, l.y, 51, 2, "#6d737d"));
        if (on > 0.3) (put(on), box(l.x - 25, l.y, 51, 2, "#f2fbff"));
        else if (on > 0.01) (put(0.9), box(l.x - 25, l.y, 6, 2, "#ffb070"), box(l.x + 20, l.y, 6, 2, "#ffb070")); // only its ends glow
      }
    }
    const has = (id, draw) => rooms[id] && draw(rooms[id].x, rooms[id].wide);
    has("gen", (x) => {
      const run = engine(t);
      put(run > 0.8 ? 1 : 0);
      box(x + 38, floor - 9, 3, 2, "#7dff9a");
      put(run < 0.8 ? 1 : 0.15);
      box(x + 44, floor - 9, 3, 2, "#ff5a40");
    });
    has("bunk", (x) => {
      const [px, py] = S.lantern,
        high = Math.sin(t * 13) > 0.2 ? 1 : 0;
      put(1);
      box(px - 1, py - 6 - high, 3, 3 + high, "#ffb04a");
      box(px, py - 6, 1, 3, "#fff2c0");
      // The cat's eyes show in the dark.
      const dark = 1 - Math.min(1, (S.lamps.find((l) => l.id === "bunk")?.now ?? 1) * 1.6);
      put(dark * (t % 4.4 < 4.2 ? 1 : 0));
      box(x + 14 + 27 + 11, floor - 40, 1, 1, "#c8ff7a");
      box(x + 14 + 27 + 14, floor - 40, 1, 1, "#c8ff7a");
    });
    has("radio", () => {
      const [sx, sy] = S.scope;
      put(1);
      if (!bloom) box(sx, sy, 9, 6, "#0f2a1f");
      for (let i = 0; i < 9; i++)
        box(sx + i, sy + 2.5 + Math.round(1.8 * Math.sin(i * 1.1 + t * 9) * Math.sin(t * 1.7)), 1, 1, "#8dffb0");
      for (let i = 0; i < 4; i++)
        box(sx + 11 + i * 3, sy + 1, 2, 2, i === Math.floor(t * 1.3) % 4 ? "#ffe08a" : "#8a7a4a");
      put(Math.sin(t * 6) > 0 ? 1 : 0.2);
      box(sx + 21, sy - 5, 2, 1, "#ff6a4d");
    });
    has("gpu", (x) => {
      for (let q = 0; q < 3; q++) {
        const on = S.lamps.find((l) => l.id === "led" + q).now;
        put(on * 1.5);
        box(x + 14, ceil + 21 + q * 14, 56, 1, "#7fb0ff");
        for (let c = 0; c < 4; c++)
          if (on > 0.2 && Math.sin(t * (5 + c) + q * 3 + c) > 0)
            (put(1), box(x + 16 + c * 14, ceil + 12 + q * 14, 2, 1, "#7dffb0"));
      }
    });
    // Sparks from the soldering iron.
    if (S.solder) {
      const [sx, sy] = S.solder;
      put(1);
      box(sx, sy, 1, 1, "#ffffff");
      for (let i = 0; i < 7; i++) {
        const f = (t * 2.1 + i * 0.37) % 1,
          a = -2.7 + ((i * 0.77) % 1) * 2.3;
        put(1 - f);
        box(sx + Math.cos(a) * f * 12, sy + Math.sin(a) * f * 8 + f * f * 12, 1, 1, f < 0.4 ? "#fff3c4" : "#ff9a48");
      }
    }
    ctx.globalAlpha = 1;
  }
  // Only a little light gets out through the hatch.
  const outside = ({ night }) => {
    if (!S.rooms.gpu) return [];
    const led = S.lamps.find((l) => l.id === "led0").now;
    return [{ x: S.ladder + 8, y: S.ground, radius: 40, tint: [0.62, 0.72, 1], power: 0.15 + 0.75 * night * led }];
  };
  const roomAt = (x) => Object.keys(S.rooms).find((id) => x >= S.rooms[id].x && x < S.rooms[id].x + S.rooms[id].wide) ?? null;
  return { paint, step, jolt, live, shade, emit, outside, roomAt, roof: () => S.ceil };
}
