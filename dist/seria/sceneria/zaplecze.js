"use strict";
// The skyline: towers, tenements, a church, a watchtower, a power plant and houses on the hills.
function createSkyline(noise) {
  const kit = landscapeKit(noise),
    { mix } = kit;
  let smokes = [],
    beacons = [],
    clock = null;
  const FAR = [
    {
      face: "#6b475d",
      side: "#5f3f56",
      warm: "#935869",
      trim: "#84556a",
      light: "#d18470",
      dark: "#533750",
      glass: "#80546a",
    },
    {
      face: "#764c59",
      side: "#674151",
      warm: "#a26062",
      trim: "#8f5c63",
      light: "#e09070",
      dark: "#573749",
      glass: "#8c5f68",
    },
    {
      face: "#62455f",
      side: "#573d57",
      warm: "#84576c",
      trim: "#7a536b",
      light: "#c07c72",
      dark: "#4c3650",
      glass: "#75526b",
    },
    {
      face: "#7d5861",
      side: "#6d4a58",
      warm: "#aa6e67",
      trim: "#986a6b",
      light: "#e69e76",
      dark: "#5c3e4f",
      glass: "#94686b",
    },
  ];
  const MID = [
    {
      face: "#523a50",
      side: "#463147",
      warm: "#7b4a59",
      trim: "#6d4659",
      light: "#c0756a",
      dark: "#342640",
      glass: "#64445a",
    },
    {
      face: "#5e3a47",
      side: "#4e303f",
      warm: "#8c4f50",
      trim: "#7a4a51",
      light: "#d08162",
      dark: "#392338",
      glass: "#6f4652",
    },
    {
      face: "#493a54",
      side: "#3e3149",
      warm: "#6b4a60",
      trim: "#61465e",
      light: "#ad6f70",
      dark: "#2f253e",
      glass: "#5a4560",
    },
    {
      face: "#654a52",
      side: "#543d49",
      warm: "#966259",
      trim: "#845e5d",
      light: "#da8f6b",
      dark: "#3f2c3c",
      glass: "#775660",
    },
  ];
  // Air: the further away, the less contrast and the weaker the light on the edges.
  const veil = (list, haze, f, edge) =>
    list.forEach((p) => {
      for (const k in p) p[k] = mix(p[k], haze, k === "light" || k === "warm" ? edge : f);
    });
  veil(FAR, "#7b4b62", 0.34, 0.42);
  veil(MID, "#583c54", 0.3, 0.44);
  const TOPS = [
    { base: "#3d2b41", line: "#4b364b" },
    { base: "#5c333d", line: "#703f44" },
    { base: "#443853", line: "#53465f" },
  ];
  const farTop = (t) => ({ base: mix(t.base, "#7a5066", 0.4), line: mix(t.line, "#7a5066", 0.4) });

  function paint({ canvas, hills, brush, far, mid, windows, bottom, w, h, sunX, church, tower }) {
    smokes = [];
    beacons = [];
    clock = null;
    const ctx = canvas.getContext("2d"),
      tools = brush(ctx),
      { box, poly } = tools,
      far0 = kit.on(ctx, tools, sunX, 0, windows, 4177),
      near0 = kit.on(ctx, tools, sunX, 1, windows, 9241),
      r = far0.r;

    // ---- On the hills: cottages, a chapel, pylons, works ----
    {
      const H = hills.getContext("2d"),
        b = brush(H).box,
        q = noise(333),
        data = H.getImageData(0, 0, w, h).data;
      const top = (x) => {
        let y = 0;
        const c = Math.max(0, Math.min(w - 1, Math.round(x)));
        while (y < h - 1 && data[(y * w + c) * 4 + 3] < 128) y++;
        return y;
      };
      const tone = "#87506a",
        lit = "#d0776f";
      for (let x = 4; x < w - 6; x += 3 + q() * 9) {
        if (q() < 0.34) {
          x += q() * 26;
          continue;
        }
        const y = Math.min(top(x), top(x + 4)) + 1,
          wide = 3 + Math.floor(q() * 5),
          tall = 1 + Math.floor(q() * 4);
        b(x, y - tall, wide, tall + 5, tone);
        if (q() < 0.6) b(x + 1, y - tall - 1, wide - 2, 1, tone);
        b(x < sunX ? x + wide - 1 : x, y - tall, 1, tall + 2, lit);
        if (q() < 0.4) b(x + 1, y - tall + 1, 1, 1, "#ffc98a");
        if (q() < 0.16) b(x + wide - 2, y - tall - 5, 1, 5, tone);
      }
      for (const f of [0.02, 0.085, 0.15, 0.215]) {
        const x = Math.round(w * f),
          y = top(x);
        for (let j = 0; j < 15; j++)
          (b(x - Math.round(j / 5), y - 15 + j, 1, 1, tone), b(x + Math.round(j / 5), y - 15 + j, 1, 1, tone));
        b(x - 3, y - 12, 7, 1, tone);
        b(x - 2, y - 9, 5, 1, tone);
      }
    }

    // ---- Shared parts ----
    const make = (k, lines) => {
      const { box, poly, line, lamp, facing } = k;
      const flue = (x, y, tall, p, smoking, wide = 3) => {
        box(x, y - tall, wide, tall + 1, p.side);
        box(facing(x) > 0 ? x + wide - 1 : x, y - tall, 1, tall + 1, p.warm);
        box(x - 1, y - tall, wide + 2, 1, p.light);
        if (smoking) smokes.push({ x: x + 1, y: y - tall - 1, phase: x, size: 1 });
      };
      const mast = (x, y, tall, p) => {
        box(x, y - tall, 1, tall, p.dark);
        box(x - 1, y - tall + 2, 3, 1, p.dark);
        if (tall > 8) box(x - 2, y - tall + 5, 5, 1, p.dark);
      };
      const tank = (x, y, p) => {
        box(x, y - 3, 1, 3, p.dark);
        box(x + 5, y - 3, 1, 3, p.dark);
        box(x, y - 8, 6, 5, p.side);
        box(facing(x) > 0 ? x + 4 : x, y - 8, 2, 5, p.warm);
        box(x, y - 6, 6, 1, p.dark);
        poly(
          [
            [x - 1, y - 8],
            [x + 3, y - 11],
            [x + 7, y - 8],
          ],
          p.dark,
        );
        box(x + (facing(x) > 0 ? 3 : 1), y - 10, 2, 1, p.light);
      };
      const pitched = (x, wide, y, tall, inset, roof, p) => {
        for (let j = 0; j < tall; j++) {
          const cut = Math.round(inset * (1 - j / tall));
          box(x - 1 + cut, y - tall + j, wide + 2 - cut * 2, 1, j % 2 ? roof.line : roof.base);
          box(facing(x) > 0 ? x + wide - cut : x - 1 + cut, y - tall + j, 1, 1, p.light);
        }
        box(x - 1 + inset, y - tall, wide + 2 - inset * 2, 1, p.light);
      };
      const ledge = (x, wide, y, p) => {
        box(x - 1, y - 1, wide + 2, 1, p.light);
        box(x, y, wide, 1, p.dark);
      };
      const dome = (cx, y, R, roof, p) => {
        box(cx - R, y - 3, R * 2 + 1, 3, p.face);
        for (let i = -R + 1; i < R; i += 2) box(cx + i, y - 2, 1, 2, p.dark);
        box(cx - R - 1, y - 4, R * 2 + 3, 1, p.light);
        for (let j = 0; j < R; j++) {
          const half = Math.round(Math.sqrt(R * R - (R - j - 1) ** 2));
          box(cx - half, y - 4 - R + j, half * 2 + 1, 1, roof.base);
          for (const i of [-0.5, 0, 0.5]) box(cx + Math.round(half * i), y - 4 - R + j, 1, 1, roof.line);
          box(cx + facing(cx) * (half - (half > 2 ? 1 : 0)), y - 4 - R + j, 1, 1, p.light);
        }
        box(cx - 1, y - 7 - R, 3, 3, p.trim);
        box(cx, y - 12 - R, 1, 6, p.dark);
      };
      return { ...k, flue, mast, tank, pitched, ledge, dome };
    };
    const F = make(far0),
      M = make(near0);
    // Dust at the foot of each row keeps the rows apart.
    const dust = (from, to, power, color) => {
      ctx.save();
      ctx.globalCompositeOperation = "source-atop";
      ctx.fillStyle = color;
      for (let y = Math.round(h * from); y < bottom; y += 3) {
        ctx.globalAlpha = power * Math.max(0, Math.min(1, (y - h * from) / (h * (to - from))));
        ctx.fillRect(0, y, w, 3);
      }
      ctx.restore();
    };

    // ---- Far row: narrow, tall houses ----
    const grid = (x, wide, y, p, kind) => {
      const to = Math.min(y + 50, bottom - 4);
      if (kind === 1)
        for (let i = 2; i < wide - 2; i += 3) {
          box(x + i, y + 3, 1, to - y, p.dark);
          box(x + i + 1, y + 2, 1, to - y, p.side);
        }
      if (kind === 2)
        for (let q = y + 4; q < to; q += 4)
          (box(x + 1, q + 2, wide - 2, 1, p.side), box(x + 1, q - 1, wide - 2, 1, p.trim));
      for (let q = y + 3; q < to; q += 4)
        for (let i = 2; i < wide - 2; i += 3) {
          const s = r();
          if (s < 0.11) F.lamp(x + i, q, 1, 2, "#e79a63");
          else if (kind === 1) box(x + i, q + 2, 1, 1, p.trim);
          else box(x + i, q, 1, 2, s > 0.86 ? p.glass : s > 0.82 ? "#3d2a40" : p.dark);
        }
      if (kind === 0) for (let q = y + 13; q < to; q += 16) box(x, q, wide, 1, p.trim);
    };
    const scrap = document.createElement("canvas");
    scrap.width = w;
    scrap.height = h;
    const sc = scrap.getContext("2d"),
      scTools = brush(sc);
    // A shattered top is drawn apart, so that it does not cut into the houses behind it.
    const wrecked = (depth, x, y, wide, p, deep, fill) => {
      sc.clearRect(0, 0, w, h);
      const k = kit.on(sc, scTools, sunX, depth, [], 71 + Math.round(x) * 3);
      k.body(x, y, wide, bottom, { p, flank: 0.2 });
      fill(k);
      k.broken(x, y, wide, deep, p);
      ctx.drawImage(scrap, 0, 0);
    };
    const farStyles = {
      // A stepped tower with a spire.
      deco(x, wide, y, p) {
        F.body(x, y, wide, bottom, { p });
        grid(x, wide, y, p, 1);
        F.body(x + 2, y - 5, wide - 4, y + 1, { p });
        if (wide > 11) {
          F.body(x + 4, y - 10, wide - 8, y - 4, { p });
          for (let i = 5; i < wide - 5; i += 2) box(x + i, y - 8, 1, 3, p.dark);
        }
        const up = wide > 11 ? 10 : 5;
        box(x + Math.floor(wide / 2), y - up - 7, 1, 7, p.dark);
        for (let i = 3; i < wide - 3; i += 2) box(x + i, y - 3, 1, 3, p.dark);
      },
      // A block with a penthouse, a tank and aerials.
      flat(x, wide, y, p, roof, i) {
        F.body(x, y, wide, bottom, { p });
        grid(x, wide, y, p, i % 2 ? 2 : 0);
        F.ledge(x, wide, y, p);
        if (wide > 12) F.tank(x + 2, y - 1, p);
        else (box(x + 2, y - 4, 4, 3, p.side), box(x + 2, y - 4, 4, 1, p.light));
        F.mast(x + wide - 3, y - 1, 7 + (i % 3) * 2, p);
      },
      mansard(x, wide, y, p, roof, i) {
        F.body(x, y, wide, bottom, { p });
        grid(x, wide, y, p, 0);
        F.pitched(x, wide, y, 6, 3, roof, p);
        for (let q = 3; q < wide - 3; q += 5)
          (box(x + q, y - 4, 2, 3, p.face), box(x + q, y - 3, 1, 2, p.dark), box(x + q, y - 5, 2, 1, p.light));
        F.flue(x + (i % 2 ? 3 : wide - 6), y - 5, 5, p, i % 3 === 0, 2);
      },
      dome(x, wide, y, p, roof) {
        F.body(x, y, wide, bottom, { p });
        grid(x, wide, y, p, 1);
        F.ledge(x, wide, y, p);
        F.dome(x + Math.floor(wide / 2), y - 1, Math.min(6, Math.floor(wide / 2) - 1), roof, p);
      },
      // A tower that was hit: torn top and a hole with floors.
      ruin(x, wide, y, p) {
        wrecked(0, x, y - 3, wide, p, 15, () => {
          for (let q = y + 1; q < y + 50; q += 4) {
            scTools.box(x + 1, q + 2, wide - 2, 1, p.side);
            for (let i = 2; i < wide - 2; i += 3) scTools.box(x + i, q, 1, 2, r() < 0.3 ? "#3a283e" : p.dark);
          }
        });
        F.hole(x + wide / 2, y + 20, wide * 0.7, 12, 4, p, 3);
      },
      // An unfinished frame: pillars and floors with the sky behind them.
      frame(x, wide, y, p) {
        F.body(x, y + 22, wide, bottom, { p });
        grid(x, wide, y + 22, p, 0);
        for (let q = y; q < y + 23; q += 5)
          (box(x - 1, q, wide + 2, 1, p.trim), box(x - 1, q + 1, wide + 2, 1, p.dark));
        for (let i = 0; i < wide; i += 4) box(x + i, y - (i % 8 ? 0 : 3), 1, 24, p.dark);
        box(x + 1, y + 11, Math.floor(wide / 2), 5, p.side);
        box(x + 1, y + 16, wide - 2, 6, p.face);
      },
    };
    const farOrder = [
      "flat",
      "deco",
      "mansard",
      "flat",
      "dome",
      "mansard",
      "ruin",
      "flat",
      "deco",
      "mansard",
      "flat",
      "ruin",
      "mansard",
      "flat",
      "dome",
      "flat",
      "mansard",
    ];
    let site = null;
    for (const [n, { x, width, roof }] of far.entries()) {
      const p = FAR[(n * 5 + 1) % 4],
        cover = farTop(TOPS[(n * 7) % 3]);
      let kind = farOrder[n % farOrder.length];
      if (!site && w > 420 && x > w * 0.31 && width > 11) ((kind = "frame"), (site = { x, width, roof }));
      if (kind === "dome" && width < 11) kind = "mansard";
      farStyles[kind](x, width + 1, roof, p, cover, n);
    }
    if (site) {
      const c = F.towerCrane(site.x + site.width + 1, bottom, site.roof - 24, 30, 11, "#5a3c53");
      beacons.push({ x: c.apex[0], y: c.apex[1], phase: 0.5 });
      box(c.hook[0], c.hook[1], 1, 9, "#5a3c53");
      box(c.hook[0] - 3, c.hook[1] + 9, 7, 1, "#5a3c53");
    }

    // ---- Power plant on the left: a hall and two striped stacks ----
    if (w > 420) {
      const x = Math.round(w * 0.105),
        y = Math.round(h * 0.505),
        p = FAR[2];
      for (const [i, tall] of [
        [8, 62],
        [22, 52],
      ]) {
        for (let j = 0; j < tall; j++) {
          const half = 2 + (j > tall * 0.45 ? 1 : 0);
          box(x + i - half, y - tall + j, half * 2 + 1, 1, j < 24 && j % 8 < 4 ? "#a2595f" : p.face);
          box(x + i + half, y - tall + j, 1, 1, j < 24 && j % 8 < 4 ? "#db8069" : p.warm);
        }
        box(x + i - 3, y - tall, 7, 1, p.light);
        smokes.push({ x: x + i, y: y - tall - 2, phase: i, size: 2.1 });
        beacons.push({ x: x + i, y: y - tall - 1, phase: i });
      }
      F.body(x - 8, y - 4, 46, bottom, { p });
      for (let i = 0; i < 44; i += 7)
        (box(x - 6 + i, y, 4, 12, p.dark),
          box(x - 6 + i, y + 4, 4, 1, p.trim),
          r() < 0.4 && F.lamp(x - 6 + i, y + 1, 1, 2, "#e79a63"));
      F.line(x + 38, y - 2, x + 54, y + 10, p.dark);
      F.line(x + 38, y, x + 54, y + 12, p.trim);
    }

    dust(0.46, 0.6, 0.42, "#a05f6b");

    // ---- Church: nave with a rose window, belfry with a clock and a holed spire ----
    {
      const { x, y } = church,
        p = {
          face: "#523a50",
          side: "#463249",
          warm: "#80505c",
          trim: "#75505f",
          light: "#d6846a",
          dark: "#33263f",
          glass: "#6b4a5e",
        };
      const nave = y + 24;
      for (let j = 0; j < 14; j++) box(x - 41 + j * 0.35, nave - 14 + j, 38, 1, j % 3 === 2 ? "#5a3a4b" : "#4a3045");
      box(x - 41, nave - 14, 38, 1, p.light);
      box(x - 30, nave - 13, 7, 8, "#2e2239");
      for (const i of [0, 3, 6]) M.line(x - 30 + i, nave - 13, x - 29 + i, nave - 5, "#75505f"); // hole in the roof
      box(x - 38, nave, 36, bottom - nave, p.face);
      box(x - 38, nave, 36, 1, p.trim);
      for (let i = 0; i < 33; i += 8) {
        box(x - 37 + i, nave + 2, 2, 24, p.side);
        box(x - 38 + i, nave + 1, 3, 1, p.light);
        box(x - 33 + i, nave + 5, 2, 9, p.dark);
        box(x - 33 + i, nave + 4, 1, 1, p.dark);
        if (i === 16) M.lamp(x - 33 + i, nave + 6, 2, 3);
      }
      box(x - 6, y, 13, bottom - y, p.face);
      box(x + 3, y, 4, bottom - y, p.warm);
      box(x - 6, y, 1, bottom - y, p.dark);
      box(x + 6, y, 1, 40, p.light);
      for (const q of [0, 13, 27]) (box(x - 7, y + q, 15, 1, p.light), box(x - 6, y + q + 1, 13, 1, p.dark));
      for (const i of [-4, -1, 2])
        (box(x + i, y + 4, 2, 7, p.dark),
          box(x + i, y + 3, 1, 1, p.dark),
          box(x + i, y + 6, 2, 1, p.trim),
          box(x + i, y + 9, 2, 1, p.trim)); // belfry louvres
      box(x - 2, y + 16, 6, 8, p.dark);
      box(x - 3, y + 17, 8, 6, p.dark);
      box(x - 2, y + 17, 6, 6, "#e8b77e");
      box(x - 1, y + 16, 4, 8, "#e8b77e");
      box(x + 1, y + 17, 1, 4, p.dark);
      box(x + 1, y + 20, 3, 1, p.dark);
      clock = { x: x - 2, y: y + 17 };
      box(x - 1, y + 31, 3, 8, p.dark);
      box(x, y + 30, 1, 1, p.dark);
      // Spire with rafters, pinnacles, cross.
      for (let j = 0; j < 24; j++) {
        const half = 0.4 + (j / 24) ** 1.12 * 6;
        box(x - half, y - 24 + j, half * 2 + 1, 1, j % 3 === 2 ? "#5b3a4c" : "#4a3046");
        box(x + half - 0.5, y - 24 + j, 1, 1, p.light);
      }
      for (let j = 0; j < 7; j++) box(x - 3 + (j % 2), y - 11 + j, 3 - (j > 4), 1, j % 3 === 2 ? "#5b3a4c" : "#d98a66"); // a gap left by a hit
      for (const i of [-7, 6])
        (box(x + i, y - 6, 2, 7, p.face), box(x + i, y - 9, 1, 3, p.dark), box(x + i + 1, y - 6, 1, 6, p.light));
      box(x, y - 32, 1, 9, p.dark);
      box(x - 2, y - 30, 5, 1, p.dark);
      M.hole(x - 1, y + 40, 8, 9, 4, p, 3);
    }

    // ---- Nearer row: wider tenements ----
    const sash = (x, wide, y, p, { step = 5, floor = 7, balcony = false, limit = 6 } = {}) => {
      const columns = Math.floor((wide - 3) / step),
        first = x + Math.round((wide - columns * step) / 2) + 1;
      for (let q = y + 3, n = 0; q < bottom - 5 && n < limit; q += floor, n++) {
        box(x, q + 5, wide, 1, p.side);
        for (let c = 0; c < columns; c++) {
          const cx = first + c * step,
            s = r();
          box(cx - 1, q - 1, 4, 1, p.trim);
          if (s < 0.15) M.lamp(cx, q, 2, 3);
          else {
            box(cx, q, 2, 3, p.dark);
            if (s < 0.34) box(cx, q, 1, 3, p.glass);
            else if (s < 0.42) box(cx, q + 1, 2, 1, "#8a5c52");
            else if (s > 0.94) box(cx - 1, q - 2, 4, 2, "#2b2035");
          }
          box(cx - 1, q + 3, 4, 1, p.trim);
        }
        if (balcony && n % 2 === 0)
          for (const c of [1, columns - 2])
            if (c > 0 && c < columns) {
              const cx = first + c * step - 2;
              box(cx, q + 1, 6, 1, p.trim);
              for (let i = 0; i < 6; i += 2) box(cx + i, q + 1, 1, 3, p.trim);
              box(cx, q + 4, 6, 1, p.light);
            }
      }
    };
    const midStyles = {
      mansard(x, wide, y, p, roof, i) {
        M.body(x, y, wide, bottom, { p, lit: 0 });
        M.pitched(x, wide, y - 1, 9, 4, roof, p);
        M.ledge(x, wide, y, p);
        for (let q = 5; q < wide - 6; q += 8) {
          box(x + q, y - 7, 4, 5, p.face);
          box(x + q, y - 8, 4, 1, p.light);
          r() < 0.3 ? M.lamp(x + q + 1, y - 6, 2, 3) : box(x + q + 1, y - 6, 2, 3, p.dark);
        }
        sash(x, wide, y, p, { balcony: i % 2 === 0 });
        M.flue(x + 3, y - 8, 7, p, i % 2 === 0);
      },
      // A stepped gable.
      gable(x, wide, y, p, roof, i) {
        M.body(x, y, wide, bottom, { p, lit: 0 });
        const steps = Math.floor(wide / 6);
        for (let j = 0; j < steps; j++) {
          const cut = j * 3;
          box(x + cut, y - 3 * (j + 1), wide - cut * 2, 3, p.face);
          box(x + cut, y - 3 * (j + 1), 3, 1, p.light);
          box(x + wide - cut - 3, y - 3 * (j + 1), 3, 1, p.light);
          box(M.facing(x) > 0 ? x + wide - cut - 1 : x + cut, y - 3 * (j + 1), 1, 3, p.light);
        }
        const cx = x + Math.floor(wide / 2);
        box(cx - 1, y - 6, 3, 4, p.dark);
        box(cx - 1, y - 7, 3, 1, p.trim);
        sash(x, wide, y, p);
        if (i % 2) M.flue(x + wide - 4, y - 2, 11, p, true);
      },
      // A corner house with a dome.
      corner(x, wide, y, p, roof) {
        M.body(x, y, wide, bottom, { p, lit: 0 });
        M.ledge(x, wide, y, p);
        sash(x, wide - 9, y, p, { balcony: true });
        const cx = M.facing(x) > 0 ? x + wide - 5 : x + 4;
        M.body(cx - 5, y - 6, 11, bottom, { p, flank: 0.3, lit: 0 });
        for (let q = y - 1; q < bottom - 8; q += 7) {
          box(cx - 3, q, 2, 3, p.dark);
          r() < 0.25 ? M.lamp(cx, q, 2, 3) : box(cx, q, 2, 3, p.dark);
          box(cx - 4, q + 4, 9, 1, p.trim);
        }
        M.dome(cx, y - 6, 5, roof, p);
      },
      flat(x, wide, y, p, roof, i) {
        M.body(x, y, wide, bottom, { p, lit: 0 });
        M.ledge(x, wide, y, p);
        for (let q = 1; q < wide; q += 3) box(x + q, y + 1, 1, 1, p.trim);
        sash(x, wide, y + 1, p, { balcony: i % 2 === 1 });
        M.tank(x + 3, y - 1, p);
        box(x + wide - 11, y - 5, 7, 4, p.side);
        box(x + wide - 11, y - 5, 7, 1, p.light);
        box(x + wide - 8, y - 4, 2, 3, p.dark);
        M.mast(x + wide - 3, y - 1, 11, p);
      },
      // A blind wall with an old painted advert.
      mural(x, wide, y, p, roof, i) {
        M.body(x, y, wide, bottom, { p: MID[1], lit: 0 });
        for (let q = y + 2; q < bottom; q += 3)
          for (let c = (q % 2) * 3; c < wide - 2; c += 6) box(x + c, q, 3, 1, MID[1].side);
        M.pitched(x, wide, y, 5, Math.min(8, wide / 3), roof, p);
        const wx = x + 3,
          ww = wide - 7;
        box(wx, y + 5, ww, 17, "#7d5a5a");
        box(wx, y + 5, ww, 1, "#a87a68");
        box(wx, y + 10, ww, 6, "#8c4a4a");
        for (let c = 2; c < ww - 3; c += 4)
          (box(wx + c, y + 11, 3, 1, "#d9a683"),
            box(wx + c, y + 12, 1, 3, "#d9a683"),
            box(wx + c + (c % 8 ? 2 : 1), y + 12, 1, 3, "#d9a683"));
        for (let c = 0; c < ww * 1.3; c++) box(wx + r() * ww, y + 5 + r() * 17, 1 + r() * 3, 1, MID[1].face);
        M.flue(x + wide - 7, y - 3, 8, p, i % 2 === 0);
      },
      factory(x, wide, y, p) {
        M.body(x, y, wide, bottom, { p, lit: 0 });
        for (let q = 0; q + 6 <= wide + 1; q += 7) {
          poly(
            [
              [x + q, y],
              [x + q + 5, y - 6],
              [x + q + 7, y],
            ],
            p.dark,
          );
          M.line(x + q, y - 1, x + q + 5, y - 6, p.trim);
          M.line(x + q + 5, y - 5, x + q + 6, y - 1, p.light);
        }
        box(x, y, wide, 1, p.light);
        for (let q = 0; q < 2; q++)
          for (let c = 2; c < wide - 4; c += 6) {
            const on = r() < 0.2;
            for (let a = 0; a < 2; a++)
              for (let b = 0; b < 2; b++)
                on
                  ? M.lamp(x + c + a * 2, y + 3 + q * 9 + b * 3, 1, 2)
                  : box(x + c + a * 2, y + 3 + q * 9 + b * 3, 1, 2, r() < 0.3 ? p.glass : p.dark);
          }
        M.flue(x + wide - 7, y, 23, MID[1], true, 4);
        for (const q of [-18, -12]) box(x + wide - 7, y + q, 4, 1, MID[1].dark);
      },
      // A bombed house: the corner is gone, floors and wallpaper are left.
      ruin(x, wide, y, p) {
        const papers = ["#7d5058", "#5c5668", "#86665a", "#6a4a62"],
          cut = Math.round(wide * 0.52);
        wrecked(1, x, y - 5, wide, p, 5, (k) => {
          for (let q = y - 1, n = 0; q < bottom - 4; q += 7, n++) {
            for (let c = 2; c < cut - 3; c += 5)
              (k.box(x + c, q, 2, 3, r() < 0.4 ? "#2b2035" : p.dark), k.box(x + c - 1, q + 3, 4, 1, p.trim));
            const from = x + cut + Math.round((r() - 0.5) * 5) - n;
            k.box(from, q - 3, x + wide - from, 7, "#2b2035");
            k.box(from + 1, q - 2, x + wide - from - 2, 5, mix(papers[(n + x) & 3], "#2b2035", 0.32));
            if (n % 2) k.box(from + 3, q + 1, 4, 2, "#2b2035");
            k.box(from - 1, q + 3, x + wide - from + 1 - ((n * 3) % 5), 1, p.light);
          }
          sc.globalCompositeOperation = "destination-out";
          for (let c = 0; c < wide; c++) {
            const f = c / wide;
            sc.fillRect(x + c, y - 6, 1, Math.max(0, Math.round((f - 0.35) * 26 + Math.sin(c * 1.7) * 2)));
          }
          sc.globalCompositeOperation = "source-over";
        });
        for (let c = cut; c < wide - 1; c += 4)
          M.line(x + c, y + (c / wide - 0.35) * 26 - 5, x + c + 2, y + (c / wide - 0.35) * 26 - 9 - r() * 3, p.dark);
      },
    };
    const midOrder = [
      "mansard",
      "flat",
      "corner",
      "gable",
      "ruin",
      "mansard",
      "factory",
      "mural",
      "flat",
      "mansard",
      "corner",
      "ruin",
      "gable",
      "flat",
      "mansard",
      "factory",
      "corner",
      "gable",
      "mural",
    ];
    for (const [n, { x, width, roof }] of mid.entries()) {
      let kind = midOrder[n % midOrder.length];
      if (width < 20 && kind === "corner") kind = "gable";
      if (width < 18 && ["mural", "ruin", "factory"].includes(kind)) kind = "mansard";
      midStyles[kind](x, width + 1, roof, MID[(n * 5 + 2) % 4], TOPS[(n * 7 + 1) % 3], n);
      if (["mansard", "flat"].includes(kind) && r() < 0.28)
        M.hole(x + width * 0.6, roof + 9, 9, 8, 4, MID[(n * 5 + 2) % 4], 3);
    }
    dust(0.55, 0.68, 0.3, "#8a5164");

    // ---- Watchtower ----
    {
      const { x, y } = tower,
        c = "#33273f",
        mid0 = "#4a3547",
        rim = "#c97c66";
      for (const i of [0, 12]) (box(x + i, y, 2, bottom - y, c), box(x + i + 1, y, 1, bottom - y, i ? rim : mid0));
      for (let k = 0; k < bottom - y; k += 12) {
        M.line(x + 1, y + k, x + 12, y + k + 12, c);
        M.line(x + 12, y + k, x + 1, y + k + 12, mid0);
        box(x, y + k, 14, 1, c);
        box(x + 2, y + k - 1, 10, 1, "#6d4656");
      }
      for (let k = 2; k < bottom - y; k += 3) box(x + 5, y + k, 3, 1, mid0); // ladder
      box(x - 5, y, 24, 2, c);
      box(x - 5, y, 24, 1, "#7d5058");
      for (let i = -5; i < 19; i += 3) box(x + i, y - 5, 1, 5, c);
      box(x - 5, y - 5, 24, 1, "#7d5058"); // railing
      box(x - 1, y - 12, 16, 12, c);
      box(x + 11, y - 12, 4, 12, "#6a4252");
      box(x + 14, y - 12, 1, 12, rim);
      for (const i of [1, 6])
        (box(x + i, y - 9, 4, 4, "#ffb766"), box(x + i, y - 9, 4, 1, "#ffdca0"), box(x + i + 2, y - 9, 1, 4, c));
      windows.push(
        { x: x + 1, y: y - 9, n: 2, layer: 1, tint: "#ffb766" },
        { x: x + 6, y: y - 9, n: 2, layer: 1, tint: "#ffb766" },
      );
      for (let j = 0; j < 4; j++) box(x - 1 - j, y - 16 + j, 16 + j * 2, 1, j % 2 ? "#4a3445" : c);
      box(x - 1, y - 16, 16, 1, rim);
      box(x + 3, y - 30, 1, 14, c);
      box(x + 1, y - 26, 5, 1, c);
      box(x + 10, y - 24, 1, 8, c);
      box(x + 16, y - 9, 4, 4, c);
      box(x + 20, y - 10, 1, 6, "#e8b77e"); // searchlight
      beacons.push({ x: x + 3, y: y - 31, phase: 2 });
    }
    const seen = ctx.getImageData(0, 0, w, h).data;
    for (const lamp of windows) {
      if (lamp.x < 0 || lamp.x >= w) continue;
      const at = ((lamp.n > 1 ? lamp.y + 1 : lamp.y) * w + lamp.x) * 4,
        now = [seen[at], seen[at + 1], seen[at + 2]],
        was = kit.hex(lamp.tint);
      // Mist changes a colour only slightly. A big difference means that a nearer house covers the window.
      if (now.reduce((sum, v, i) => sum + Math.abs(v - was[i]), 0) < 130 && now[0] > 175)
        lamp.tint = "#" + now.map((v) => v.toString(16).padStart(2, "0")).join("");
      else lamp.tint = "#000000";
    }
  }
  function live({ ctx, ball, t }) {
    for (const { x, y, phase, size } of smokes)
      for (let j = 6; j >= 0; j--) {
        const f = (t * 0.07 + phase * 0.17 + j / 7) % 1;
        ctx.globalAlpha = 0.3 * Math.min(1, f * 6) * (1 - f);
        ball(
          x + (f * f * 16 + Math.sin(f * 5 + j)) * size,
          y - f * 17 * size,
          (0.8 + f * 3) * size,
          f < 0.3 ? "#c08a86" : "#8f6474",
        );
      }
    ctx.globalAlpha = 1;
  }
  // Red warning lights on the stacks, the crane and the tower.
  function glow({ ctx, t, night }) {
    for (const { x, y, phase } of beacons) {
      const on = (t * 0.6 + phase * 0.21) % 1 < 0.45;
      if (!on) continue;
      ctx.globalAlpha = 0.35 + 0.65 * night;
      ctx.fillStyle = "#ff5a48";
      ctx.fillRect(Math.round(x), Math.round(y), 2, 2);
    }
    // The clock face.
    if (clock) {
      const { x, y } = clock,
        put = (dx, dy, wide, tall, color) => {
          ctx.fillStyle = color;
          ctx.fillRect(x + dx, y + dy, wide, tall);
        };
      ctx.globalAlpha = 0.9 * night;
      put(0, 0, 6, 6, "#ffd596");
      put(1, -1, 4, 8, "#ffd596");
      put(3, 0, 1, 4, "#4a3040");
      put(3, 3, 3, 1, "#4a3040");
    }
    ctx.globalAlpha = 1;
  }
  // No lit windows behind a fire: the hot air would make them swim.
  function douse(canvas, windows, fires) {
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#4f3349";
    return windows.filter(({ x, y, n, layer }) => {
      const near = layer < 2 && fires.some((f) => Math.abs(x - f.x) < f.span + 9 && y > f.y - 34 && y < f.y + 4);
      if (near) ctx.fillRect(x, y, n, n + 1);
      return !near;
    });
  }
  return { paint, live, glow, douse };
}
