"use strict";
(() => {
  // All artwork is drawn on a small pixel grid, then enlarged by the browser.
  function noise(seed) {
    return () => {
      seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }
  function brush(ctx) {
    function box(x, y, w, h, color) {
      ctx.fillStyle = color;
      ctx.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
    }
    function poly(points, color) {
      const ymin = Math.floor(Math.min(...points.map((t) => t[1]))),
        ymax = Math.ceil(Math.max(...points.map((t) => t[1])));
      ctx.fillStyle = color;
      for (let i = ymin; i < ymax; i++) {
        const y = i + 0.5,
          cuts = [];
        for (let j = 0; j < points.length; j++) {
          const [x0, y0] = points[j],
            [x1, y1] = points[(j + 1) % points.length];
          if (y0 > y !== y1 > y) cuts.push(x0 + ((x1 - x0) * (y - y0)) / (y1 - y0));
        }
        cuts.sort((a, b) => a - b);
        for (let n = 0; n + 1 < cuts.length; n += 2) {
          const start = Math.round(cuts[n]);
          ctx.fillRect(start, i, Math.max(1, Math.round(cuts[n + 1]) - start), 1);
        }
      }
    }
    return { box, poly };
  }

  const canvas = document.getElementById("landscape");
  if (!canvas) return;
  const artCtx = canvas.getContext("2d");
  const artRaster = brush(artCtx);
  // Anything that shines on its own goes to a second canvas, which stays bright at night.
  const glowCanvas = document.createElement("canvas");
  const glowCtx = glowCanvas.getContext("2d");
  const glowRaster = brush(glowCtx);
  let ctx = artCtx,
    raster = artRaster;
  function onGlow(paint) {
    [ctx, raster] = [glowCtx, glowRaster];
    paint();
    [ctx, raster] = [artCtx, artRaster];
  }
  const lighting = createLighting(canvas, glowCanvas, () => draw());
  const box = (x, y, dx, dy, color) => raster.box(x, y, dx, dy, color);
  const poly = (points, color) => raster.poly(points, color);
  const preference = matchMedia("(prefers-reduced-motion: reduce)");
  let elapsed = 0,
    last = 0,
    frame = 0,
    visible = true;
  let sky, sun, clouds, hills, townBack, townFront, roofLine, foreground, w, h, ground;
  let windows = [];
  // One grid for every drawing pass.
  const detail = 1;
  const snap = (value) => Math.round(value * detail) / detail;
  function layer(draw) {
    const layer = document.createElement("canvas");
    layer.width = w;
    layer.height = h;
    draw(brush(layer.getContext("2d")));
    return layer;
  }
  const burnSites = [];
  function sunPlace() {
    return [
      Math.round(w * 0.818),
      Math.round(h * (w < h ? 0.17 : 0.285)),
      Math.round(Math.min(w * 0.105, h * 0.065)),
    ];
  }
  function snag({ box, poly }, x, y, size, tone, lean) {
    const top = x + lean * size * 0.22;
    poly(
      [
        [x - 2, y],
        [x + 1, y],
        [top + 1, y - size * 0.74],
        [top - 1, y - size],
        [top - 2, y - size * 0.75],
      ],
      tone,
    );
    for (let k = 0; k < 3; k++) {
      const sign = k % 2 ? 1 : -1;
      const bx = x + (top - x) * (0.3 + k * 0.2),
        by = y - size * (0.32 + k * 0.2);
      poly(
        [
          [bx - 1, by + 1],
          [bx + 1, by],
          [bx + sign * size * 0.21, by - size * 0.13],
          [bx + sign * size * 0.25, by - size * 0.28],
          [bx + sign * size * 0.18, by - size * 0.15],
        ],
        tone,
      );
    }
    box(x - 2, y - 1, 5, 2, tone);
  }
  function terrain(paint) {
    let { box, poly } = paint;
    const r = noise(971);

    const pal = [
      "#13192f",
      "#394365",
      "#936580",
      "#fa9871",
      "#ffd28b",
      "#313757",
      "#745475",
      "#f6a17f",
      "#674761",
      "#403851",
      "#302c40",
      "#232436",
    ];
    const levels = [
      "#13182f",
      "#191e3a",
      "#222944",
      "#292f51",
      "#323858",
      "#41405f",
      "#504661",
      "#644962",
      "#785067",
      "#92596c",
      "#a7616c",
      "#bd6e70",
      "#d27a6f",
      "#e9846b",
      "#f69570",
      "#ffaa74",
      "#ffbd82",
      "#ffca87",
    ];
    box(0, 0, w, h, levels[0]);
    for (let i = 1; i < levels.length; i++) {
      const y = Math.round((i * h * 0.49) / levels.length);
      box(0, y, w, h - y, levels[i]);
      for (let x = 0; x < w; x += 2) if (r() > 0.36) box(x, y - 1, 1, 1, levels[i]);
    }
    const [sx, sy, R] = sunPlace();
    function disc(x, y, rad, col) {
      for (let j = -rad; j <= rad; j++) {
        let dx = Math.round(Math.sqrt(rad * rad - j * j));
        box(x - dx, y + j, 2 * dx + 1, 1, col);
      }
    }
    // The sky, sun and clouds are separate layers, so that each can move at its own pace.
    sun = layer(() => {});
    clouds = layer(() => {});
    hills = layer(() => {});
    const onSky = box,
      onSun = brush(sun.getContext("2d")).box,
      onCloud = brush(clouds.getContext("2d")).box;
    // Clouds drift in a loop, so whatever leaves one side continues on the other.
    const onLoop = (x, y, dx, dy, col) => {
      for (const turn of [-w, 0, w]) if (x + turn < w && x + turn + dx > 0) onCloud(x + turn, y, dx, dy, col);
    };
    box = onSun;
    for (let i = 6; i > 0; i--) disc(sx, sy, R + Math.round(R * i * 0.28), "#ffb96a14");
    box = onSky;
    for (let i = 0; i < w * 0.37; i++) {
      const x = r() * w,
        y = r() * h * 0.31;
      box(x, y, 1, 1, r() < 0.18 ? "#fce4b68a" : "#ffe6c438");
    }
    box = onSun;
    disc(sx, sy, R, "#ffe5ae");
    for (let k = 0; k < 11; k++)
      disc(
        sx + Math.round((r() - 0.5) * R * 1.35),
        sy + Math.round((r() - 0.5) * R * 1.38),
        Math.floor(1 + r() * R * 0.18),
        "#e1955d34",
      );
    box = onLoop;
    function cloud(x, y, length, ht, col, light) {
      let step = 0;
      for (let i = 0; i < length; i++) {
        if (r() < 0.34) step = (r() - 0.5) * ht * 0.2;
        const pos = i / length,
          rise = Math.sin(Math.PI * pos);
        const top = Math.round(
          y - rise * ht * (0.64 + 0.18 * Math.sin(i * 0.14) + 0.13 * Math.sin(i * 0.32)) - step,
        );
        const end = Math.round(y + rise * ht * 0.13 * (1 + Math.sin(i * 0.17)));
        box(x + i, top, 1, end - top, col);
        if (i > length * 0.12 && r() < 0.84) box(x + i, end, 1, 1, light);
      }
    }
    for (let i = 0; i < 18; i++) {
      let x = (r() * 1.45 - 0.36) * w,
        y = (0.025 + r() * 0.4) * h;
      const scale = y / h < 0.24 ? 1 : 0.5;
      if (Math.abs(y - sy) < R * 0.7 && x < sx && x + w * 0.32 > sx) continue;
      cloud(
        x,
        y,
        w * (0.1 + r() * 0.34),
        scale * (6 + r() * 27),
        pal[y < h * 0.18 ? 5 : 6] + (i % 2 ? "78" : "a0"),
        pal[7] + "48",
      );
    }
    for (let i = 0; i < 50; i++) {
      const x = r() * w,
        y = h * (0.26 + r() * 0.22);
      box(x, y, 2 + r() * w * 0.125, r() > 0.8 ? 2 : 1, (r() < 0.4 ? pal[7] : pal[6]) + "54");
    }
    box = onSun;
    for (let i = 0; i < 5; i++)
      box(sx - R * 1.65 + r() * R, sy + R * (0.3 + i * 0.16), R * (1.25 + r() * 1.45), 1, pal[3] + "b0");

    const H = (f) => Math.round(h * f);
    function ridge(base, amp, col, phase) {
      let step = 0;
      for (let x = 0; x < w; x++) {
        step = 0.88 * step + (r() - 0.5) * 1.25;
        const top = Math.round(
          h * base +
            amp * (Math.sin(x * 0.027 + phase) + 0.36 * Math.sin(x * 0.087) + 0.14 * Math.sin(x * 0.17)) +
            step,
        );
        box(x, top, 1, h - top, col);
      }
    }
    ({ box, poly } = brush(hills.getContext("2d")));
    ridge(0.457, h * 0.023, "#975770", 1);
    ridge(0.487, h * 0.018, "#744860", 2);
    // Each facade extends all the way down into the next bank of earth.
    const bottom = H(0.735);
    function stack(x, y, height, dark, light) {
      box(x, y - height, 4, height + 1, dark);
      box(x + 3, y - height, 1, height, light);
      box(x - 1, y - height, 6, 2, dark);
      for (let k = 4; k < height; k += 7) box(x, y - height + k, 4, 1, "#2e263c77");
    }
    function facade(x, width, roof, layer, i, burn) {
      const [dark, face, side, light, trim] = [
        ["#52364f", "#65425a", "#593b52", "#ae6b69", "#7f5063"],
        ["#3b2d49", "#4f3851", "#412f49", "#95566a", "#67435a"],
        ["#241f36", "#392d44", "#30263d", "#835367", "#51364e"],
      ][layer];
      const left = x + 1,
        end = x + width,
        split = end - Math.floor(width * 0.24);
      const n = layer + 1;
      box(x, roof, width, bottom - roof, face);
      box(split, roof, end - split, bottom - roof, side);
      box(end - 1, roof, 1, bottom - roof, dark);
      if (!burn) {
        if (i % 4 === 0) {
          let pitch = Math.min(8, Math.floor(width / 3));
          poly(
            [
              [x - 1, roof],
              [x + pitch, roof - pitch],
              [end - pitch + 1, roof - pitch],
              [end + 1, roof],
            ],
            dark,
          );
          box(x + pitch, roof - pitch, end - x - pitch * 2 + 1, 1, trim);
        } else if (i % 4 === 1) {
          box(x + 2, roof - 3, Math.floor(width * 0.48), 3, side);
          box(x + 4, roof - 5, 2, 3, dark);
        } else if (i % 4 === 2) {
          for (let j = 0; j < width - 5; j += 6)
            poly(
              [
                [x + j, roof],
                [x + j + 6, roof - 4],
                [x + j + 6, roof],
              ],
              dark,
            );
        }
        box(x, roof, width, 1, trim);
        box(x, roof + 1, width, 1, dark);
        if (i % 6 === 1) stack(split, roof, layer === 1 ? 20 : 9, dark, trim);
      }
      const dx = layer === 0 ? 4 : layer === 1 ? 5 : 7,
        dy = dx + 1;
      for (let y = roof + 3; y < Math.min(roof + 43, bottom - 4); y += dy) {
        if (layer) box(left, y + dy - 2, width - 2, 1, side);
        for (let xx = left + 1; xx < end - n; xx += dx) {
          const lit = r() < 0.105;
          const tint = lit ? (layer === 2 ? "#cd7851" : "#c47a61") : dark;
          box(xx, y, n, n + 1, tint);
          if (lit) windows.push({ x: xx, y, n, layer, tint: n > 1 ? "#ffb762" : tint });
          if (n > 1) {
            box(xx, y + n + 1, n, 1, trim);
            if (lit) box(xx, y + 1, 1, n, "#ffb762");
            if (n === 3) box(xx + 1, y, 1, 4, side);
          }
        }
      }
      if (burn) {
        const fx = Math.round(x + width * 0.48);
        const size = Math.round(width * 0.24);
        for (let j = x; j < end; j++) {
          const cut =
            Math.abs(j - fx) < size ? 0 : Math.floor(2 + 3 * r() + Math.min(7, Math.abs(j - fx) - size));
          if (cut > 0) box(j, roof - cut, 1, cut + 1, side);
          box(j, roof - cut, 1, 1, Math.abs(j - fx) < size + 2 ? "#b76850" : trim);
        }
        stack(end - 5, roof, 15, dark, "#8e5757");
        box(x + 2, roof - 10, 2, 10, dark);
        burnSites.push({ x: fx, y: roof, span: size, phase: i * 3.1, dx, dy });
        box(fx - size, roof, 2 * size, 2, "#733d42");
        for (let j = -1; j < 2; j++) {
          let xx = fx + j * dx - 1;
          box(xx, roof + 3, 3, 5, "#2b2236");
          box(xx, roof + 3, 2, 3, "#b05642");
          box(xx, roof + 6, 2, 1, "#ffc075");
        }
      }
    }
    townBack = layer(() => {});
    townFront = layer(() => {});
    windows = [];
    ({ box, poly } = brush(townBack.getContext("2d")));
    for (let depth = 0; depth < 2; depth++) {
      let i = depth;
      for (let x = -5; x < w; i++) {
        const width = Math.floor(8 + depth * 7 + r() * (9 + depth * 8));
        const roof = H(0.454 + 0.065 * depth + r() * 0.061 + 0.014 * Math.sin(x * 0.021));
        facade(x, width, roof, depth, i, false);
        x += width - Math.floor(2 * r());
      }
    }
    const bx = Math.floor(w * 0.695),
      by = H(w < h ? 0.47 : 0.447);
    box(bx - 5, by, 11, bottom - by, "#473449");
    box(bx + 2, by, 4, bottom - by, "#6b4155");
    poly(
      [
        [bx - 6, by],
        [bx, by - 17],
        [bx + 7, by],
      ],
      "#473449",
    );
    box(bx, by - 21, 1, 8, "#473449");
    box(bx - 2, by - 19, 5, 1, "#473449");
    box(bx - 6, by, 13, 1, "#a76463");
    for (let j = -3; j <= 3; j += 3) box(bx + j, by + 3, 1, 4, "#d58662");
    const towerX = Math.floor(w * 0.92),
      towerY = H(0.44);
    const tower = "#352943";
    for (let j = 0; j < 2; j++) {
      const tx = towerX + j * 12;
      box(tx, towerY, 2, bottom - towerY, tower);
      box(tx, towerY - 18, 1, 18, tower);
    }
    for (let k = 0; k < bottom - towerY - 12; k += 12) {
      for (let j = 0; j < 12; j++) {
        box(towerX + j, towerY + k + j, 2, 1, tower);
        box(towerX + 12 - j, towerY + k + j, 2, 1, tower);
      }
    }
    box(towerX - 2, towerY - 9, 18, 10, tower);
    box(towerX - 4, towerY - 10, 22, 2, tower);
    box(towerX - 1, towerY - 6, 15, 3, "#b56b5c");
    box(towerX + 5, towerY - 6, 2, 3, tower);
    // Foreground row follows the same terrain profile as the rubble bank.
    burnSites.length = 0;
    let j = 0;
    const blocks = [];
    for (let x = -10; x < w;) {
      const width = Math.round(24 + r() * 19);
      blocks.push({ x, width, roof: H(0.58 + 0.027 * Math.sin(x * 0.025) + r() * 0.042), i: j++ });
      x += width;
    }
    for (const f of w < 360 ? [0.165, 0.82] : [0.255, 0.775]) {
      const candidates = blocks.filter((u) => u.x > 0 && u.x + u.width < w);
      const chosen = candidates.sort(
        (a, b) => Math.abs(a.x + a.width / 2 - w * f) - Math.abs(b.x + b.width / 2 - w * f),
      )[0];
      if (chosen) {
        chosen.burn = true;
        chosen.roof = H(w < h ? 0.602 : f > 0.5 ? 0.565 : 0.583);
      }
    }
    paint = brush(townFront.getContext("2d"));
    ({ box, poly } = paint);
    for (const block of blocks) facade(block.x, block.width, block.roof, 2, block.i, block.burn);
    ridge(0.656, h * 0.012, "#2c233b", 3);
    for (let x = -8; x < w; x += 5 + Math.floor(r() * 6)) {
      const y = H(0.666 + 0.009 * Math.sin(x * 0.041));
      const size = Math.floor(4 + r() * 14);
      box(x, y - size, 9, 38, "#282239");
      box(x + 1, y - size, 6, 1, "#584053");
      if (r() < 0.3) snag(paint, x, y, 12 + r() * 18, "#252035", r() - 0.5);
    }
    ridge(0.691, h * 0.015, "#201e31", 2);
    for (let i = 0; i < w * 0.28; i++) {
      const x = Math.floor(r() * w),
        y = H(0.68 + r() * 0.043);
      box(x, y, Math.round(1 + r() * 6), 1, "#392c41");
    }
    ridge(0.731, h * 0.006, "#392d3e", 1);
    for (let i = 0; i < w * 0.39; i++) {
      const x = Math.floor(r() * w),
        y = H(0.743 + r() * 0.04);
      box(x, y, Math.round(1 + r() * 7), 1, r() > 0.6 ? "#715054" : "#231f30");
    }
    for (let i = 0; i < w * 0.53; i++) {
      const x = Math.floor(r() * w),
        y = H(0.799 + r() * 0.044);
      box(x, y, Math.round(1 + r() * 6), 1, r() > 0.65 ? "#4c3746" : "#2e2437");
    }
    for (let x = 0; x < w; x += 5) {
      box(x, ground + 4, 3, 1, "#543943");
      box(x + 1, ground + 5, 3, 1, "#2d2032");
    }
    box(0, ground - 3, w, 4, "#493443");
    box(0, ground + 1, w, 1, "#231d30");
    for (let j = 0; j < w; j += Math.round(2 + r() * 11))
      box(j, ground - 3, 2 + Math.floor(r() * 5), 1, "#845555");
  }

  function trench({ box, poly }) {
    const r = noise(24);
    // Each bay has a stepped lip, timber lining and a staggered sandbag parapet.
    const lip = (x) => Math.round(h * 0.845 + Math.sin(x * 0.018) * 4 + (Math.floor(x / 84) % 2) * 5);
    for (let x = 0; x < w; x += 2) box(x, lip(x), 2, h - lip(x), "#1a1927");
    for (let x = 0; x < w; x += 19) {
      const y = lip(x);
      box(x, y + 7, 18, h - y - 7, "#342b36");
      for (let j = y + 10; j < h; j += 5) {
        box(x, j, 18, 1, "#1e1e2b");
        box(x + 3, j - 1, 10, 1, "#463940");
      }
      if (Math.floor(x / 19) % 3 === 0) {
        box(x, y + 4, 4, h - y, "#302f37");
        box(x + 1, y + 4, 1, h - y, "#65605a");
      }
    }
    for (let row = 0; row < 2; row++)
      for (let x = -20 + row * 9; x < w; x += 18) {
        const y = lip(x) - row * 4,
          tone = r() > 0.5 ? "#695755" : "#54494a";
        box(x + 1, y, 15, 5, "#393b39");
        box(x + 2, y - 1, 13, 5, tone);
        box(x + 4, y - 1, 9, 1, "#9f7756");
        box(x + 14, y + 1, 1, 2, "#514f48");
      }
    for (let x = 0; x < w; x += 2) {
      const y = h - 4 + Math.sin(x * 0.026) * 3 - r() * 3;
      box(x, y, 2, h - y, "#101320");
      if (r() < 0.12)
        poly(
          [
            [x, y + 1],
            [x - 2, y - 5 - r() * 3],
            [x + 2, y],
          ],
          "#31333a",
        );
    }
  }
  const silhouette = [
    "          ###                        ",
    "          +++                        ",
    "         #####                       ",
    "####    ######+++++++##              ",
    "#++#########*****########++++++###   ",
    "############++++++###############+   ",
    "###   #######     ###                ",
    "      ##  ##+#                       ",
    "      ##   #+#                       ",
    "           ####                      ",
  ];
  function carried(x, y, slope, accent) {
    const tones = { "#": "#101320", "+": "#787366", "*": accent };
    silhouette.forEach((s, j) => {
      for (let i = 0; i < s.length; i++) {
        if (s[i] === " ") continue;
        box(x + i - 8, y + j - 5 + Math.round((i - 8) * slope), 1, 1, tones[s[i]]);
      }
    });
  }
  function bottle(x, y, tilt) {
    const sprite = [
      "  ###  ",
      "  ###  ",
      "  #l#  ",
      " #llm# ",
      "#llllm#",
      "#lmmmD#",
      "#lmmmD#",
      "#llllm#",
      "#lmmmD#",
      "#wwwww#",
      "#wwwww#",
      "#lmmmD#",
      "#lmmmD#",
      "#llllm#",
      "#mDDDm#",
      " ##### ",
    ];
    const colors = { "#": "#15172b", l: "#a5e0dc", m: "#4ca3ba", D: "#29637e", w: "#f4d8ac" };
    const a = tilt * 2.0,
      sn = Math.sin(a),
      cs = Math.cos(a);
    for (let j = -4; j <= 17; j++)
      for (let u = -4; u <= 17; u++) {
        const ch = sprite[Math.round(u * sn + j * cs)]?.[Math.round(u * cs - j * sn) + 3];
        if (colors[ch]) box(x + u, y + j, 1, 1, colors[ch]);
      }
  }
  function gesture(t, start, stop) {
    const a = Math.max(0, Math.min(1, (t - start) / (stop - start)));
    return a * a * (3 - 2 * a);
  }

  // ---- Who passes by ----
  // Models live in modele/. Each one knows its own way across the scene, its lights, hits and sounds.
  const { units: planesAndRockets, paintBody } = createAircraft();
  const units = { ...createVehicles(), ...planesAndRockets, ...createPatrol() };
  const env = { w: 0, h: 0, ground: 0, night: 0, dark: 0, seed: 0 };
  const environment = () => Object.assign(env, { w, h, ground, night });
  const between = (min, max) => min + Math.random() * (max - min);
  let remaining = [],
    current,
    passStart = 0;
  function nextUnit() {
    // The captain has just called in an air strike.
    if (current === units.price) {
      current = units.a10;
      return;
    }
    if (!remaining.length) remaining = Object.values(units).filter((unit) => unit !== units.a10);
    // On refill the previous unit remains available after this first draw.
    const choices = remaining.filter((unit) => unit !== current);
    current = choices[Math.floor(Math.random() * choices.length)];
    remaining.splice(remaining.indexOf(current), 1);
  }
  // The patrol runs into view while the opening is still bringing up the light.
  // index.html?pojazd=price starts with the chosen unit instead.
  current = units[new URLSearchParams(location.search).get("pojazd")] ?? units.goonsi;
  passStart = preference.matches ? -4.4 : -1.4;
  const blastOffsets = [0, 0.66, 1.48, 2.4, 2.86, 3.54],
    fallTime = (d) => 0.32 - d * 0.045;
  let salvoStart = 1.3;
  const plans = [
    [0.16, 0.83, 0.66, 0.28, 0.74, 0.34],
    [0.81, 0.24, 0.71, 0.13, 0.67, 0.36],
    [0.21, 0.69, 0.27, 0.87, 0.3, 0.78],
  ];
  let cycle = 0;
  function blasts(depth, plane) {
    const t = elapsed - salvoStart;
    const sizes = [9, 14, 20];
    for (let i = depth; i < 6; i += 3) {
      const offset = blastOffsets[i],
        age = t - offset;
      if (age < 0 || age > 3.7) continue;
      const x = Math.round(w * plans[cycle][i]),
        fall = fallTime(depth);
      const base =
        depth === 2 ? Math.round(h * (i === 2 ? 0.715 : 0.752)) : roofLine[depth][x] + (depth === 0 ? 4 : 6);
      const size = sizes[depth] * (i < 3 ? 1 : 0.8);
      if (age < fall) {
        const f = age / fall,
          y = -6 + (base + 6) * f;
        const slant = i % 2 ? 1 : -1;
        const px = x + slant * 30 * (1 - f);
        for (let j = 0; j < size * 1.6; j++) {
          box(
            px + (slant * j * 30) / base,
            y - j,
            depth === 2 ? 2 : 1,
            1,
            j < 4 ? "#fff5b8" : j < 10 ? "#fdba70" : "#f5794c88",
          );
        }
        continue;
      }
      const a = age - fall,
        seed = 937 + i * 34 + cycle * 19;
      explosion(x, base, size, a, seed, depth);
      blastLight(x, base - size * 0.6, size, a, plane);
    }
  }
  // One explosion of the salvo, a called-in shell or a burst of flak.
  function explosion(x, base, size, a, seed, depth, air = false) {
    const r = noise(seed);
    ctx.save();
    const f = Math.min(1, a / 3.2);
    ctx.globalAlpha = Math.min(0.91, Math.max(0, 1 - f * f));
    for (let j = 0; j < 12; j++) {
      const side = (r() - 0.5) * size * (1 + f * 1.2),
        rise = (0.35 + r()) * size;
      const rad = size * (0.1 + 0.36 * r() + f * 0.47) * Math.min(1, a * 6);
      if (rad < 1) continue;
      const px = x + side + f * size * 1.2,
        py = base - rise * (0.4 + f * 2.7) - a * 2;
      fireball(px, py, rad, j % 2 ? "#433347" : "#574051");
      fireball(px + rad * 0.18, py + rad * 0.28, rad * 0.72, a < 0.55 ? "#995043" : "#30293c");
    }
    if (a < 0.88) {
      const k = a / 0.88;
      const bloom = Math.sin(Math.sqrt(k) * Math.PI);
      ctx.globalAlpha = 1;
      // A painted halo, only for browsers without real light.
      for (let j = lighting?.ready ? 0 : 4; j >= 1; j--) {
        const radius = Math.round(size * (1 + j * 0.48) * Math.max(0, 1 - a * 2.5));
        if (radius > 1) fireball(x, base - size * 0.48, radius, "#ff93421e");
      }
      for (let j = 0; j < 10; j++) {
        const ang = j * 2.4,
          rad = size * bloom * (0.24 + r() * 0.31);
        const px = x + size * bloom * Math.cos(ang) * (0.69 + r() * 0.34),
          py = base - size * bloom * (0.92 + Math.sin(ang) * (0.65 + r() * 0.26)) - k * size * 0.4;
        fireball(px, py, rad, k > 0.6 ? "#884133" : "#dd5133");
        fireball(px, py + rad * 0.19, rad * 0.7, k > 0.46 ? "#e46536" : "#ffb143");
      }
      fireball(
        x,
        base - size * bloom * 0.65,
        size * bloom * (1 - k) * 0.73,
        k < 0.28 ? "#fff5be" : "#ffcf60",
      );
    }
    // Dust clings to the surface long after the glow has faded.
    if (a < 1.55 && !air) {
      const z = a / 1.55;
      ctx.globalAlpha = Math.min(1, 1.35 * (1 - z));
      for (let n = -6; n <= 6; n++) {
        const px = x + n * size * (0.14 + 0.29 * Math.sqrt(z));
        const rad = (0.18 + 0.3 * r()) * size * Math.min(1, a * 8);
        const py = base - 1 - r() * size * z * 0.72;
        const tone = a < 0.24 ? "#a95338" : n % 2 ? "#543744" : "#403141";
        fireball(px, py, rad, tone);
        fireball(px, py + rad * 0.2, rad * 0.66, a < 0.37 ? "#dd783e" : "#332737");
      }
      ctx.globalAlpha = Math.max(0, 1 - z * 2.5);
      for (let n = -3; n <= 3; n++) {
        const dx = n * (0.28 + r() * 0.24) * size,
          dy = (0.6 + r() * 1.7) * size * (1 - Math.abs(n) * 0.14);
        const amp = Math.min(1, a * 5);
        poly(
          [
            [x + n * 2 - 2, base],
            [x + dx * amp, base - dy * amp],
            [x + n * 2 + 2, base],
          ],
          n % 2 ? "#faac49" : "#ffda88",
        );
      }
      ctx.globalAlpha = Math.max(0, 1 - z);
    }
    if (a < 1.3) {
      for (let j = 0; j < 16; j++) {
        const velocity = size * (1.9 + r() * 2.9),
          ang = -3 + r() * 2.84;
        const px = x + Math.cos(ang) * velocity * a,
          py = base + Math.sin(ang) * velocity * a + size * 2.9 * a * a;
        if (py < base) box(px, py, 1, 1 + depth, a < 0.44 ? "#ffe488" : "#e46f40");
      }
    }
    ctx.restore();
  }
  function skyline(canvas) {
    const pixels = canvas.getContext("2d").getImageData(0, 0, w, h).data;
    const heights = new Int32Array(w);
    for (let x = 0; x < w; x++) {
      let y = 0;
      while (y < h - 1 && pixels[(y * w + x) * 4 + 3] < 128) y++;
      heights[x] = y;
    }
    return heights;
  }

  function fireball(x, y, r, color) {
    const shoulder = Math.round(r * 0.58);
    poly(
      [
        [x - shoulder, y - r],
        [x + shoulder, y - r],
        [x + r, y - shoulder],
        [x + r, y + shoulder],
        [x + shoulder, y + r],
        [x - shoulder, y + r],
        [x - r, y + shoulder],
        [x - r, y - shoulder],
      ],
      color,
    );
  }

  const tracerPlanes = {
    far: { size: 0.55, duration: 1.48, altitude: [0.43, 0.58], tail: "#af9584", core: "#ddc7ad" },
    middle: { size: 1, duration: 1.0, altitude: [0.23, 0.5], tail: "#d39c77", core: "#ffe1ae" },
    near: { size: 1.55, duration: 0.67, altitude: [0.14, 0.7], tail: "#e89e64", core: "#fff2c7" },
  };
  function newSkyPass(start) {
    const depths = Object.keys(tracerPlanes);
    const order = depths.slice();
    const count = Math.floor(between(3, 9));
    while (order.length < count) order.push(depths[Math.floor(Math.random() * depths.length)]);
    for (let i = order.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [order[i], order[j]] = [order[j], order[i]];
    }

    const leadDirection = Math.random() < 0.5 ? -1 : 1;
    const turnAt = Math.random() < 0.4 ? Math.floor(between(1, count)) : count;
    let delay = 0;
    const shots = order.map((depth, i) => {
      const plane = tracerPlanes[depth];
      if (i > 0) delay += Math.random() < 0.22 ? between(0.35, 0.72) : between(0.08, 0.24);
      return {
        depth,
        plane,
        delay,
        direction: i < turnAt ? leadDirection : -leadDirection,
        duration: plane.duration * between(0.88, 1.12),
        height: between(...plane.altitude),
        slope: between(-0.06, 0.06),
      };
    });
    const end = start + Math.max(...shots.map((shot) => shot.delay + shot.duration));
    return { start, end, shots };
  }
  let skyPass = newSkyPass(between(3, 7));
  function skyTracers(depth) {
    const age = elapsed - skyPass.start;
    if (age < 0 || elapsed > skyPass.end) return;
    for (const shot of skyPass.shots) {
      if (shot.depth !== depth) continue;
      const { size, tail, core } = shot.plane;
      const phase = (age - shot.delay) / shot.duration;
      if (phase < 0 || phase > 1) continue;
      const margin = Math.ceil(25 * size),
        span = w + 2 * margin;
      const travel = phase * span - margin;
      const x = shot.direction === 1 ? travel : w - travel;
      const y = h * (shot.height + phase * shot.slope);
      ctx.save();
      ctx.translate(snap(x), snap(y));
      ctx.scale(shot.direction, 1);
      const lift = (-shot.slope * h * 21) / span;
      poly(
        [
          [-21, lift],
          [-11, lift * 0.5 - 1],
          [0, -1],
          [1, 1],
          [-10, lift * 0.5 + 2],
        ],
        tail,
      );
      box(-5, -1, 8, 2, core);
      ctx.restore();
    }
  }

  // Pixel clusters on the same integer grid as the ruins.
  function distantFire() {
    for (const { x, y, span, phase, dx } of burnSites) {
      const t = elapsed + phase;
      for (let j = 12; j >= 0; j--) {
        const f = (t * 0.108 + j / 13) % 1;
        const a = Math.sin(f * Math.PI);
        const sx = Math.round(x + f * f * 27 + Math.sin(j * 4 + f * 7) * 4),
          sy = y - 6 - Math.round(54 * f);
        const R = Math.round(3 + f * 7);
        ctx.globalAlpha = Math.round(8 * a) * 0.09;
        fireball(sx, sy, R, "#392b43");
        fireball(sx + R * 0.69, sy + 2, R * 0.72, "#47334a");
        fireball(sx - 3, sy + R * 0.47, R * 0.6, "#5d394a");
      }
      ctx.globalAlpha = 1;
      const frame = Math.floor(8 * t);
      for (let j = -1; j < 2; j++) {
        const xx = x + j * dx - 1;
        const hot = Math.sin(frame * 0.5 + j * 3) > 0.12;
        box(xx, y + 4, 2, 2, hot ? "#ff9b52" : "#bf5444");
        box(xx, y + 6, 2, 1, hot ? "#ffd27b" : "#ec8351");
      }
      for (let j = -2; j < 3; j++) {
        const base = x + Math.round(j * span * 0.39);
        const H = Math.round(
          11 - Math.abs(j) * 2 + Math.sin(frame * 0.54 + j * 3) * 3 + Math.sin(frame * 0.7 + j) * 1.6,
        );
        for (let k = 0; k < H; k++) {
          const f = k / H;
          const sx = base + Math.round(f * 2 + Math.sin(f * 6 + frame * 0.58 + j) * f * 2);
          const R = Math.floor(3.2 * (1 - f));
          box(sx - R, y - k, R * 2 + 1, 1, "#ca4d39");
          if (R > 0) box(sx - R + 1, y - k, R * 2 - 1, 1, "#fa8341");
          if (R > 1) box(sx, y - k, 1, 1, "#ffcb71");
        }
      }
      for (let j = -span; j <= span; j++) {
        const v = 1 + Math.round((1 + Math.cos(j * 2.7)) * 0.84);
        box(x + j, y - v + 1, 1, v, "#452638");
        if (j % 3) box(x + j, y - v + 1, 1, 1, "#9b503f");
      }
      for (let i = 0; i < 3; i++) {
        let f = (t * 0.59 + i / 3) % 1;
        box(x - 6 + i * 5 + 4 * f, y - 8 - 12 * f, 1, 1, f > 0.5 ? "#ad594c" : "#fbaa57");
      }
    }
  }

  function sentry(i) {
    const b = box,
      p = poly,
      k = "#131522",
      [shadow, mid, base, hi, rim] = camp[i];
    b(-14, -32, 7, 13, k);
    b(-13, -31, 5, 11, mid);
    b(-12, -31, 4, 1, hi);
    b(-13, -34, 3, 7, shadow);
    b(-13, -39, 1, 6, k);
    p(
      [
        [-12, -20],
        [-11, -32],
        [-6, -36],
        [4, -36],
        [8, -31],
        [9, -19],
      ],
      k,
    );
    b(-9, -32, 16, 12, mid);
    b(-7, -34, 12, 5, base);
    b(-4, -36, 10, 3, shadow);
    b(-7, -34, 8, 1, hi);
    b(-9, -22, 15, 2, k);
    for (let n = 0; n < 3; n++) {
      b(n * 3, -30, 3, 10, shadow);
      b(n * 3, -28, 2, 7, base);
      b(n * 3, -28, 2, 1, hi);
      b(n * 3, -24, 2, 1, mid);
    }
    b(-11, -25, 6, 6, k);
    b(-10, -24, 4, 4, base);
    b(-10, -24, 4, 1, hi);
    b(4, -16, 6, 4, shadow);
    b(5, -16, 4, 1, hi);
    ctx.save();
    ctx.translate(i === 2 ? 2 : 0, i === 2 ? 1 : 0);
    b(-6, -46, 14, 11, k);
    b(-3, -43, 11, 7, "#ad6848");
    b(3, -42, 5, 5, "#e19867");
    b(5, -42, 3, 1, k);
    b(6, -41, 1, 1, k);
    b(7, -40, 3, 2, "#ffb777");
    b(1, -38, 5, 3, "#493338");
    b(4, -36, 4, 2, "#5b403a");
    b(6, -37, 2, 1, "#a35c47");
    if (i === 1) {
      b(-7, -48, 15, 6, k);
      b(-4, -51, 10, 3, k);
      b(-6, -48, 13, 4, base);
      b(-4, -50, 9, 3, hi);
      b(-7, -46, 16, 3, mid);
      b(4, -46, 4, 1, rim);
      for (let j = -5; j < 8; j += 3) b(j, -45, 1, 2, hi);
      b(2, -40, 8, 5, shadow);
      b(6, -39, 4, 1, hi);
      b(-3, -36, 10, 2, base);
    } else {
      p(
        [
          [-9, -42],
          [-8, -49],
          [-4, -52],
          [4, -52],
          [9, -48],
          [10, -43],
        ],
        k,
      );
      p(
        [
          [-8, -43],
          [-7, -48],
          [-4, -51],
          [3, -51],
          [8, -48],
          [9, -44],
        ],
        base,
      );
      b(-4, -51, 7, 1, hi);
      b(4, -49, 3, 1, rim);
      b(-7, -46, 16, 2, shadow);
      b(-9, -44, 19, 1, hi);
      b(-5, -49, 3, 2, mid);
      b(2, -47, 3, 1, mid);
      if (!i) {
        b(4, -49, 7, 4, k);
        b(6, -48, 4, 2, "#8fb1b4");
        b(9, -48, 1, 1, "#ffdda0");
      } else {
        b(3, -43, 7, 4, k);
        b(5, -42, 4, 2, "#af7151");
        b(7, -42, 2, 1, "#ffd57b");
        b(0, -38, 9, 4, mid);
        b(2, -38, 6, 1, hi);
      }
    }
    b(-5, -45, 6, 8, k);
    b(-4, -44, 4, 6, mid);
    b(-3, -43, 3, 3, hi);
    b(-2, -38, 5, 1, k);
    b(3, -37, 2, 1, k);
    ctx.restore();
  }
  const camp = [
    ["#292b2c", "#4f594d", "#788462", "#a7aa77", "#ebbd7c"],
    ["#292430", "#5c4840", "#7e634f", "#ad895e", "#f2bb76"],
    ["#20242c", "#374049", "#54615c", "#83927c", "#e7b373"],
  ];

  function trenchCrew() {
    const ink = "#161925",
      boot = "#272633",
      leather = "#805440",
      brass = "#e3ad6b";
    const faces = [
      ["#b07353", "#d39164", "#ffc48a", "#543331"],
      ["#93543e", "#bd7556", "#ef9960", "#432835"],
      ["#b47454", "#d79665", "#ffc692", "#6a4432"],
    ];
    const cloth = camp;
    function person(i) {
      const [shadow, mid, base, hi, rim] = cloth[i];
      const [skinD, skin, skinL, hair] = faces[i];
      const b = box,
        p = poly;
      const frame = Math.floor(elapsed * 8);
      // Seated pose, alternating boots and a worn field pack.
      b(-22, -1, 50, 2, "#141521");
      b(-16, -13, 22, 4, ink);
      b(-15, -12, 20, 2, "#70513f");
      b(-15, -12, 13, 1, "#9b7550");
      b(-14, -9, 4, 9, boot);
      b(-14, -9, 1, 7, leather);
      p(
        [
          [-9, -21],
          [4, -22],
          [18, -17],
          [19, -5],
          [13, -4],
          [11, -12],
          [2, -10],
          [-8, -12],
        ],
        ink,
      );
      p(
        [
          [-5, -20],
          [5, -20],
          [17, -16],
          [18, -9],
          [13, -9],
          [12, -14],
          [4, -13],
        ],
        mid,
      );
      b(13, -16, 4, 2, base);
      b(15, -13, 2, 3, base);
      p(
        [
          [-13, -22],
          [-7, -23],
          [7, -18],
          [11, -14],
          [7, -6],
          [0, -7],
          [2, -12],
          [-9, -12],
          [-13, -15],
        ],
        ink,
      );
      p(
        [
          [-12, -20],
          [-4, -20],
          [7, -17],
          [10, -14],
          [6, -7],
          [1, -8],
          [4, -13],
          [-8, -13],
          [-12, -16],
        ],
        mid,
      );
      b(-9, -17, 13, 2, base);
      b(0, -16, 7, 2, base);
      b(5, -16, 3, 1, hi);
      b(4, -12, 3, 2, base);
      b(-10, -15, 6, 1, shadow);
      for (const [x, y] of [
        [12, -1],
        [0, 0],
      ]) {
        b(x, y - 8, 7, 8, ink);
        b(x + 1, y - 7, 5, 4, "#503a33");
        b(x, y - 8, 7, 1, "#a27b4f");
        b(x + 3, y - 6, 3, 1, "#956746");
        b(x, y - 4, 10, 5, ink);
        b(x + 1, y - 3, 8, 2, "#584036");
        b(x + 6, y - 3, 3, 1, "#b4845a");
        b(x + 1, y, 8, 1, "#323139");
      }
      const lift = Math.round(Math.sin(frame * 0.44 + i) * 0.57);
      ctx.translate(0, lift);
      sentry(i);
      b(5, -16, 5, 4, shadow);
      b(5, -16, 4, 1, hi);
      const arm = (x, y) => {
        p(
          [
            [-9, -32],
            [-3, -33],
            [1, -26],
            [x, y - 2],
            [x + 2, y + 2],
            [-2, -21],
            [-10, -24],
          ],
          shadow,
        );
        p(
          [
            [-9, -31],
            [-5, -32],
            [-1, -25],
            [x, y - 1],
            [x + 1, y + 1],
            [-3, -23],
            [-9, -25],
          ],
          base,
        );
        b(-8, -32, 4, 2, hi);
        b(-10, -30, 2, 4, mid);
        b(-8, -28, 4, 2, mid);
        b(-8, -28, 4, 1, hi);
        b(-5, -25, 3, 1, hi);
        b(x - 2, y - 1, 2, 4, mid);
        b(x, y - 2, 4, 4, skinD);
        b(x, y - 2, 4, 2, skinL);
        b(x + 3, y - 1, 2, 2, skin);
      };
      if (i === 0) {
        const phase = (elapsed + 1.55) % 6.8;
        const lift = gesture(phase, 0.55, 1.66) - gesture(phase, 3, 4);
        const tilt = gesture(phase, 1.1, 2.1) - gesture(phase, 2.8, 3.54);
        const x = Math.round(13 - 5 * lift),
          y = Math.round(-28 - 9 * lift);
        bottle(x, y, tilt);
        const hx = x + Math.round(9 * Math.sin(tilt * 2)),
          hy = y + Math.round(9 * Math.cos(tilt * 2));
        p(
          [
            [0, -25],
            [hx - 1, hy - 2],
            [hx, hy + 2],
            [-1, -21],
          ],
          shadow,
        );
        p(
          [
            [0, -25],
            [hx - 1, hy - 1],
            [hx, hy + 1],
            [-1, -22],
          ],
          base,
        );
        arm(hx - 3, hy);
        b(hx - 1, hy - 2, 4, 1, "#ffbf81");
      } else if (i === 1) {
        const movement = Math.round(Math.sin(elapsed * 1.6) * 0.6);
        b(12, -23, 5, 4, mid);
        b(15, -24, 5, 3, skin);
        carried(2, -22 + movement, -0.15, "#976648");
        b(16, -25 + movement, 4, 3, skinD);
        b(16, -26 + movement, 4, 2, skinL);
        arm(2, -21 + movement);
        b(2, -22 + movement, 4, 2, mid);
      } else {
        const phase = (elapsed + 2.35) % 8.2;
        const up = gesture(phase, 1, 2) - gesture(phase, 4.6, 5.4);
        const y = Math.round(-23 - 13 * up),
          x = Math.round(16 - 4 * up);
        b(x + 3, y - 15, 1, 12, ink);
        b(x + 3, y - 15, 1, 2, hi);
        b(x - 3, y - 6, 8, 13, ink);
        b(x - 2, y - 5, 6, 11, "#343746");
        b(x - 2, y - 4, 5, 3, "#87c6b7");
        b(x, y - 4, 2, 1, "#d7f0bc");
        b(x - 2, y, 5, 1, ink);
        b(x - 2, y + 2, 5, 1, ink);
        b(x, y - 7, 2, 1, up > 0.95 && frame % 5 < 3 ? "#f9b951" : "#703b2d");
        arm(x - 4, y + 2);
        b(x - 3, y + 1, 4, 2, mid);
      }
    }
    for (let i = 0; i < 3; i++) {
      ctx.save();
      ctx.translate(Math.round(w * [0.207, 0.504, 0.773][i]), h - 4);
      if (i === 1) ctx.scale(-1, 1);
      person(i);
      ctx.restore();
    }
  }

  function atmosphere() {
    ctx.save();
    const r = noise(329);
    for (let i = 0; i < 120; i++) {
      const y = r() * 0.42,
        x = r() * w,
        speed = 1 + r() * 3,
        phase = (r() + elapsed * 0.013 * speed) % 1;
      ctx.globalAlpha = Math.sin(phase * Math.PI) * (0.5 + 0.45 * Math.sin(i + elapsed * 2));
      if (y > 0.32) {
        const ex = (x + phase * 50) % w,
          ey = h * (0.78 - phase * 0.63);
        box(ex, ey, 1, 1, "#ffc471");
        glowCtx.globalAlpha = Math.max(0, ctx.globalAlpha);
        glowRaster.box(ex, ey, 1, 1, "#ff9a45");
        glowCtx.globalAlpha = 1;
      } else box(x, h * y, 1, 1, "#ffecbb");
    }
    ctx.restore();
    // Several banks of drifting mist cross the ridges.
    for (let i = 0; i < 18; i++) {
      const x = ((i * 67 + elapsed * (2 + (i % 3))) % (w + 100)) - 100;
      box(x, h * (0.465 + (i % 6) * 0.035), 40 + i * 3, 1 + (i % 3), "#f1ba8c15");
    }
  }
  function edge() {
    ctx.save();
    const col = "#101424";
    const y = h * 0.79;
    const post = w * 0.044,
      top = h * 0.316;
    poly(
      [
        [post - 3, y],
        [post + 2, y],
        [post + 9, top],
        [post + 6, top],
      ],
      col,
    );
    for (let j = 0; j < 2; j++) {
      box(post - 4, top + 4 + j * 9, 22, 2, col);
      for (let k = 0; k < 4; k++) box(post - 2 + k * 5, top + 1 + j * 9, 2, 4, col);
    }
    for (let j = 0; j < 3; j++) {
      for (let i = -1; i < post + 7; i++)
        box(i, top + 3 + j * 5 - (post + 7 - i) * (0.54 - j * 0.31), 1, 1, col);
      for (let i = 0; i < w * 0.165; i++) {
        const a = i / (w * 0.165);
        const cable = (u) => Math.round(top + 4 + j * 4 + h * (u * 0.225 + (0.26 + j * 0.05) * u * (1 - u)));
        const y0 = cable(a),
          y1 = cable((i + 1) / (w * 0.165));
        box(post + 7 + i, Math.min(y0, y1), 1, Math.max(1, Math.abs(y1 - y0)), col);
      }
    }
    const x2 = post + 7 + w * 0.165;
    poly(
      [
        [x2 - 1, top + h * 0.225],
        [x2 + 1, top + h * 0.225],
        [x2 + 5, y - 17],
        [x2 + 2, y - 17],
      ],
      col,
    );
    box(x2 - 6, top + h * 0.225 + 4, 14, 2, col);
    ctx.restore();
  }
  function wire() {
    ctx.save();
    const col = "#101320";
    for (let j = 0; j < 2; j++) {
      ctx.save();
      if (j) {
        ctx.translate(w, 0);
        ctx.scale(-1, 1);
      }
      for (let x = 0; x < w * 0.18; x++) {
        const slope = 0.769 * h + Math.sin(x * 0.056) * 3;
        if (x % 27 === 4)
          poly(
            [
              [x - 1, slope + 18],
              [x + 1, slope + 19],
              [x - 3, slope - 5],
              [x - 5, slope - 4],
            ],
            col,
          );
        let y = slope + 6 * Math.sin(x * 0.41);
        const y2 = slope + 6 * Math.sin((x + 1) * 0.41);
        box(x, Math.min(y, y2), 1, Math.max(1, Math.abs(Math.round(y) - Math.round(y2))), col);
        box(x, slope + 3, 1, 1, col);
        if (x % 9 === 0) {
          box(x - 1, y - 1, 3, 1, col);
          box(x + 1, y + 1, 1, 2, col);
        }
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function trenchLight({ box: b, poly: p }) {
    const r = noise(335);
    for (let i = 0; i < w; i += 19) {
      const y = Math.round(h * 0.845 + Math.sin(i * 0.018) * 4 + (Math.floor(i / 84) % 2) * 5);
      for (let j = y + 10; j < h - 5; j += 5) {
        b(i + 4 + r() * 5, j + 2, 3 + r() * 4, 1, "#59403c");
        if (r() > 0.3) b(i + 15, j + 1, 1, 1, "#8f634e");
      }
    }
    if (w < 260) return;
    for (let i = 0; i < 2; i++) {
      const left = Math.round(w * (i ? 0.65 : 0.33));
      b(left - 8, h - 13, 17, 11, "#191725");
      b(left - 7, h - 12, 15, 9, "#744837");
      b(left - 6, h - 11, 13, 7, "#4a3030");
      b(left - 7, h - 12, 15, 1, "#bd8550");
      for (let j = 0; j < 7; j++) b(left - 6 + j * 2, h - 5 - j, 3, 1, "#916043");
      b(left - 6, h - 11, 1, 9, "#a76a45");
      b(left + 6, h - 11, 1, 9, "#a76a45");
      b(left - 4, h - 24, 8, 12, "#201c25");
      b(left - 3, h - 22, 6, 7, "#f28a36");
      b(left - 1, h - 21, 2, 5, "#ffed9d");
      b(left - 5, h - 24, 10, 2, "#94644b");
      b(left - 2, h - 27, 4, 3, "#33212a");
    }
  }
  function lanterns() {
    if (w < 260) return;
    for (const fraction of [0.33, 0.65]) {
      const x = Math.round(w * fraction),
        y = h - 19;
      const rad = 23 + 2 * Math.sin(elapsed * 4) + Math.sin(elapsed * 11);
      const glow = ctx.createRadialGradient(x, y, 0, x, y, rad);
      glow.addColorStop(0, "#ffbe5587");
      glow.addColorStop(0.4, "#ff8b382b");
      glow.addColorStop(1, "#fa622500");
      box(x - rad, y - rad, 2 * rad, 2 * rad, glow);
    }
  }

  // Sound design, synthesized locally with four footsteps and one explosion from TinyWorlds (CC0).
  // https://opengameart.org/content/different-steps-on-wood-stone-leaves-gravel-and-mud
  // https://opengameart.org/content/explosion-0
  function soundScene() {
    const bank = [
      "wind",
      "flame",
      "boot0",
      "boot1",
      "boot2",
      "boot3",
      "boom",
      "crack",
      "rush",
      "engine0",
      "engine1",
      "engine2",
      "engine3",
      "engine4",
      "rotor",
      "prop",
      "plane",
      "jet",
      "flyby",
      "switch",
    ];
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
      a10: "jet",
      samolot: "plane",
      transportowy: "prop",
      rakieta: "flyby",
    };
    const voices = new Set(),
      clips = {};
    const clamp = (n) => Math.max(-1, Math.min(1, n));
    const rnd = (a, b) => a + (b - a) * Math.random();
    let ac,
      master,
      bus,
      loading,
      ready = false,
      wanted = false,
      live = false;
    let motor = null,
      pass,
      prev = -1,
      steps = [];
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
    }
    async function load() {
      const entries = bank.slice();
      async function decode() {
        while (entries.length) {
          const name = entries.shift();
          const response = await fetch("audio/" + name + ".ogg");
          if (!response.ok) throw new Error(name);
          clips[name] = await ac.decodeAudioData(await response.arrayBuffer());
        }
      }
      await Promise.all([decode(), decode(), decode()]);
      ready = true;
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
    function play(name, vol, pan = 0, rate = 1, cut = 10500, loop = false, delay = 0) {
      if (!live || !clips[name]) return null;
      const node = ac.createBufferSource(),
        amp = ac.createGain(),
        lr = ac.createStereoPanner(),
        low = ac.createBiquadFilter();
      node.buffer = clips[name];
      node.playbackRate.value = rate;
      node.loop = loop;
      low.type = "lowpass";
      low.frequency.value = cut;
      low.Q.value = -0.4;
      lr.pan.value = clamp(pan);
      amp.gain.value = loop ? 0 : vol;
      node.connect(low);
      low.connect(lr);
      lr.connect(amp);
      amp.connect(bus);
      const v = { node, amp, lr, low, name };
      voices.add(v);
      node.onended = () => {
        voices.delete(v);
        node.disconnect();
        amp.disconnect();
        low.disconnect();
        lr.disconnect();
      };
      node.start(ac.currentTime + delay, loop ? Math.random() * node.buffer.duration : 0);
      if (loop) target(amp.gain, vol, 0.17);
      return v;
    }
    // A cannon fires faster than the ear can count: one crack repeated many times a second.
    function volley({ name, vol, rate, cut, span, beat }, near, pan) {
      const v = play(name, vol * near, pan, rate, cut, true);
      if (!v) return;
      const end = ac.currentTime + span;
      v.node.loopEnd = beat;
      v.amp.gain.cancelScheduledValues(0);
      v.amp.gain.setTargetAtTime(vol * near, ac.currentTime, 0.02);
      v.amp.gain.setTargetAtTime(0, end, 0.07);
      v.node.stop(end + 0.5);
      play("boom", vol * near * 0.5, pan, 0.8, 900, false, span);
    }
    function sync() {
      const next = wanted && ready && !document.hidden && visible && !preference.matches;
      if (next === live) return;
      live = next;
      prev = -1;
      pass = undefined;
      motor = null;
      for (const v of voices) stop(v, 0.012);
      if (!live) {
        if (master) target(master.gain, 0, 0.009);
        return;
      }
      target(master.gain, gain(), 0.03);
      play("wind", 0.094, -0.48, 0.96, 3200, true);
      play("wind", 0.082, 0.55, 1.045, 3600, true);
      play("flame", 0.042, -0.58, 0.85, 3800, true);
      play("flame", 0.034, 0.61, 1.03, 3200, true);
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
        if (live) play("switch", 0.28);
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
      if (live && ctrl && ctrl !== button) play("switch", 0.18, 0, rnd(0.85, 1.15));
    });
    function engine(pan, proximity, { speed = 0 }) {
      const name = hums[current.id];
      if (!name) return;
      const fly = current.flies;
      const level = (fly ? 0.39 : 0.35) * proximity;
      if (!motor) motor = play(name, 0, pan, 1, 6800, true);
      if (!motor) return;
      target(motor.amp.gain, level, 0.1);
      target(motor.lr.pan, pan, 0.063);
      // Ground vehicles idle low and rev up with speed.
      const revs = fly ? 1 : 0.8 + 0.2 * Math.min(1.35, speed / 75);
      target(
        motor.node.playbackRate,
        revs - (fly ? 0.12 : 0.066) * Math.tanh(pan * 3) + 0.011 * Math.sin(elapsed * 3),
        0.09,
      );
      target(motor.low.frequency, 700 + proximity * (fly ? 7200 : 4700), 0.11);
    }
    function frame(pose, age, view) {
      if (!live) return;
      const fresh = pass !== passStart;
      if (fresh) {
        pass = passStart;
        steps = [];
        stop(motor, 0.047);
        motor = null;
      }
      const side = (x) => clamp(((2 * x) / w - 1) * 0.92);
      const closeness = (x, reach, far) => Math.max(0, Math.min(1, (x + far) / reach, (w - x + far) / reach));
      const pan = side(pose.x);
      const near = pose.out ? 0 : closeness(pose.x, w * 0.21 + 100, 100) * (1 - 0.38 * pan * pan);
      engine(pan, near, pose);
      (current.feet?.(age, view) ?? []).forEach(({ x, beat, vol }, i) => {
        const step = Math.floor(beat),
          distance = closeness(x, 100, 24);
        if (step > steps[i] && distance > 0)
          play("boot" + ((step + i) % 4), vol * distance, side(x), rnd(0.84, 1.08), 5500);
        steps[i] = step;
      });
      const crossed = (at) => prev >= 0 && prev < at && elapsed >= at && elapsed - prev < 0.15;
      for (let j = 0; j < 6; j++) {
        const d = j % 3,
          at = salvoStart + blastOffsets[j];
        const pos = (plans[cycle][j] - 0.5) * 1.78;
        if (crossed(at)) play("rush", [0.032, 0.059, 0.11][d], pos, rnd(0.88, 1.12), [1700, 2900, 6800][d]);
        if (crossed(at + fallTime(d))) {
          play(
            "boom",
            [0.22, 0.39, 0.63][d],
            pos,
            rnd(0.89, 1.07),
            [510, 1500, 7900][d],
            false,
            [0.29, 0.135, 0.022][d],
          );
        }
      }
      if (!fresh)
        for (const cue of current.cues ?? []) {
          if (!crossed(passStart + cue.at)) continue;
          if (cue.span) volley(cue, near, pan);
          else play(cue.name, cue.vol * near, pan, cue.rate * rnd(0.94, 1.06), cue.cut);
        }
      for (const s of skyPass.shots) {
        if (crossed(skyPass.start + s.delay)) {
          const far = s.depth === "far",
            v = play("rush", far ? 0.05 : 0.102, -s.direction * 0.81, rnd(0.79, 1.2), far ? 1200 : 4700);
          if (v) v.lr.pan.linearRampToValueAtTime(s.direction * 0.81, ac.currentTime + 0.32);
        }
      }
      prev = elapsed;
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
    const hit = (name, vol, x = w / 2, rate = 1, cut = 9000, delay = 0) =>
      play(name, vol, ((2 * x) / w - 1) * 0.9, rate * rnd(0.93, 1.08), cut, false, delay);
    return { frame, sync, hit };
  }
  const sounds = soundScene();

  // ---- Camera, light and time of day ----
  const clamp01 = (n) => Math.max(0, Math.min(1, n));
  const smooth = (n) => clamp01(n) ** 2 * (3 - 2 * clamp01(n));
  const mix = (a, b, f) => a + (b - a) * f;
  // How far each layer follows the camera.
  const planes = { sky: 0.05, clouds: 0.16, hills: 0.26, back: 0.45, front: 0.8, near: 1.4 };
  const camera = { x: 0, y: 0, aimX: 0, aimY: 0, lift: 0, zoom: 1, shakeX: 0, shakeY: 0 };
  const pointer = { x: 0, y: 0, power: 0, inside: false };
  let lights = [],
    shocks = [],
    sparks = [],
    shells = [],
    flares = [],
    transport = null,
    squadron = null;
  let trauma = 0,
    flash = 0,
    night = 0,
    lastElapsed = 0,
    nextTransport = 0,
    nextFlak = 0,
    nextEmber = 0,
    nextSquadron = 45;
  // Seconds since the curtain went up. A cinematic opening starts before sunrise.
  let openedAt = null,
    cinematic = false,
    skipped = 0;
  const homeOpen = () => document.body.dataset.view === "start";
  const running = () => openedAt === null ? 0 : elapsed - openedAt + skipped;
  const OPENING = 4.2;

  function open(withTitle) {
    if (openedAt !== null) return;
    openedAt = elapsed;
    cinematic = withTitle && !preference.matches;
  }
  function skipOpening() {
    if (cinematic && running() < OPENING) skipped += OPENING - running();
  }
  // 38 s of golden hour, dusk, 42 s of night, dawn.
  function nightfall() {
    if (!lighting?.ready || preference.matches) return 0;
    const t = running();
    if (cinematic && t < OPENING) return 1 - smooth((t - 1.15) / 2.7);
    const phase = t % 114;
    if (phase < 38) return 0;
    if (phase < 56) return smooth((phase - 38) / 18);
    return phase < 98 ? 1 : 1 - smooth((phase - 98) / 16);
  }
  function tones() {
    const stops = [
      [1, 1, 1, 1, 1, 1],
      [0.98, 0.66, 0.68, 0.8, 0.62, 0.72],
      [0.17, 0.2, 0.42, 0.34, 0.38, 0.66],
    ];
    const at = night * 2,
      i = Math.min(1, Math.floor(at));
    const tone = stops[i].map((value, k) => mix(value, stops[i + 1][k], at - i));
    return { skyTone: tone.slice(0, 3), groundTone: tone.slice(3) };
  }

  const place = (plane) => [snap(-camera.x * planes[plane]), snap((camera.lift - camera.y) * planes[plane])];
  function onPlane(plane, paint) {
    ctx.save();
    ctx.translate(...place(plane));
    paint();
    ctx.restore();
  }
  // Layers are exactly as wide as the screen. A mirrored strip fills the gap left by a shift.
  function drawLayer(image, plane, drift = 0) {
    const [dx, dy] = place(plane);
    if (drift) {
      const x = Math.round((((dx + drift) % w) + w) % w);
      ctx.drawImage(image, x, dy);
      if (x) ctx.drawImage(image, x - w, dy);
      return;
    }
    ctx.drawImage(image, dx, dy);
    const gap = Math.abs(dx);
    if (gap) {
      ctx.save();
      ctx.translate(dx > 0 ? gap : 2 * w - gap, dy);
      ctx.scale(-1, 1);
      if (dx > 0) ctx.drawImage(image, 0, 0, gap, h, 0, 0, gap, h);
      else ctx.drawImage(image, w - gap, 0, gap, h, w - gap, 0, gap, h);
      ctx.restore();
    }
    if (dy < 0) ctx.drawImage(image, 0, h - 1, w, 1, 0, h + dy, w, -dy);
  }

  function light(x, y, radius, tint, power, plane, angle) {
    if (power < 0.02 || lights.length >= 32) return;
    const [dx, dy] = plane ? place(plane) : [0, 0];
    lights.push({ x: x + dx, y: y + dy, radius, tint, power, angle });
  }
  const FIRE = [1, 0.55, 0.24],
    LAMP = [1, 0.72, 0.38],
    WHITE = [1, 0.93, 0.76];
  function blastLight(x, y, size, a, plane) {
    if (a < 1.4) light(x, y, size * 9.5, FIRE, 2 * Math.exp(-a * 4.2) * Math.min(1, a * 40), plane);
  }
  function shock(x, y, power, plane) {
    const [dx, dy] = plane ? place(plane) : [0, 0];
    shocks.push({ x: x + dx, y: y + dy, power, born: elapsed });
  }
  function shake(amount) {
    trauma = Math.min(1, trauma + amount);
  }
  function scatter(x, y, count, speed, tint, spread = Math.PI * 2, aim = -Math.PI / 2) {
    for (let i = 0; i < count && sparks.length < 420; i++) {
      const angle = aim + (Math.random() - 0.5) * spread,
        velocity = speed * between(0.25, 1);
      sparks.push({
        x,
        y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity,
        age: 0,
        life: between(0.35, 1.15),
        fall: 210,
        tint,
      });
    }
  }

  // A shell called in with a click. Aimed at the sky it bursts in the air.
  function strike(x, y) {
    const [dx, dy] = place("front");
    x -= dx;
    y -= dy;
    const air = y < roofLine[1][Math.max(0, Math.min(w - 1, Math.round(x)))] - 4;
    if (shells.filter((shell) => shell.called).length >= 7) return;
    shells.push({ x, y, air, called: true, size: air ? 15 : 22, born: elapsed, fall: 0.26, seed: elapsed * 997 });
    sounds.hit("rush", 0.1, x);
  }
  function drawShells() {
    for (const { x, y, air, size, born, fall, seed } of shells) {
      const age = elapsed - born;
      if (age < fall) {
        const f = age / fall,
          side = x > w / 2 ? 1 : -1;
        const px = x + side * 46 * (1 - f),
          py = mix(-12, y, f);
        for (let j = 0; j < 30; j++)
          box(px + side * j * 0.32, py - j, j < 12 ? 2 : 1, 1, j < 5 ? "#fff5b8" : j < 14 ? "#fdba70" : "#f5794c88");
      } else {
        explosion(x, y, size, age - fall, seed, air ? 0 : 2, air);
        blastLight(x, y - size * 0.5, size * 1.15, age - fall, "front");
      }
    }
  }

  function drawSparks() {
    for (const { x, y, vx, vy, age, life, tint } of sparks) {
      const f = age / life;
      ctx.globalAlpha = 1 - f * f;
      const col = f < 0.25 ? "#fff6d0" : tint;
      box(x, y, 1, 1, col);
      ctx.globalAlpha *= 0.55;
      box(x - vx * 0.012, y - vy * 0.012, 1, 1, col);
    }
    ctx.globalAlpha = 1;
  }

  // Three jets in echelon, low over the title.
  const wingmen = [
    [0, 0.085],
    [-66, 0.135],
    [-132, 0.06],
  ];
  const ECHELON = { pitch: 0.03, roll: 0.75, view: 0.2 };
  const wingtips = [-1, 1].map((side) => solidArt.locate(ECHELON, 0.62, [-16, 0, side * 47]));
  function launchSquadron() {
    squadron = { born: elapsed, passed: false };
    nextSquadron = elapsed + between(48, 75);
    sounds.hit("flyby", 0.5, w * 0.3, 1.1);
  }
  function drawSquadron() {
    if (!squadron) return;
    const age = elapsed - squadron.born,
      head = -70 + (w + 320) * (age / 1.35);
    for (const [back, height] of wingmen) {
      const x = head + back,
        y = Math.round(h * height + 14);
      const fade = clamp01(1.5 - age / 1.9);
      // Vapour trails thin out from the tail.
      for (let k = 0; k < 34; k++) {
        const x0 = x - 25 - k * 15;
        if (x0 < -20 || x0 > w) continue;
        ctx.globalAlpha = 0.5 * fade * (1 - k / 34) ** 1.4;
        const wide = 1 + Math.floor(k / 12);
        for (const [tipX, tipY] of wingtips) box(x0 + tipX + 10, y + tipY - Math.floor(wide / 2), 15, wide, "#ffe9d2");
      }
      ctx.globalAlpha = 1;
      if (x > w + 80) continue;
      ctx.save();
      ctx.translate(Math.round(x), y);
      paintBody.mysliwiec(ctx, elapsed, ECHELON, 0.62);
      ctx.restore();
      onGlow(() => {
        const flame = 9 + (Math.floor(elapsed * 40 + back) % 4) * 3;
        ctx.save();
        ctx.translate(Math.round(x), y);
        box(-46 - flame, 0, flame, 3, "#ff7a32");
        box(-46 - flame * 0.6, 1, flame * 0.6, 1, "#fff0c0");
        ctx.restore();
      });
      light(x - 48, y, 74, FIRE, 1.1);
    }
  }

  // ---- Night ----
  const stars = Array.from({ length: 110 }, (_, i) => {
    const r = noise(4000 + i * 77);
    r();
    return { x: r(), y: r() * 0.44, size: r() > 0.93 ? 2 : 1, beat: r() * 9, tone: r() > 0.7 ? "#ffe3b8" : "#cfdcff" };
  });
  const beams = [
    { x: 0.14, angle: -1.2, rate: 0.31, phase: 0 },
    { x: 0.46, angle: -1.7, rate: 0.23, phase: 2.1 },
    { x: 0.88, angle: -1.9, rate: 0.27, phase: 4.4 },
  ];
  function aircraft() {
    if (!current.flies) return null;
    const { x, y, out } = current.pose(elapsed - passStart, environment());
    return !out && x > -20 && x < w + 20 ? { x, y } : null;
  }
  function moon() {
    const x = Math.round(w * (w < 360 ? 0.2 : 0.15)),
      y = Math.round(h * mix(0.6, 0.17, smooth((night - 0.35) / 0.65))),
      R = Math.round(Math.min(w * 0.06, h * 0.045));
    ctx.globalAlpha = 0.9 * smooth((night - 0.3) * 2.5);
    for (let j = -R; j <= R; j++) {
      const span = Math.round(Math.sqrt(R * R - j * j));
      box(x - span, y + j, span * 2 + 1, 1, "#c9d4f2");
      box(x - span, y + j, Math.max(1, Math.round(span * 0.5)), 1, "#97a5d0");
    }
    for (const [cx, cy, size] of [
      [-0.2, -0.4, 0.3],
      [0.35, 0.15, 0.36],
      [-0.15, 0.5, 0.2],
    ])
      fireball(x + cx * R, y + cy * R, size * R, "#a9b6dd");
    ctx.globalAlpha = 1;
  }
  function searchlights() {
    const target = aircraft();
    for (const beam of beams) {
      const x = w * beam.x,
        y = h * 0.62,
        length = h * 0.78;
      const half = target ? 0.035 : 0.05;
      const at = (angle, distance) => [x + Math.cos(angle) * distance, y + Math.sin(angle) * distance];
      const shade = ctx.createLinearGradient(x, y, ...at(beam.angle, length));
      shade.addColorStop(0, "#d3e4ffb8");
      shade.addColorStop(0.45, "#a9c6ff52");
      shade.addColorStop(1, "#8fb0ff00");
      ctx.globalAlpha = 0.62 * smooth((night - 0.45) * 2.2);
      ctx.fillStyle = shade;
      for (const spread of [half, half * 0.45]) {
        ctx.beginPath();
        ctx.moveTo(x - 2, y);
        ctx.lineTo(...at(beam.angle - spread, length));
        ctx.lineTo(...at(beam.angle + spread, length));
        ctx.lineTo(x + 2, y);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    if (target) light(target.x, target.y, 58, [0.82, 0.9, 1], 1.7 * smooth((night - 0.5) * 2));
  }
  function cover(image, plane) {
    ctx.globalCompositeOperation = "destination-out";
    drawLayer(image, plane);
    ctx.globalCompositeOperation = "source-over";
  }
  // Everything here is hidden by the hills and houses standing in front of it.
  function nightSky() {
    if (night > 0.02) {
      for (const { x, y, size, beat, tone } of stars) {
        ctx.globalAlpha = smooth(night * 1.3 - 0.3) * (0.62 + 0.38 * Math.sin(beat + elapsed * 2.3));
        box(x * w, y * h, size, size, tone);
      }
      ctx.globalAlpha = 1;
      moon();
      ctx.globalCompositeOperation = "destination-out";
      drawLayer(clouds, "clouds", cloudDrift());
      ctx.globalCompositeOperation = "source-over";
      searchlights();
      transportLights();
      drawFlares();
      cover(hills, "hills");
      cover(townBack, "back");
    }
    litWindows("back");
    cover(townFront, "front");
    litWindows("front");
  }
  function litWindows(plane) {
    const [dx, dy] = place(plane);
    windows.forEach(({ x, y, n, layer, tint }, i) => {
      if ((layer === 2) !== (plane === "front")) return;
      // Now and then somebody turns a lamp off.
      const awake = Math.sin(i * 12.9 + Math.floor(elapsed / 7 + i * 0.37) * 4.1) > -0.72;
      ctx.globalAlpha = awake ? mix(0.1, 0.85, night) : 0.05;
      box(x + dx, y + dy, n, n + 1, tint);
    });
    ctx.globalAlpha = 1;
  }

  // A distant transport crosses the sky and drops flares on parachutes, one after another.
  function launchTransport() {
    const direction = Math.random() < 0.5 ? 1 : -1,
      first = between(0.14, 0.24);
    transport = {
      born: elapsed,
      direction,
      y: Math.round(h * between(0.1, 0.15)),
      speed: (w + 80) / 17,
      drops: [0, 1, 2].map((i) => w * (first + i * between(0.25, 0.29))),
    };
    if (direction < 0) transport.drops = transport.drops.map((x) => w - x);
  }
  function transportX() {
    const travel = (elapsed - transport.born) * transport.speed - 40;
    return transport.direction > 0 ? travel : w - travel;
  }
  function drawTransport() {
    if (!transport) return;
    const { direction, y } = transport;
    ctx.save();
    ctx.translate(Math.round(transportX()), y);
    ctx.scale(direction, 1);
    paintBody.transportowy(ctx, elapsed, { pitch: 0.02 * Math.sin(elapsed * 0.7), view: 0.16 }, 0.27);
    ctx.restore();
  }
  function transportLights() {
    if (!transport) return;
    const { direction, y } = transport,
      x = Math.round(transportX());
    const blink = (elapsed * 1.1) % 1;
    box(x + direction * 22, y - 1, 2, 1, "#ffdf9c");
    if (blink < 0.14) box(x - direction * 27, y - 16, 2, 2, "#ff5a48");
    if (blink > 0.5 && blink < 0.6) box(x, y + 4, 2, 2, "#ffffff");
    light(x, y, 40, [0.6, 0.72, 1], 1.1);
  }
  function dropFlare() {
    const { direction, speed, y } = transport;
    flares.push({ x: transportX() - direction * 20, y: y + 3, drift: direction * speed, born: elapsed });
    sounds.hit("rush", 0.05, transportX(), 0.7, 3000);
  }
  const FREE_FALL = 0.9;
  function drawFlares() {
    for (const flare of flares) {
      const age = elapsed - flare.born,
        burn = Math.max(0, age - FREE_FALL);
      // The load keeps the plane's speed for a moment, falls freely and slows down under the parachute.
      const falling = Math.min(age, FREE_FALL);
      const x =
        flare.x + (flare.drift * (1 - Math.exp(-age * 1.7))) / 1.7 + Math.sin(burn * 0.9) * 8 + burn * 1.6;
      const y = flare.y + 19 * falling * falling + 8.5 * burn + 6.4 * (1 - Math.exp(-burn * 4));
      if (!burn) {
        box(x - 1, y - 1, 3, 3, "#c9a98a");
        for (let j = 1; j < 5 * falling; j++) box(x - flare.drift * 0.012 * j, y - 2 - j * 2, 1, 1, "#8d7f86");
        continue;
      }
      const power =
        Math.min(1, burn * 3) * smooth((9 - burn) / 2) * (0.86 + 0.14 * Math.sin(burn * 31) * Math.sin(burn * 17));
      const open = smooth(burn * 2.6);
      for (let j = 0; j < 9; j++) {
        ctx.globalAlpha = 0.24 * power * (1 - j / 9);
        fireball(x - j * 1.6 + Math.sin(burn * 2 + j) * 2, y - 6 - j * 5, 1.5 + j * 0.6, "#e8dccd");
      }
      ctx.globalAlpha = Math.max(open * clamp01((9 - burn) / 2), 0.2 * power);
      // Parachute, lines and the burning charge.
      const wide = 2 + 4 * open;
      poly(
        [
          [x - wide, y - 12],
          [x - wide / 2, y - 12 - 4 * open],
          [x + wide / 2, y - 12 - 4 * open],
          [x + wide, y - 12],
        ],
        "#f4e6d2",
      );
      for (const side of [1 - wide, wide - 1])
        for (let j = 0; j < 9; j += 2) box(x + side * (1 - j / 9), y - 11 + j, 1, 1, "#c9b7a8");
      ctx.globalAlpha = Math.min(1, power);
      fireball(x, y, 2.4, "#fffbe6");
      ctx.globalAlpha = 1;
      // Against daylight a flare hardly lights anything.
      light(x, y, 215, WHITE, 1.25 * power * mix(0.2, 1, night));
    }
  }
  function headlights({ x, y }, plane) {
    const dark = smooth((night - 0.3) * 2);
    if (!current.lamp || dark < 0.02) return;
    const [lx, ly] = [x + current.lamp[0], y + current.lamp[1]];
    light(lx - 4, ly, 170, LAMP, 1.9 * dark, plane, 0.07);
    light(lx, ly, 34, LAMP, 0.9 * dark, plane);
    onGlow(() => {
      const [dx, dy] = place(plane);
      const shade = ctx.createLinearGradient(lx + dx, 0, lx + dx + 120, 0);
      shade.addColorStop(0, "#ffd58a70");
      shade.addColorStop(1, "#ffb65c00");
      ctx.globalAlpha = dark;
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.moveTo(lx + dx, ly + dy - 1);
      ctx.lineTo(lx + dx + 120, ly + dy - 12);
      ctx.lineTo(lx + dx + 120, y + dy);
      ctx.lineTo(lx + dx, ly + dy + 2);
      ctx.fill();
      box(lx + dx - 1, ly + dy - 1, 3, 3, "#fff3cf");
      ctx.globalAlpha = 1;
    });
  }

  const cloudDrift = () => elapsed * 2.6;

  // Everything that depends on the time between two frames.
  function advance(dt) {
    const crossed = (at) => lastElapsed < at && elapsed >= at;
    if (openedAt === null && elapsed > 1.5) open(false);
    const t = running();
    night = nightfall();

    const opening = cinematic ? 1 - (1 - clamp01(t / 2.9)) ** 4 : 1;
    camera.lift = 105 * (1 - opening);
    camera.zoom = 1 + 0.34 * (1 - opening);
    const ease = 1 - Math.exp(-dt * 4.2);
    camera.x += (camera.aimX * 15 + Math.sin(elapsed * 0.21) * 3 - camera.x) * ease;
    camera.y += (camera.aimY * 6 - camera.y) * ease;
    trauma = Math.max(0, trauma - dt * 1.35);
    const throwBy = trauma * trauma * 9;
    camera.shakeX = throwBy * Math.sin(elapsed * 71) * Math.cos(elapsed * 23);
    camera.shakeY = throwBy * Math.sin(elapsed * 83 + 2) * Math.cos(elapsed * 31);
    flash *= Math.exp(-dt * 6.5);
    pointer.power += ((pointer.inside && homeOpen() ? 1 : 0) - pointer.power) * ease;

    for (const spark of sparks) {
      spark.age += dt;
      spark.vy += spark.fall * dt;
      spark.vx *= 1 - dt * 1.4;
      spark.x += spark.vx * dt;
      spark.y += spark.vy * dt;
    }
    sparks = sparks.filter((spark) => spark.age < spark.life);
    shocks = shocks.filter((ring) => elapsed - ring.born < 0.95);
    flares = flares.filter((flare) => elapsed - flare.born < 10);

    for (let i = 0; i < 6; i++) {
      const depth = i % 3;
      if (!crossed(salvoStart + blastOffsets[i] + fallTime(depth))) continue;
      shake([0.1, 0.2, 0.42][depth]);
      if (depth < 2) continue;
      flash = Math.max(flash, 0.5);
      shock(w * plans[cycle][i], h * 0.73, 6, "front");
    }
    // Hits scored by whoever is passing: a missile, a cannon, a stray shell on the crate.
    for (const { at, x, y, size } of current.events?.(environment()) ?? []) {
      if (!crossed(passStart + at)) continue;
      const [dx, dy] = current.flies ? place("front") : [0, 0];
      shells.push({ x: x - dx, y: y - dy, air: false, called: true, size, born: elapsed, fall: 0, seed: elapsed * 997 + x });
    }
    for (const shell of shells) {
      if (!crossed(shell.born + shell.fall)) continue;
      if (!shell.called) continue;
      const force = Math.min(1, shell.size / (shell.air ? 15 : 22));
      shake((shell.air ? 0.26 : 0.46) * force);
      flash = Math.max(flash, 0.7 * force);
      shock(shell.x, shell.y - 5, (shell.air ? 7 : 9) * force, "front");
      const [dx, dy] = place("front");
      scatter(shell.x + dx, shell.y + dy - 4, 26, 190, "#ff9d4a", shell.air ? Math.PI * 2 : 2.7);
      sounds.hit("boom", (shell.air ? 0.4 : 0.62) * force, shell.x, shell.air ? 1.35 : 2 - force);
    }
    shells = shells.filter((shell) => elapsed - shell.born < 3.8);

    if (squadron) {
      const age = elapsed - squadron.born;
      if (!squadron.passed && age > 0.62) {
        squadron.passed = true;
        shock(w * 0.5, h * 0.12, 7);
        shake(0.3);
      }
      if (age > 3.4) squadron = null;
    } else if (elapsed > nextSquadron && night < 0.3) launchSquadron();

    if (transport) {
      const x = transportX();
      if (transport.drops.length && (x - transport.drops[0]) * transport.direction > 0) {
        transport.drops.shift();
        dropFlare();
      }
      if (x < -45 || x > w + 45) {
        transport = null;
        nextTransport = elapsed + between(3, 6);
      }
    }
    // The night belongs to searchlights, flares and flak.
    const target = aircraft();
    for (const beam of beams) {
      const idle = -Math.PI / 2 + 0.62 * Math.sin(elapsed * beam.rate + beam.phase);
      const aim = target ? Math.atan2(target.y - h * 0.62, target.x - w * beam.x) : idle;
      beam.angle += (aim - beam.angle) * (1 - Math.exp(-dt * (target ? 3.4 : 1.6)));
    }
    if (night > 0.75 && running() > OPENING) {
      if (!transport && elapsed > nextTransport) launchTransport();
      if (target && elapsed > nextFlak) {
        nextFlak = elapsed + between(0.22, 0.6);
        const x = target.x + between(-70, 90),
          y = target.y + between(-22, 34);
        shells.push({ x, y, air: true, size: between(5, 8), born: elapsed, fall: 0, seed: elapsed * 991 });
        sounds.hit("crack", 0.12, x, 0.6, 1800);
      }
    }
    // The hot half of the title keeps smouldering.
    if (title.smoulder && homeOpen() && elapsed > nextEmber && sparks.length < 300) {
      nextEmber = elapsed + 0.07;
      const { x, y, wide, high } = title.smoulder;
      sparks.push({
        x: x + Math.random() * wide,
        y: y + high * between(0, 0.9),
        vx: between(-4, 14),
        vy: between(-34, -14),
        age: 0,
        life: between(0.8, 2.2),
        fall: -9,
        tint: Math.random() < 0.5 ? "#ff8a3c" : "#ffb65c",
      });
    }
    lastElapsed = elapsed;
  }

  // ---- Title and buttons above the canvas ----
  const title = {
    home: document.querySelector(".home"),
    heading: document.querySelector("#title"),
    heat: document.querySelector(".letters .heat"),
    tilt: "",
    glow: 0,
    ready: false,
    smoulder: null,
  };
  const unitSize = () => canvas.clientWidth / w;
  function measureTitle() {
    title.smoulder = null;
    if (!title.ready) return;
    const hot = document.querySelectorAll(".hot-letter");
    if (!hot.length || !homeOpen()) return;
    const first = hot[0].getBoundingClientRect(),
      last = hot[hot.length - 1].getBoundingClientRect(),
      unit = unitSize();
    if (!first.width) return;
    title.smoulder = {
      x: first.left / unit,
      y: first.top / unit,
      wide: (last.right - first.left) / unit,
      high: first.height / unit,
    };
  }
  function moveTitle() {
    if (!title.heading || preference.matches || !homeOpen()) return;
    const unit = unitSize();
    const tilt =
      `perspective(1100px) translate(${(camera.x * unit * 0.32).toFixed(1)}px, ${(camera.y * unit * 0.4).toFixed(1)}px) ` +
      `rotateY(${(camera.x * 0.42).toFixed(2)}deg) rotateX(${(-camera.y * 0.75).toFixed(2)}deg)`;
    if (tilt !== title.tilt) title.heading.style.transform = title.tilt = tilt;
    const jolt = trauma > 0.02 ? `${(-camera.shakeX * unit * 0.8).toFixed(1)}px ${(-camera.shakeY * unit * 0.8).toFixed(1)}px` : "";
    if (title.home.style.translate !== jolt) title.home.style.translate = jolt;
    const heat = title.smoulder ? Math.round(clamp01(flash * 0.85) * 25) / 25 : 0;
    if (heat !== title.glow) title.heat?.setAttribute("opacity", (title.glow = heat));
  }

  // Used by the opening of the title. Coordinates are in CSS pixels.
  const scene = {
    open,
    skipOpening,
    get still() {
      return preference.matches;
    },
    impact(left, top, power, hot) {
      const unit = unitSize(),
        x = left / unit,
        y = top / unit;
      shake(0.2 * power);
      flash = Math.max(flash, 0.3 * power);
      shock(x, y, 3.2 * power);
      scatter(x, y, Math.round(20 * power), 170 * power, hot ? "#ff8a3c" : "#ffd9a0");
      embersOfImpact.push({ x, y, born: elapsed, power, hot });
      sounds.hit("boom", 0.24 * power, x, hot ? 1.25 : 1.5, 4200);
      sounds.hit("crack", 0.1 * power, x, 0.7, 5200);
    },
    flyby: launchSquadron,
    settle() {
      title.ready = true;
      measureTitle();
    },
    // Leaving for the first game: everything fires at once.
    salute() {
      if (preference.matches) return;
      flash = 1;
      shake(0.9);
      shock(w / 2, h * 0.36, 14);
      for (const x of [0.18, 0.38, 0.62, 0.82])
        shells.push({ x: w * x, y: h * 0.735, air: false, called: true, size: 22, born: elapsed, fall: 0.02 + x * 0.12, seed: x * 9999 });
    },
  };
  window.scena = scene;
  let embersOfImpact = [];
  function impactLights() {
    embersOfImpact = embersOfImpact.filter((hit) => elapsed - hit.born < 0.9);
    for (const { x, y, born, power, hot } of embersOfImpact)
      light(x, y, 118 * power, hot ? FIRE : WHITE, 1.15 * power * Math.exp(-(elapsed - born) * 8.5));
  }

  addEventListener("pointermove", (event) => {
    if (event.pointerType === "touch") return;
    camera.aimX = (event.clientX / innerWidth) * 2 - 1;
    camera.aimY = (event.clientY / innerHeight) * 2 - 1;
    const unit = unitSize();
    Object.assign(pointer, { x: event.clientX / unit, y: event.clientY / unit, inside: true });
  });
  document.documentElement.addEventListener("pointerleave", () => {
    camera.aimX = camera.aimY = 0;
    pointer.inside = false;
  });
  addEventListener("pointerdown", (event) => {
    if (event.button || preference.matches || !homeOpen()) return;
    if (event.target.closest("button, a, input, #tools, #help")) return;
    const unit = unitSize();
    strike(event.clientX / unit, event.clientY / unit);
  });

  // Painted once on its own canvas, then used twice: as artwork and as a mask for the lights behind.
  const unitCanvas = document.createElement("canvas"),
    unitCtx = unitCanvas.getContext("2d");
  function drawUnit() {
    const age = elapsed - passStart,
      view = environment(),
      plane = current.flies ? "sky" : "front",
      [dx, dy] = place(plane);
    unitCtx.setTransform(1, 0, 0, 1, 0, 0);
    unitCtx.clearRect(0, 0, w, h);
    unitCtx.save();
    unitCtx.translate(dx, dy);
    current.draw(unitCtx, age, view);
    unitCtx.restore();
    ctx.drawImage(unitCanvas, 0, 0);
    // Lit windows must not shine through whoever is passing in front of them.
    glowCtx.save();
    glowCtx.globalCompositeOperation = "destination-out";
    glowCtx.drawImage(unitCanvas, 0, 0);
    glowCtx.restore();
    glowCtx.save();
    glowCtx.translate(dx, dy);
    current.glow?.(glowCtx, age, view);
    glowCtx.restore();
    const pose = current.pose(age, view);
    const shot = current.flash?.(age, view, pose);
    if (shot) light(shot.x, shot.y, shot.radius, LAMP, 1.9 * shot.power, plane);
    for (const { x, y, radius, power, tint = LAMP, angle } of current.lights?.(age, view) ?? [])
      light(x, y, radius, tint, power, plane, angle);
    headlights(pose, plane);
    sounds.frame(pose, age, view);
  }

  function draw() {
    if (elapsed - passStart >= current.duration + 0.35) {
      passStart = elapsed;
      nextUnit();
      // Whoever sets off after sunset behaves like it until the end of the pass.
      Object.assign(env, { seed: env.seed + 1, dark: night });
    }
    if (elapsed > skyPass.end) skyPass = newSkyPass(elapsed + between(10, 19));
    if (elapsed > salvoStart + 7.3) {
      salvoStart = elapsed + between(4, 9);
      cycle = (cycle + 1) % plans.length;
    }
    lights = [];
    glowCtx.setTransform(1, 0, 0, 1, 0, 0);
    glowCtx.clearRect(0, 0, w, h);
    ctx.setTransform(detail, 0, 0, detail, 0, 0);
    ctx.imageSmoothingEnabled = false;
    box(0, 0, w, h, "#13182f");
    onGlow(nightSky);

    const [sunX, sunY] = sunPlace(),
      sunset = night * h * 0.29;
    drawLayer(sky, "sky");
    ctx.drawImage(sun, place("sky")[0], Math.round(place("sky")[1] + sunset));
    drawLayer(clouds, "clouds", cloudDrift());
    drawTransport();
    drawLayer(hills, "hills");
    skyTracers("far");
    onPlane("back", () => blasts(0, "back"));
    drawLayer(townBack, "back");
    onPlane("front", () => blasts(1, "front"));
    drawLayer(townFront, "front");
    atmosphere();
    onPlane("front", distantFire);
    skyTracers("middle");
    drawSquadron();
    onPlane("front", () => {
      blasts(2, "front");
      drawShells();
      edge();
    });
    for (const { x, y, phase } of burnSites) {
      const flicker = 0.9 + 0.2 * Math.sin(elapsed * 9 + phase) * Math.sin(elapsed * 5.3 + phase);
      light(x, y - 4, 82, FIRE, flicker * mix(0.42, 1.15, night), "front");
    }

    drawUnit();
    onPlane("near", wire);
    drawLayer(foreground, "near");
    onPlane("near", () => {
      lanterns();
      trenchCrew();
    });
    if (w >= 260)
      for (const fraction of [0.33, 0.65])
        light(w * fraction, h - 19, 96, LAMP, (0.94 + 0.06 * Math.sin(elapsed * 11)) * mix(0.35, 1.2, night), "near");
    skyTracers("near");
    impactLights();
    light(pointer.x, pointer.y, 92, LAMP, 0.55 * pointer.power * mix(0.35, 1, night));
    onGlow(() => {
      skyTracers("near");
      skyTracers("middle");
      drawSparks();
    });
    moveTitle();

    if (!lighting?.ready) {
      ctx.globalCompositeOperation = "lighter";
      ctx.drawImage(glowCanvas, 0, 0);
      ctx.globalCompositeOperation = "source-over";
      return;
    }
    const t = running(),
      still = preference.matches;
    const dawn = cinematic ? 1 + 0.75 * smooth((t - 1.4) / 1.4) * (1 - smooth((t - 3.6) / 4)) : 1;
    const breath = 1 + 0.12 * Math.sin(elapsed * 0.7);
    lighting.render({
      ...tones(),
      lights,
      shocks: shocks.map(({ x, y, power, born }) => {
        const since = elapsed - born;
        return [x, y, 6 + since * 330, power * (1 - since / 0.95) ** 1.5];
      }),
      fires: burnSites.map(({ x, y }) => [x + place("front")[0], y + place("front")[1]]),
      sun: [sunX + place("sky")[0], sunY + place("sky")[1] + sunset, 1.5 * dawn * breath * (1 - smooth(night * 1.25))],
      camera: [camera.shakeX, camera.shakeY, camera.zoom],
      time: elapsed,
      flash: still ? 0 : flash,
      exposure: still ? 1 : openedAt === null ? 0 : clamp01(t / (cinematic ? 0.55 : 0.4)),
      bars: cinematic ? 0.1 * (1 - smooth((t - 1.9) / 1.1)) : 0,
      night,
    });
  }
  function fitMenu() {
    const home = document.querySelector(".home");
    if (home && !home.hidden && w > h && h < 490 && innerHeight > 470) {
      const size = Math.max(
        0.77,
        Math.min(1, ((h * 0.79 - 109 - h * 0.135) * innerHeight) / (h * home.offsetHeight)),
      );
      const center = Math.min(
        innerHeight * 0.361,
        ((ground - 109) * innerHeight) / h - (size * home.offsetHeight) / 2,
      );
      home.style.transform =
        "translateY(" +
        Math.round(center - (home.offsetTop + home.offsetHeight / 2)) +
        "px) scale(" +
        size +
        ")";
    } else if (home) home.style.removeProperty("transform");
  }
  // Rubble and nearer houses hide some of the lit windows.
  function dropCoveredWindows() {
    const pixels = [townBack, townFront].map((image) => image.getContext("2d").getImageData(0, 0, w, h).data);
    windows = windows.filter(({ x, y, n, layer, tint }) => {
      if (x < 0 || x >= w) return false;
      const at = ((n > 1 ? y + 1 : y) * w + x) * 4,
        data = pixels[layer === 2 ? 1 : 0];
      return [1, 3, 5].every((k, i) => parseInt(tint.slice(k, k + 2), 16) === data[at + i]);
    });
  }
  function resize() {
    const bounds = { width: innerWidth, height: innerHeight };
    const dpr = window.devicePixelRatio || 1;
    const target = Math.min(bounds.height / 382, bounds.width / 245);
    const unit =
      Math.max(
        1,
        Math.min(
          Math.round(target * dpr),
          Math.floor((bounds.height * dpr) / 340),
          Math.floor((bounds.width * dpr) / 278),
        ),
      ) / dpr;
    w = Math.ceil(bounds.width / unit);
    h = Math.ceil(bounds.height / unit);
    canvas.style.width = w * unit + "px";
    canvas.style.height = h * unit + "px";
    canvas.width = glowCanvas.width = unitCanvas.width = w * detail;
    canvas.height = glowCanvas.height = unitCanvas.height = h * detail;
    lighting?.resize(w, h, Math.round(unit * dpr));
    ground = Math.round(h * 0.79);
    fitMenu();
    sky = layer(terrain);
    roofLine = [skyline(townBack), skyline(townFront)];
    dropCoveredWindows();
    foreground = layer((p) => {
      trench(p);
      trenchLight(p);
    });
    measureTitle();
    draw();
  }
  // Full frame rate, unless drawing takes too long on this computer.
  let pause = 12,
    cost = 0;
  function tick(time) {
    if (last && time - last < pause) {
      frame = requestAnimationFrame(tick);
      return;
    }
    const dt = last ? Math.min(0.1, (time - last) / 1000) : 0;
    elapsed += dt;
    last = time;
    const began = performance.now();
    advance(dt);
    draw();
    cost += (performance.now() - began - cost) * 0.04;
    if (cost > 11) pause = 24;
    frame = requestAnimationFrame(tick);
  }
  function updateMotion() {
    cancelAnimationFrame(frame);
    last = 0;
    sounds.sync();
    if (visible && !preference.matches && !document.hidden) frame = requestAnimationFrame(tick);
  }
  // Pause the scene while it is scrolled out of view.
  new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting;
    updateMotion();
  }).observe(canvas);
  preference.addEventListener("change", updateMotion);
  document.addEventListener("visibilitychange", updateMotion);
  resize();
  new ResizeObserver(fitMenu).observe(document.querySelector(".home"));
  window.addEventListener("resize", resize);
  updateMotion();
})();
