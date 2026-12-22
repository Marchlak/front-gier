"use strict";
// The outskirts: rubble below the houses, a cratered field and the road on top of the bunker.
function createField(noise) {
  const kit = landscapeKit(noise),
    { mix } = kit;
  let S = null;
  function paint({ ctx, brush, w, h, ground, sunX }) {
    const tools = brush(ctx),
      { box, poly } = tools,
      k = kit.on(ctx, tools, sunX, 2, [], 1234),
      { r, line } = k,
      big = w > 420;
    S = { w, h, ground, pools: [], smoke: null, wires: [] };
    const H = (f) => Math.round(h * f);
    // The closer to the road, the warmer and lighter: the same clay as in the section of the bunker.
    const back = H(0.668),
      end = ground + 7;
    const soil = (y) => mix("#35283c", "#5a4044", Math.max(0, Math.min(1, (y - back) / (ground - back))) ** 0.9);
    const lit = (y) => mix("#7a5058", "#b0735a", Math.max(0, Math.min(1, (y - back) / (ground - back))));
    const deep = (y) => mix("#251d30", "#33252f", Math.max(0, Math.min(1, (y - back) / (ground - back))));
    const crest = (x) => back + 3 * Math.sin(x * 0.021 + 1) + 2 * Math.sin(x * 0.057) + Math.sin(x * 0.19);
    for (let x = 0; x < w; x++) {
      const top = Math.round(crest(x));
      for (let y = top; y < end; y += 2) box(x, y, 1, 2, soil(y + (((x * 7 + y * 3) % 5) - 2)));
      box(x, top, 1, 1, lit(top));
    }
    // Bands of ground: small humps with a lit edge.
    for (const [f, amp, phase] of [
      [0.695, 2, 0.4],
      [0.716, 2.4, 2.1],
      [0.739, 2, 4],
    ]) {
      const base = H(f);
      for (let x = 0; x < w; x++) {
        const y = Math.round(base + amp * Math.sin(x * 0.033 + phase) + amp * 0.5 * Math.sin(x * 0.11 + phase));
        if (Math.sin(x * 0.047 + phase * 3) > -0.35)
          (box(x, y, 1, 1, mix(soil(y), lit(y), 0.55)), box(x, y + 1, 1, 3, mix(soil(y), deep(y), 0.42)));
      }
    }
    const scatterAt = (n, from, to, paintOne) => {
      for (let i = 0; i < n; i++) {
        const y = from + (to - from) * Math.sqrt(r());
        paintOne(r() * w, y, (y - back) / (ground - back));
      }
    };
    scatterAt(w * 1.1, back + 6, ground - 8, (x, y, f) =>
      box(x, y, 1 + r() * (2 + f * 5), 1, r() < 0.45 ? mix(soil(y), lit(y), 0.5) : deep(y)),
    );

    // ---- Rubble below the houses: heaps of brick, stumps of walls, beams ----
    const heap = (cx, wide, tall) => {
      for (let x = -wide; x <= wide; x++) {
        const f = 1 - Math.abs(x / wide) ** 1.5,
          up = Math.round(tall * f + (r() - 0.5) * 2),
          y = Math.round(crest(cx + x)) + 4;
        if (up < 1) continue;
        box(cx + x, y - up, 1, up + 2, x > wide * 0.2 ? "#4b3341" : "#3a2a3c");
        if (r() < 0.8) box(cx + x, y - up, 1, 1, x > -wide * 0.2 ? "#a8695a" : "#6d4a55");
      }
      for (let i = 0; i < wide * tall * 0.16; i++) {
        const u = (r() - 0.5) * 1.7,
          x = cx + u * wide,
          room = tall * (1 - Math.abs(u) ** 1.5),
          y = crest(x) + 3 - r() * room;
        if (room < 2) continue;
        const tone = r();
        box(x, y, 3, 2, tone < 0.4 ? "#7d4a48" : tone < 0.7 ? "#5d3f4a" : "#6f5a5c");
        box(x, y, 3, 1, tone < 0.4 ? "#b5705a" : "#8f6a66");
        box(x, y + 2, 3, 1, "#2a2032");
      }
      for (let i = 0; i < 3; i++) {
        const x = cx + (r() - 0.5) * wide,
          y = crest(x) - tall * 0.55,
          a = (r() - 0.5) * 2.4;
        line(x, y + 4, x + a * 6, y - 5 - r() * 5, "#2a2032");
        line(x + 1, y + 4, x + a * 6 + 1, y - 5 - r() * 5, "#7d5450");
      }
    };
    const stub = (x, wide, tall) => {
      const y = Math.round(crest(x + wide / 2)) + 4;
      for (let i = 0; i < wide; i++) {
        const cut = Math.round(tall * (0.55 + 0.45 * Math.abs(Math.sin(i * 0.45 + x))) - (i % 5 === 0 ? 1 : 0));
        box(x + i, y - cut, 1, cut, i > wide - 3 ? "#7d4d50" : "#4f3745");
        box(x + i, y - cut, 1, 1, "#b8755e");
      }
      for (let j = 3; j < tall; j += 3)
        for (let i = (j % 2) * 2; i < wide - 2; i += 5) if (j < tall * 0.55) box(x + i, y - j, 3, 1, "#3d2b3a");
      if (wide > 14)
        (box(x + 5, y - Math.round(tall * 0.5), 4, Math.round(tall * 0.36), "#241b2e"),
          box(x + 4, y - Math.round(tall * 0.5) - 1, 6, 1, "#8a5a58"));
    };
    for (let x = -6; x < w + 10;) {
      const wide = 10 + r() * 17;
      heap(x, wide, 4 + r() * 8);
      x += wide * (1 + r() * 0.7);
    }
    for (let i = 0; i < w / 64; i++)
      stub(Math.round(((i + 0.2 + r() * 0.6) / (w / 64)) * w), 9 + Math.floor(r() * 14), 9 + r() * 8);

    // ---- Shell craters with water that reflects the sky ----
    const crater = (cx, cy, rx, water = true) => {
      const ry = rx * 0.27,
        f = (cy - back) / (ground - back);
      for (let j = -Math.ceil(ry) - 2; j <= ry + 2; j++) {
        const outer = Math.sqrt(Math.max(0, 1 - (j / (ry + 2)) ** 2)) * (rx + 4),
          inner = Math.sqrt(Math.max(0, 1 - (j / ry) ** 2)) * rx,
          y = Math.round(cy + j);
        if (outer > 1) box(cx - outer, y, outer * 2, 1, mix(soil(cy), lit(cy), j < 0 ? 0.32 : 0.16));
        if (inner > 1) {
          box(cx - inner, y, inner * 2, 1, deep(cy));
          box(cx - inner, y, Math.max(1, inner * 0.34), 1, mix(soil(cy), lit(cy), 0.62)); // the sun is on the right
        }
      }
      for (let i = 0; i < rx; i++) {
        const a = r() * Math.PI * 2;
        box(
          cx + Math.cos(a) * (rx + 2 + r() * 6),
          cy + Math.sin(a) * (ry + 1 + r() * 2),
          1 + r() * 2,
          1,
          r() < 0.5 ? lit(cy) : deep(cy),
        );
      }
      if (!water) return;
      const sky = Math.exp(-(((cx - sunX) / (w * 0.3)) ** 2));
      for (let j = 0; j <= ry * 0.62; j++) {
        const half = Math.sqrt(1 - (j / (ry * 0.62 + 0.4)) ** 2) * rx * 0.66;
        box(
          cx - half + 1,
          cy + j,
          half * 2,
          1,
          mix(mix("#7a4d63", "#d67d64", 0.3 + 0.6 * sky), "#33253a", j / (ry + 1)),
        );
      }
      S.pools.push({ x: cx, y: cy, half: rx * 0.55, f });
    };
    const holes = big
      ? [
          [0.135, 0.703, 13],
          [0.29, 0.737, 22],
          [0.395, 0.701, 11],
          [0.545, 0.742, 25],
          [0.665, 0.707, 14],
          [0.79, 0.735, 21],
          [0.955, 0.712, 15],
        ]
      : [
          [0.24, 0.735, 17],
          [0.7, 0.71, 11],
          [0.88, 0.742, 14],
        ];
    for (const [f, y, rx] of holes) crater(Math.round(w * f), H(y), rx);

    // ---- Road: cracked asphalt, kerb, track marks, puddles ----
    const road = ground - 11;
    for (let x = 0; x < w; x++) {
      const bite = Math.max(0, Math.round(2.2 * Math.sin(x * 0.07 + 1) + 1.6 * Math.sin(x * 0.23)));
      box(x, road + bite, 1, ground + 2 - road - bite, "#463a4a");
      box(x, road + bite, 1, 1, "#9a6a60");
      box(x, road + bite + 1, 1, 1, "#5f4850");
    }
    for (let i = 0; i < w * 0.8; i++) {
      const y = road + 3 + r() * 9;
      box(r() * w, y, 1 + r() * 6, 1, r() < 0.5 ? "#574958" : "#3a2f3f");
    }
    // Cracks and patches.
    for (let i = 0; i < w / 26; i++) {
      let x = r() * w,
        y = road + 3;
      for (let j = 0; j < 9 && y < ground; j++) box((x += (r() - 0.35) * 4), (y += r() * 1.6), 2, 1, "#2f2430");
    }
    for (let i = 0; i < w / 90; i++) {
      const x = r() * w;
      box(x, road + 5, 12 + r() * 12, 3, "#463541");
      box(x, road + 5, 12, 1, "#6b5157");
    }
    for (const y of [ground - 5, ground - 1])
      for (let x = (y % 3) * 2; x < w; x += 4)
        if (Math.sin(x * 0.02 + y) > -0.75) (box(x, y, 2, 1, "#33262f"), box(x + 2, y, 1, 1, "#7a5a58"));
    for (const f of big ? [0.075, 0.225, 0.36, 0.5, 0.61, 0.735, 0.87] : [0.2, 0.66]) {
      const cx = Math.round(w * (f + (r() - 0.5) * 0.02)),
        cy = ground - 3 - Math.floor(r() * 4),
        half = 9 + r() * 12,
        sky = Math.exp(-(((cx - sunX) / (w * 0.3)) ** 2));
      for (let j = -1; j <= 1; j++)
        box(
          cx - half + Math.abs(j) * 4,
          cy + j,
          half * 2 - Math.abs(j) * 8,
          1,
          mix("#80505f", "#e08a68", (j < 0 ? 0.25 : 0.08) + 0.6 * sky),
        );
      box(cx - half + 3, cy + 2, half * 2 - 6, 1, "#33262f");
      S.pools.push({ x: cx, y: cy, half: half * 0.7, f: 1 });
    }
    // The verge above the bunker.
    for (let x = 0; x < w; x++) {
      box(x, ground + 1, 1, 7, "#3f2f36");
      box(x, ground + 1, 1, 1, x % 9 < 7 ? "#b07a62" : "#4d3a40");
      if (r() < 0.3) box(x, ground + 2 + r() * 3, 2, 1, "#6b4d49");
      if (r() < 0.2) box(x, ground - r() * 2, 1, 3, r() < 0.5 ? "#8d6a50" : "#6b5c46");
    }

    // ---- Things in the field ----
    const y0 = (x) => Math.round(crest(x));
    const tree = (x, y, tall) => {
      const branch = (bx, by, long, angle, wide) => {
        const ex = bx + Math.cos(angle) * long,
          ey = by + Math.sin(angle) * long;
        for (let i = 0; i < wide; i++)
          line(bx + i, by, ex + (i ? 0.4 : 0), ey, i === wide - 1 && wide > 1 ? "#9a6258" : "#2a2032");
        if (long > 4)
          for (const turn of [-0.55 - r() * 0.3, 0.45 + r() * 0.35])
            branch(ex, ey, long * (0.55 + r() * 0.15), angle + turn, wide > 1 ? wide - 1 : 1);
      };
      branch(x, y + 3, tall * 0.42, -Math.PI / 2 + (r() - 0.5) * 0.24, 3);
      box(x - 2, y + 2, 7, 2, deep(y));
      box(x - 1, y + 2, 4, 1, "#6d4a55");
    };
    for (const f of big ? [0.118, 0.345, 0.442, 0.62, 0.712, 0.862, 0.975] : [0.12, 0.5, 0.9]) {
      const x = Math.round(w * f);
      tree(x, y0(x) + 6, 30 + r() * 18);
    }
    // Street lamps, one of them broken.
    (big ? [0.183, 0.415, 0.578, 0.752, 0.925] : [0.3, 0.76]).forEach((f, i) => {
      const x = Math.round(w * f),
        y = y0(x) + 9;
      box(x - 1, y - 2, 4, 3, "#33273a");
      if (i === 2) {
        box(x, y - 17, 2, 17, "#33273a");
        box(x + 1, y - 17, 1, 17, "#a86d5c");
        line(x + 1, y - 17, x + 14, y - 6, "#33273a");
        line(x + 1, y - 18, x + 14, y - 7, "#a86d5c");
        box(x + 13, y - 6, 5, 2, "#5a4049");
        return;
      }
      box(x, y - 37, 2, 37, "#33273a");
      box(x + 1, y - 37, 1, 37, "#a86d5c");
      box(x - 7, y - 38, 9, 1, "#33273a");
      box(x - 7, y - 39, 9, 1, "#8a5a56");
      box(x - 9, y - 38, 5, 2, "#6d4a52");
      box(x - 8, y - 36, 3, 1, "#c9967a");
    });
    // A tram on its rails.
    if (big) {
      const x = Math.round(w * 0.468),
        y = y0(x + 26) + 13;
      for (let i = -34; i < 96; i += 5) box(x + i, y + 1, 3, 1, "#2a2032");
      line(x - 36, y, x + 98, y, "#a8705e");
      line(x - 36, y + 2, x + 98, y + 2, "#7d5452");
      poly(
        [
          [x, y - 3],
          [x + 1, y - 21],
          [x + 56, y - 20],
          [x + 57, y - 2],
        ],
        "#6b3a40",
      );
      box(x + 1, y - 9, 56, 7, "#8f7058");
      box(x + 1, y - 9, 56, 1, "#d6a070");
      box(x + 1, y - 21, 55, 1, "#e08f68");
      box(x + 1, y - 20, 55, 2, "#7d4748");
      box(x + 54, y - 20, 3, 17, "#a8605a");
      for (let i = 0; i < 6; i++) {
        const wx = x + 4 + i * 8.4;
        box(wx, y - 17, 6, 6, i % 3 === 1 ? "#7d5561" : "#1d1726");
        if (i % 3 !== 1) (box(wx, y - 17, 1, 3, "#b08a88"), box(wx + 2, y - 13, 1, 2, "#b08a88"));
        box(wx, y - 11, 6, 1, "#a87358");
      }
      box(x + 20, y - 18, 7, 14, "#1d1726");
      box(x + 20, y - 18, 1, 14, "#a8605a");
      for (const i of [7, 15, 38, 46]) (box(x + i, y - 2, 5, 3, "#17131d"), box(x + i + 1, y - 2, 2, 1, "#6d5458"));
      line(x + 28, y - 21, x + 22, y - 31, "#2a2032");
      line(x + 22, y - 31, x + 32, y - 31, "#8a5a56");
      k.hole(x + 43, y - 16, 8, 7, 6, {
        dark: "#1d1726",
        face: "#6b3a40",
        side: "#4d2c35",
        trim: "#7d4748",
        light: "#c9785e",
      });
      for (let i = 0; i < 26; i++) box(x + 34 + r() * 26, y - 1 + r() * 4, 2, 1, r() < 0.5 ? "#9a5a50" : "#3a2a3a");
    }
    // A burnt-out car, still smouldering.
    if (big) {
      const x = Math.round(w * 0.262),
        y = H(0.712) + 6;
      box(x - 3, y, 42, 2, "#251d2c");
      poly(
        [
          [x, y - 2],
          [x + 1, y - 9],
          [x + 10, y - 10],
          [x + 15, y - 17],
          [x + 28, y - 17],
          [x + 33, y - 9],
          [x + 39, y - 8],
          [x + 40, y - 2],
        ],
        "#3d2c35",
      );
      box(x + 1, y - 9, 38, 1, "#9a6052");
      box(x + 15, y - 17, 13, 1, "#c98062");
      line(x + 28, y - 17, x + 33, y - 9, "#c98062");
      box(x + 38, y - 8, 2, 6, "#8a5048");
      box(x + 14, y - 15, 6, 5, "#1d1624");
      box(x + 22, y - 15, 7, 5, "#1d1624");
      box(x + 21, y - 9, 1, 7, "#251b28");
      for (let i = 0; i < 16; i++)
        box(x + 2 + r() * 34, y - 8 + r() * 5, 2 + r() * 2, 1, r() < 0.5 ? "#7d4a3e" : "#2a1f2a");
      for (const i of [5, 29]) (box(x + i, y - 3, 7, 4, "#17131d"), box(x + i + 2, y - 2, 3, 2, "#5a484e"));
      S.smoke = [x + 7, y - 10];
    }
    // Tank traps, barbed wire, a mine warning.
    const hedgehog = (x, y, s) => {
      for (const [a, b, c, d] of [
        [-1, 0, 1, -1.5],
        [1, 0, -1, -1.5],
        [-0.2, 0.1, 0.15, -1.7],
      ])
        for (let q = 0; q < 2; q++) line(x + a * s, y + b * s + q, x + c * s, y + d * s + q, q ? "#2a2130" : "#a87060");
      box(x - s, y + 1, s * 2 + 2, 1, "#251d2c");
    };
    for (const [f, y, s] of big
      ? [
          [0.072, 0.742, 9],
          [0.107, 0.748, 9],
          [0.432, 0.745, 9],
          [0.846, 0.748, 9],
          [0.882, 0.741, 9],
        ]
      : [
          [0.1, 0.745, 8],
          [0.55, 0.748, 8],
        ])
      hedgehog(Math.round(w * f), H(y), s);
    for (const [a, b] of big
      ? [
          [0.15, 0.245],
          [0.335, 0.415],
          [0.615, 0.755],
          [0.905, 1.01],
        ]
      : [
          [0.28, 0.48],
          [0.62, 0.98],
        ]) {
      const base = H(0.757);
      for (let x = Math.round(w * a), n = 0; x < w * b; x += 15, n++) {
        const lean = (n % 3) - 1;
        line(x, base + 1, x + lean, base - 11, "#2a2032");
        line(x + 1, base + 1, x + 1 + lean, base - 11, "#9a6a5a");
      }
      for (const up of [4, 9])
        for (let x = Math.round(w * a); x < w * b - 14; x++) {
          const y = base - up + Math.round(1.6 * Math.sin((((x - w * a) % 15) / 15) * Math.PI));
          box(x, y, 1, 1, x % 6 === 0 ? "#c98a70" : "#5d4650");
          if (x % 6 === 0) box(x, y - 1, 1, 3, "#8a6560");
        }
    }
    if (big) {
      const x = Math.round(w * 0.317),
        y = H(0.758);
      box(x, y - 15, 1, 16, "#8a6050");
      poly(
        [
          [x - 6, y - 14],
          [x + 1, y - 25],
          [x + 8, y - 14],
        ],
        "#b5483c",
      );
      poly(
        [
          [x - 3, y - 15],
          [x + 1, y - 22],
          [x + 5, y - 15],
        ],
        "#e8c490",
      );
      box(x, y - 20, 2, 3, "#251d2c");
      box(x, y - 16, 2, 1, "#251d2c");
    }
    // Tufts of grass, denser near the road.
    scatterAt(w * 0.2, back + 14, ground - 12, (x, y, f) => {
      for (let i = 0; i < 3; i++)
        box(x + i, y - 1 - r() * (2 + f * 3), 1, 4, r() < 0.3 ? "#8d6a50" : r() < 0.6 ? "#5a4c42" : "#453a3c");
    });

    // ---- Telegraph poles ----
    const pole = (x, y, top) => {
      for (let j = top; j <= y; j++) {
        const lean = Math.round((j - top) * -0.02);
        box(x + lean, j, 4, 1, "#33273a");
        box(x + 2 + lean, j, 1, 1, "#5a4048");
        box(x + 3 + lean, j, 1, 1, j % 9 < 7 ? "#b07060" : "#7d5452");
      }
      for (const [dy, half] of [
        [4, 11],
        [13, 9],
      ]) {
        box(x + 2 - half, top + dy, half * 2, 2, "#33273a");
        box(x + 2 - half, top + dy, half * 2, 1, "#a06658");
        for (const i of [-half + 1, -half + 6, half - 7, half - 2])
          (box(x + 2 + i, top + dy - 3, 2, 3, "#6b8080"), box(x + 3 + i, top + dy - 3, 1, 1, "#d9e0d0"));
      }
      line(x + 3, top + 6, x + 9, top + 13, "#33273a");
      box(x - 3, y - 1, 10, 3, "#2a2032");
      box(x - 2, y - 1, 7, 1, "#8a5a50");
    };
    if (big) {
      const a = Math.round(w * 0.044),
        b = Math.round(w * 0.212),
        top = H(0.33),
        low = H(0.545);
      S.wires.push(
        [a - 7, top + 1, -20, top - 16],
        [a + 11, top + 1, -20, top - 6],
        [a - 7, top + 1, b - 5, low + 1, 40],
        [a + 11, top + 1, b + 7, low + 1, 44],
        [a + 9, top + 10, b + 5, low + 10, 40],
      );
      pole(b, H(0.735), low);
      pole(a, H(0.772), top);
    }
    // One warm glow of the sun over the whole field.
    ctx.save();
    ctx.globalCompositeOperation = "source-atop";
    for (let x = 0; x < w; x += 4) {
      ctx.globalAlpha = 0.15 * Math.exp(-(((x - sunX) / (w * 0.24)) ** 2));
      ctx.fillStyle = "#ff9a6a";
      ctx.fillRect(x, back - 4, 4, end - back);
    }
    ctx.restore();
  }
  function live({ ctx, box, ball, t, trauma }) {
    // Wires sway in the wind, and more after a blast.
    for (const [x0, y0, x1, y1, sag = 4] of S.wires) {
      const n = Math.abs(x1 - x0),
        dir = Math.sign(x1 - x0);
      let before = y0;
      for (let i = 0; i <= n; i++) {
        const f = i / n,
          y = Math.round(
            y0 +
              (y1 - y0) * f +
              sag * 4 * f * (1 - f) * (1 + 0.03 * Math.sin(t * 1.3 + x0)) +
              (0.6 + trauma * 3) * Math.sin(t * 2.1 + f * 7 + y0) * f * (1 - f) * 2,
          );
        box(x0 + dir * i, Math.min(y, before), 1, Math.max(1, Math.abs(y - before)), "#2a2032");
        before = y;
      }
    }
    // Glints on the water.
    S.pools.forEach(({ x, y, half }, i) => {
      for (let q = 0; q < 2; q++) {
        const a = Math.sin(t * (0.8 + q * 0.5) + i * 2.4 + q);
        if (a < 0.35) continue;
        ctx.globalAlpha = (a - 0.35) * 0.9;
        box(x + Math.sin(i * 5 + q * 3 + t * 0.2) * half * 0.8, y + q, 3 + (i % 3), 1, "#ffc79a");
      }
    });
    if (S.smoke)
      for (let j = 8; j >= 0; j--) {
        const f = (t * 0.11 + j / 9) % 1;
        ctx.globalAlpha = 0.3 * Math.min(1, f * 6) * (1 - f);
        ball(
          S.smoke[0] + f * f * 22 + Math.sin(f * 6 + j) * 2,
          S.smoke[1] - f * 40,
          1.4 + f * 6,
          f < 0.25 ? "#4a3640" : "#6b5058",
        );
      }
    ctx.globalAlpha = 1;
  }
  return { paint, live };
}
