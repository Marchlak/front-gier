"use strict";
(() => {
  function additionalVehicles(helicopter, truck, articulated, eagle, propPlane) {
    return [
      { name: "Śmigłowiec", draw: helicopter, duration: 10, margin: 85, altitude: 0.19 },
      { name: "Transportowy", draw: propPlane, duration: 8, margin: 62, altitude: 0.16 },
      { name: "RMMV HX 8×8", draw: truck, duration: 8, margin: 60, exhaust: [-50, -13], lamp: [52, -20] },
      { name: "Bv410", draw: articulated, duration: 8, margin: 56, exhaust: [-45, -15], lamp: [46, -18] },
      { name: "Eagle V", draw: eagle, duration: 6, margin: 46, exhaust: [-32, -12], lamp: [38, -19] },
    ];
  }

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
  let zoom = 1;
  function box(x, y, dx, dy, color) {
    if (zoom === 1) return raster.box(x, y, dx, dy, color);
    const X = Math.round(x * zoom),
      Y = Math.round(y * zoom);
    raster.box(
      X,
      Y,
      Math.max(1, Math.round((x + dx) * zoom) - X),
      Math.max(1, Math.round((y + dy) * zoom) - Y),
      color,
    );
  }
  function poly(points, color) {
    raster.poly(zoom === 1 ? points : points.map(([x, y]) => [x * zoom, y * zoom]), color);
  }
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
  function wheel(cx, cy, radius, angle, rim, hub) {
    const scale = zoom,
      R = Math.round(radius * scale) - 1;
    zoom = 1;
    ctx.save();
    ctx.translate(Math.round(cx * scale), Math.round(cy * scale));
    const r = Math.max(3, Math.round(R * 0.62));
    function disc(rad, c) {
      for (let y = -rad; y <= rad; y++) {
        const span = Math.floor(Math.sqrt(rad * rad - y * y));
        box(-span, y, span * 2 + 1, 1, c);
      }
    }
    disc(R, "#111421");
    disc(R - 1, "#2e2c36");
    disc(R - 3, "#201e2a");
    disc(r + 1, "#111622");
    disc(r, rim);
    disc(r - 1, "#4e574d");
    disc(r - 3, "#2b3637");
    const thick = R >= 13 ? 2 : 1,
      band = R >= 13 ? 8 : 6;
    for (let i = 0; i < band; i++) {
      const a = angle + (i * Math.PI * 2) / band;
      const x = Math.cos(a),
        y = Math.sin(a);
      box(x * (r - 3.5) - 0.5, y * (r - 3.5) - 0.5, thick, thick, i % 2 ? hub : "#94977c");
      for (let j = 0; j < 3; j++) {
        const q = a + (2 * Math.PI * j) / (3 * band);
        box(Math.cos(q) * (R - 2), Math.sin(q) * (R - 2), 1, 1, "#585056");
      }
    }
    disc(Math.round(R * 0.21), rim);
    disc(Math.round(R * 0.12), hub);
    box(-r * 0.4, -r, r * 0.8, 1, "#c7ab7b");
    box(-2, 0, 3, 1, "#736950");
    ctx.restore();
    zoom = scale;
  }

  function motor(type, t) {
    const b = box,
      p = poly,
      k = "#151726",
      d = "#2d3136",
      m = "#4c594f",
      g = "#80876a",
      l = "#c2b782",
      rust = "#a45f3d",
      o = "#ffab56";
    const brass = "#edce8f",
      glass = "#364c5c";
    function tile(x, y, W, H, col = g) {
      b(x, y, W, H, k);
      b(x + 1, y + 1, W - 2, H - 2, col);
      b(x + 1, y + 1, W - 2, 1, l);
      b(x + 1, y + H - 2, W - 2, 1, d);
      b(x + 2, y + 3, 2, 1, m);
      b(x + W - 3, y + 3, 1, 1, d);
    }
    function pane(x, y, W, H) {
      b(x, y, W, H, k);
      b(x + 1, y + 1, W - 2, H - 2, glass);
      b(x + 1, y + 1, W - 2, 1, "#93b7b2");
      p(
        [
          [x + 2, y + 2],
          [x + 5, y + 2],
          [x + 2, y + H - 2],
        ],
        "#69888a",
      );
    }
    function vents(x, y, n) {
      for (let j = 0; j < n; j++) {
        b(x + j * 3, y, 2, 5, d);
        b(x + j * 3, y, 1, 4, k);
      }
    }
    function track(x, width, n, R) {
      const y = -2 * R - 4;
      p(
        [
          [x, y],
          [x + width, y],
          [x + width + 1, y + 6],
          [x + width - 7, 0],
          [x + 6, 0],
          [x - 2, y + 5],
        ],
        k,
      );
      b(x + 3, y + 3, width - 6, -y - 6, m);
      for (let j = 0; j < n; j++) wheel(x + 8 + (j * (width - 16)) / (n - 1), -R - 2, R, t * 5, g, l);
      for (let j = 0; j < width - 15; j += 4)
        b(x + 6 + j + 3 - (Math.floor(t * 22) % 4), -2, 2, 1, "#726657");
    }
    function tires(xs, r) {
      for (let x of xs) {
        b(x - r, -r * 2 - 1, 2 * r + 1, 3, k);
        b(x - r + 1, -2 * r - 1, r * 2 - 1, 1, g);
        wheel(x, -r, r, t * 4, m, l);
      }
    }
    function cab(x, y, w) {
      p(
        [
          [x, -12],
          [x, y],
          [x + w - 12, y],
          [x + w, y + 12],
          [x + w, -12],
        ],
        k,
      );
      p(
        [
          [x + 2, -14],
          [x + 2, y + 2],
          [x + w - 13, y + 2],
          [x + w - 2, y + 13],
          [x + w - 2, -14],
        ],
        g,
      );
      b(x + 2, y + 1, w - 14, 1, l);
      const h = y + 4;
      pane(x + 4, h, w - 19, 10);
      p(
        [
          [x + w - 13, h],
          [x + w - 11, h],
          [x + w - 3, h + 10],
          [x + w - 13, h + 10],
        ],
        glass,
      );
      b(x + w - 12, h + 2, 3, 1, "#b4cebf");
      b(x + 4, h + 11, 5, 2, d);
      b(x + w - 15, h + 10, 1, 10, m);
      b(x + w - 13, h + 12, 3, 7, rust);
      b(x + w - 8, h + 12, 4, 3, brass);
      b(x + w - 9, -15, 11, 3, d);
      b(x + w - 9, -15, 9, 1, l);
    }
    if (type === 0) {
      track(-54, 108, 7, 8);
      p(
        [
          [-59, -19],
          [-52, -29],
          [-28, -31],
          [32, -31],
          [56, -23],
          [58, -17],
          [-56, -17],
        ],
        k,
      );
      p(
        [
          [-55, -21],
          [-50, -28],
          [-30, -29],
          [30, -29],
          [54, -22],
          [54, -20],
        ],
        m,
      );
      for (let j = 0; j < 7; j++) tile(-51 + j * 13, -27, 13, 10, j % 3 === 0 ? m : g);
      b(-54, -18, 108, 1, l);
      b(44, -24, 7, 2, brass);
      b(-54, -24, 3, 2, rust);
      p(
        [
          [-33, -30],
          [-28, -42],
          [-14, -47],
          [16, -47],
          [30, -38],
          [31, -30],
          [20, -28],
          [-27, -28],
        ],
        k,
      );
      p(
        [
          [-31, -32],
          [-26, -41],
          [-13, -46],
          [16, -45],
          [28, -37],
          [29, -32],
        ],
        g,
      );
      p(
        [
          [-28, -36],
          [-11, -38],
          [4, -34],
          [25, -35],
          [26, -31],
          [-30, -31],
        ],
        m,
      );
      b(-14, -46, 27, 2, l);
      b(-14, -49, 14, 4, d);
      b(-13, -49, 11, 1, l);
      b(-21, -58, 1, 18, d);
      tile(-34, -41, 12, 10, m);
      vents(-20, -40, 4);
      b(5, -41, 3, 8, brass);
      b(2, -39, 9, 3, brass);
      b(19, -41, 4, 2, m);
      b(25, -38, 47, 5, d);
      b(28, -38, 42, 2, g);
      b(32, -38, 32, 1, l);
      b(66, -39, 7, 6, m);
      b(67, -39, 5, 1, l);
    } else if (type === 1) {
      p(
        [
          [-56, -16],
          [-50, -30],
          [-28, -35],
          [23, -35],
          [49, -25],
          [54, -20],
          [46, -10],
          [-45, -10],
        ],
        k,
      );
      p(
        [
          [-54, -17],
          [-48, -29],
          [-28, -33],
          [22, -33],
          [48, -24],
          [51, -20],
          [45, -14],
          [-44, -14],
        ],
        m,
      );
      p(
        [
          [-49, -27],
          [-30, -33],
          [19, -33],
          [43, -25],
        ],
        g,
      );
      b(-30, -33, 49, 1, l);
      for (let j = 0; j < 4; j++) {
        tile(-42 + j * 17, -26, 17, 11);
        pane(-35 + j * 15, -31, 10, 5);
      }
      b(29, -26, 2, 8, brass);
      b(34, -25, 2, 7, rust);
      b(45, -22, 5, 3, "#ffecb6");
      tile(-15, -40, 24, 7, m);
      b(-10, -43, 10, 4, d);
      b(-9, -43, 8, 1, l);
      b(-21, -49, 1, 16, d);
      vents(-48, -24, 2);
      tires([-36, -13, 13, 36], 10);
    } else if (type === 2) {
      b(-56, -16, 112, 8, k);
      b(-52, -39, 65, 23, d);
      p(
        [
          [-52, -38],
          [-46, -44],
          [6, -44],
          [12, -38],
        ],
        g,
      );
      b(-46, -44, 52, 1, l);
      b(-51, -38, 63, 18, m);
      for (let j = 0; j < 5; j++) {
        const x = -50 + j * 13;
        p(
          [
            [x, -38],
            [x + 2, -38],
            [x + 6, -21],
            [x, -21],
          ],
          "#637059",
        );
        b(x, -39, 2, 20, d);
        b(x + 2, -38, 1, 15, g);
        b(x, -23, 2, 2, l);
      }
      for (let j = 0; j < 5; j++) tile(-52 + j * 13, -20, 13, 7, m);
      b(13, -43, 3, 27, d);
      cab(17, -42, 37);
      vents(23, -22, 4);
      b(19, -45, 15, 3, d);
      b(20, -45, 9, 1, l);
      b(-56, -16, 5, 2, "#dc6940");
      tires([-42, -22, 19, 40], 9);
    } else if (type === 3) {
      b(-9, -15, 17, 6, d);
      track(-49, 45, 5, 5);
      track(3, 45, 5, 5);
      tile(-49, -36, 45, 24);
      b(-47, -38, 40, 3, m);
      b(-45, -38, 36, 1, l);
      for (let j = 0; j < 3; j++) pane(-46 + j * 13, -32, 11, 8);
      tile(-47, -23, 24, 9, m);
      vents(-20, -21, 4);
      cab(3, -38, 44);
      b(8, -41, 22, 4, m);
      b(8, -41, 22, 1, l);
      b(8, -22, 4, 6, rust);
      b(15, -22, 3, 6, brass);
    } else {
      b(-38, -17, 77, 8, d);
      tile(-39, -28, 20, 16, "#967c58");
      p(
        [
          [-29, -26],
          [-16, -37],
          [11, -37],
          [25, -26],
          [38, -23],
          [40, -13],
          [-33, -13],
        ],
        k,
      );
      p(
        [
          [-26, -25],
          [-15, -35],
          [10, -35],
          [24, -25],
          [37, -22],
          [37, -15],
          [-30, -15],
        ],
        "#9a805e",
      );
      b(-17, -37, 28, 2, l);
      b(-20, -41, 29, 4, m);
      b(-17, -41, 23, 1, l);
      pane(-15, -34, 13, 10);
      pane(0, -34, 12, 10);
      p(
        [
          [13, -32],
          [21, -25],
          [13, -25],
        ],
        glass,
      );
      for (let j = 0; j < 2; j++) tile(-16 + j * 15, -24, 15, 12, "#977854");
      b(-30, -25, 2, 7, rust);
      b(28, -22, 6, 3, brass);
      b(30, -16, 11, 3, d);
      b(-38, -33, 1, 14, k);
      b(-38, -20, 4, 2, "#df8055");
      tires([-24, 23], 10);
    }
  }
  function tank(t) {
    motor(0, t);
  }
  function carrier(t) {
    motor(1, t);
  }
  function truck(t) {
    motor(2, t);
  }
  function articulated(t) {
    motor(3, t);
  }
  function eagle(t) {
    motor(4, t);
  }
  function rocket(t) {
    const k = "#272638";
    const tail = Math.floor(t * 18) % 4;
    poly(
      [
        [-21, -3],
        [-37 - tail, 0],
        [-21, 4],
      ],
      "#eb7948",
    );
    box(-30 - tail, 0, 9 + tail, 1, "#ffdda0");
    poly(
      [
        [-25, -10],
        [-20, -10],
        [-9, -4],
        [14, -4],
        [29, 0],
        [14, 5],
        [-23, 4],
      ],
      k,
    );
    poly(
      [
        [-21, -3],
        [14, -3],
        [26, 0],
        [11, 3],
        [-21, 3],
      ],
      "#b8b6a7",
    );
    box(-18, -3, 31, 1, "#ffe0ab");
    box(-19, 1, 34, 2, "#707485");
    box(-16, -3, 3, 6, "#a25243");
    box(6, -3, 1, 6, "#6d665c");
    poly(
      [
        [-10, 0],
        [-25, 7],
        [-18, 7],
        [1, 1],
      ],
      "#4e5368",
    );
  }

  function helicopter(t) {
    const k = "#17182b",
      d = "#293041",
      m = "#4c575c",
      g = "#808579",
      l = "#c6bc94",
      o = "#f7a350",
      b = box,
      p = poly;
    p(
      [
        [-75, -8],
        [-82, -26],
        [-76, -26],
        [-64, -13],
        [-24, -8],
        [-16, 4],
        [-67, -5],
        [-73, 1],
        [-77, 0],
      ],
      k,
    );
    p(
      [
        [-74, -10],
        [-80, -25],
        [-76, -25],
        [-65, -12],
        [-25, -7],
        [-24, 0],
        [-66, -7],
      ],
      m,
    );
    b(-79, -24, 5, 2, o);
    b(-70, -12, 8, 2, g);
    b(-63, -10, 8, 1, l);
    b(-56, -10, 2, 5, o);
    b(-53, -9, 2, 5, o);
    p(
      [
        [-46, -9],
        [-30, -14],
        [-26, -13],
        [-33, -7],
      ],
      d,
    );
    p(
      [
        [-37, -4],
        [-28, -16],
        [-16, -19],
        [9, -19],
        [15, -14],
        [26, -13],
        [39, -8],
        [55, 5],
        [54, 10],
        [44, 16],
        [11, 18],
        [-13, 15],
        [-25, 8],
      ],
      k,
    );
    p(
      [
        [-34, -4],
        [-26, -14],
        [-17, -17],
        [7, -17],
        [16, -12],
        [26, -11],
        [38, -6],
        [53, 6],
        [51, 10],
        [42, 13],
        [-8, 12],
        [-19, 7],
      ],
      m,
    );
    p(
      [
        [-31, -8],
        [-24, -14],
        [-14, -16],
        [8, -16],
        [13, -11],
        [25, -11],
        [33, -8],
      ],
      g,
    );
    p(
      [
        [-20, 6],
        [41, 11],
        [53, 6],
        [52, 10],
        [42, 15],
        [9, 16],
        [-14, 12],
      ],
      d,
    );
    b(-18, -16, 23, 1, l);
    b(-23, -14, 9, 5, k);
    b(-25, -13, 7, 3, d);
    b(-25, -13, 7, 1, g);
    b(-12, -14, 17, 4, d);
    for (let i = -11; i < 5; i += 3) b(i, -14, 1, 4, g);
    p(
      [
        [13, -11],
        [26, -11],
        [36, -7],
        [49, 4],
        [32, 5],
        [27, 1],
        [14, 1],
      ],
      k,
    );
    p(
      [
        [16, -9],
        [25, -9],
        [28, -1],
        [16, -1],
      ],
      "#376078",
    );
    p(
      [
        [27, -9],
        [35, -6],
        [46, 3],
        [34, 3],
        [31, 0],
      ],
      "#54788b",
    );
    b(16, -9, 8, 1, "#ffcc86");
    b(17, -8, 4, 1, "#93b7b1");
    b(18, -7, 2, 3, "#739294");
    b(29, -8, 4, 1, "#ffd794");
    b(32, -7, 3, 1, l);
    b(34, -6, 3, 2, "#adc0b3");
    b(-15, -8, 27, 19, k);
    b(-14, -7, 25, 17, "#68736c");
    for (let j = 0; j < 2; j++) {
      let x = -13 + j * 13;
      b(x, -6, 10, 7, k);
      b(x + 1, -5, 8, 5, "#304554");
      b(x + 1, -5, 7, 1, "#75949b");
      b(x + 2, 2, 4, 1, d);
    }
    b(-2, -7, 1, 17, d);
    b(-16, -9, 29, 1, l);
    b(-21, -7, 4, 13, g);
    b(-21, -6, 4, 3, o);
    b(-21, -1, 4, 3, o);
    b(14, 3, 15, 1, d);
    b(20, 4, 1, 9, d);
    b(22, 5, 5, 2, k);
    b(35, 9, 10, 1, g);
    b(48, 6, 6, 2, l);
    for (let j = -17; j < 36; j += 4) b(j, 11, 1, 1, g);
    b(4, -27, 4, 10, k);
    b(5, -26, 1, 8, g);
    b(0, -24, 13, 2, d);
    b(1, -26, 10, 2, l);
    for (let j = 0; j < 3; j++) {
      const a = t * 24 + (j * Math.PI * 2) / 3,
        X = Math.round(64 * Math.cos(a)),
        Y = Math.round(3 * Math.sin(a));
      for (let i = 0; i < Math.abs(X); i++) {
        const x = 6 + Math.sign(X) * i,
          y = -26 + (Y * i) / Math.abs(X);
        b(x, y, 1, 2, i > Math.abs(X) - 4 ? o : d);
        b(x, y, 1, 1, g);
      }
    }
    for (let j = 0; j < 4; j++) {
      const a = t * 31 + j * Math.PI * 0.5;
      for (let i = 1; i <= 11; i++) b(-73 + Math.cos(a) * i, -10 + Math.sin(a) * i, 2, 2, i > 9 ? o : k);
    }
    b(-74, -11, 4, 4, l);
    for (let x of [-10, 34]) {
      b(x, 14, 2, 8, k);
      b(x + 1, 15, 1, 4, g);
      p(
        [
          [x, 21],
          [x + 5, 15],
          [x + 7, 15],
          [x + 1, 22],
        ],
        k,
      );
      b(x - 3, 20, 7, 5, k);
      b(x - 2, 19, 5, 7, k);
      b(x - 1, 21, 3, 3, g);
    }
    b(50, 10, 3, 2, "#ffeeb1");
    b(-78, -26, 3, 2, Math.sin(t * 5) > 0 ? "#ff785a" : "#943d39");
  }

  function jet() {
    const ink = "#191b33",
      shade = "#344060",
      light = "#b2afab";
    poly(
      [
        [-38, 1],
        [-46, -19],
        [-40, -19],
        [-21, -4],
        [-7, -4],
        [2, -5],
        [9, -10],
        [17, -10],
        [26, -4],
        [46, 1],
        [52, 3],
        [35, 5],
        [17, 6],
        [-24, 6],
        [-40, 3],
      ],
      ink,
    );
    poly(
      [
        [-37, 0],
        [-44, -18],
        [-40, -18],
        [-22, -3],
        [-1, -3],
        [20, -4],
        [45, 1],
        [49, 2],
        [-21, 4],
      ],
      "#78849b",
    );
    poly(
      [
        [-41, -17],
        [-28, -5],
        [-36, -6],
      ],
      shade,
    );
    box(-43, -17, 5, 2, "#eeaa6d");
    box(-39, -11, 5, 1, light);
    poly(
      [
        [0, -3],
        [10, -9],
        [16, -9],
        [25, -3],
      ],
      "#263450",
    );
    poly(
      [
        [4, -4],
        [10, -8],
        [15, -8],
        [19, -5],
      ],
      "#6e92ad",
    );
    box(10, -9, 6, 1, "#fdd69b");
    box(16, -8, 2, 1, "#ffdeac");
    box(12, -7, 1, 4, ink);
    box(1, -3, 24, 1, light);
    box(25, -2, 7, 1, light);
    poly(
      [
        [-28, 2],
        [49, 2],
        [34, 4],
        [-20, 5],
      ],
      shade,
    );
    poly(
      [
        [-17, 0],
        [12, 0],
        [5, 4],
        [-31, 9],
        [-36, 8],
      ],
      ink,
    );
    poly(
      [
        [-15, 0],
        [10, 0],
        [3, 3],
        [-32, 8],
      ],
      "#69768e",
    );
    box(-15, 0, 22, 1, "#9faab5");
    box(-30, 6, 6, 1, "#d99c67");
    box(-38, -2, 20, 2, shade);
    box(-43, -1, 7, 3, ink);
    box(-44, 0, 2, 1, "#e69061");
    box(21, 0, 6, 1, shade);
    box(-5, -1, 4, 1, "#c7c1ad");
  }
  function propPlane(t) {
    const dark = "#1e2039",
      mid = "#596981";
    poly(
      [
        [-53, -3],
        [-58, -20],
        [-52, -21],
        [-36, -6],
        [-22, -5],
        [10, -6],
        [24, -9],
        [35, -8],
        [43, -5],
        [52, -1],
        [53, 3],
        [47, 6],
        [9, 9],
        [-28, 6],
        [-54, 1],
      ],
      dark,
    );
    poly(
      [
        [-52, -3],
        [-56, -19],
        [-52, -19],
        [-36, -5],
        [15, -5],
        [25, -8],
        [34, -7],
        [50, -1],
        [51, 2],
        [-28, 3],
      ],
      "#929ca6",
    );
    poly(
      [
        [-45, 1],
        [50, 2],
        [41, 5],
        [11, 7],
        [-25, 5],
      ],
      mid,
    );
    box(-54, -17, 5, 2, "#ffbb77");
    box(-50, -11, 4, 2, mid);
    box(-57, -3, 24, 2, "#3b4561");
    box(-55, -3, 20, 1, "#d6b88a");
    box(-25, -5, 40, 1, "#c9b799");
    box(24, -8, 9, 1, "#f3d09d");
    poly(
      [
        [20, -4],
        [26, -7],
        [33, -6],
        [40, -3],
      ],
      "#243353",
    );
    box(29, -6, 1, 3, "#cfc4aa");
    for (let i = 0; i < 12; i++) box(-30 + i * 4, -2, 2, 2, "#364260");
    poly(
      [
        [-4, 1],
        [21, 1],
        [13, 5],
        [-31, 9],
        [-34, 7],
      ],
      dark,
    );
    poly(
      [
        [-3, 1],
        [17, 1],
        [9, 4],
        [-31, 8],
      ],
      "#697993",
    );
    box(-12, 3, 18, 1, "#b3b0ac");
    poly(
      [
        [-11, 6],
        [-4, 3],
        [16, 3],
        [17, 9],
        [1, 10],
      ],
      dark,
    );
    box(-3, 4, 18, 3, "#808b98");
    box(1, 4, 13, 1, "#e9bd89");
    box(5, 7, 9, 1, mid);
    box(17, 5, 4, 2, "#f2ba74");
    const blade = Math.round(Math.sin(t * 23) * 12);
    for (let k = -12; k <= 12; k++)
      box(19 + Math.round(k * 0.12), 6 + Math.round((blade * k) / 12), 1, 1, dark);
    box(19, 5, 3, 2, "#b2b5b3");
  }
  function smallPlane(t) {
    const ink = "#23253d";
    poly(
      [
        [-32, 0],
        [-34, -10],
        [-30, -10],
        [-21, -2],
        [-7, -3],
        [1, -7],
        [9, -7],
        [15, -4],
        [28, -3],
        [30, 3],
        [6, 5],
        [-15, 3],
      ],
      ink,
    );
    poly(
      [
        [-31, 0],
        [-33, -9],
        [-30, -9],
        [-22, -1],
        [26, -2],
        [28, 2],
        [2, 4],
      ],
      "#a69380",
    );
    box(-32, -8, 4, 1, "#f2b673");
    box(2, -6, 6, 1, "#9eacbd");
    box(-1, -5, 11, 2, "#3b4964");
    box(-4, -3, 21, 2, "#dfba8c");
    box(18, -2, 9, 1, "#ffda9d");
    poly(
      [
        [9, 0],
        [-16, 4],
        [-20, 6],
        [4, 4],
        [12, 2],
      ],
      ink,
    );
    box(-6, 2, 13, 1, "#7b8090");
    box(29, -1, 5, 2, "#da9a6a");
    const rad = Math.abs(Math.round(9 * Math.sin(t * 24)));
    box(31, -rad, 1, 2 * rad + 1, ink);
    box(31, -1, 2, 2, "#f4c888");
  }

  // Pixel portraits, drawn at the same resolution as the scenery.
  const colours6 = {
    k: "#10111c",
    a: "#23212a",
    b: "#38343a",
    c: "#544c4b",
    d: "#8e8067",
    s: "#be805d",
    t: "#f7b578",
    r: "#885337",
    n: "#5f392c",
    v: "#696450",
    w: "#979477",
    x: "#cec69f",
    y: "#f6e8be",
    z: "#fff7dd",
    m: "#383f38",
    o: "#616746",
    u: "#9c9964",
    j: "#585760",
    g: "#81899b",
    q: "#573f30",
    l: "#976741",
    f: "#c18c51",
    h: "#e4b872",
  };
  const heads6 = [
    [
      "......kkkkkkkk......",
      "....kbjjbbbbbakk....",
      "...kjbbbaaaabbbck...",
      "..kjbaaaaaaaaaxbyk..",
      ".kjbaaaaaaaaxyxyyck.",
      ".kbbaaaaaaaaakxyxak.",
      "kbbbbbbaaaaaxyxayxk.",
      "kvwwvvbkbbbbbbbbcck.",
      "kvvvvdakkkkkkkkkkkk.",
      "kvmkvkskbkjgaakbjak.",
      "kmkvvksnkaabkkkbakk.",
      ".kvmkrrsckkkkssrtk..",
      ".kbbkrnrrrssstssttk.",
      "..kkkbbbnrsssrsrrk..",
      "...kacbabckkkbcbck..",
      "...kababcbaaakkkk...",
      "...kaaabcabbbbabak..",
      "....kababbaaacababk.",
      "....kbaacaabaabbabk.",
      ".....kaabbacaacbabk.",
      ".....kkaabaababcak..",
      "......kabaabbbaakk..",
      ".......kkbaabaabk...",
      ".........kababak....",
      "..........kkakk.....",
    ],
    [
      "......kkkkkkkk......",
      "....kbcwwxwxxxbk....",
      "...kbwxyyxyyyyxxk...",
      "..kbcxxkyyyyyyyxxk..",
      "..kbxwwxxxxxxxyyyk..",
      "..kbxxyyyyyyyyyxxk..",
      ".kkbwxxyyyyyyyyxxk..",
      ".kacwxwdddxyxddwwk..",
      ".kacwdakkkwxwkkkdk..",
      ".kacwakkkaaxakkkak..",
      ".kabwkkbskaxakbskk..",
      ".kabwdkkkdxkxdkkvk..",
      ".kabxwddwxaka xwxk..".replace(" ", "x"),
      ".kakbwxxyxkkkxyxwk..",
      "..kakddvxxyxyxxdk...",
      "..kakakkxyxyxykkk...",
      "..kakkakxkxkxkak....",
      "...kkababababaabk...",
      "....kabakakakakk....",
      ".....kaabababakk....",
      "......kkkkkkkkk.....",
    ],
    [
      "......kkkkkkkk......",
      "....kaqbqbcqcckk....",
      "...kbqbcdbqrqqcbk...",
      "..kbqcqbqkacrqccbk..",
      ".kbqqqbkaabakkqrcbk.",
      ".kbcbqkadwwwwakqrck.",
      ".kacbqkcdxxxyxkbqbk.",
      ".kabqkacdwddwwxkbak.",
      ".kaabkaakkakwkkakk..",
      ".kbasrkaskkawaskak..",
      ".kbasrbkabawxkabwk..",
      ".kbarbbccbdxxddwwk..",
      ".kabkqqqllldddvxqk..",
      ".kabnflqhflflfhlfk..",
      "..kaqlflqlfqlllqlk..",
      "..kkqnqflqflqflqk...",
      "...klnqnqllflqqk....",
      "...knqllnnqqqnqk....",
      "...kknqqllnnqllk....",
      "....kknnnqqqqkk.....",
    ],
  ];
  const headRuns = heads6.map((art) =>
    art.flatMap((row, y) => {
      const runs = [];
      for (let i = 0; i < row.length;) {
        let end = i + 1;
        while (row[end] === row[i]) end++;
        if (colours6[row[i]]) runs.push([i - 10, y, end - i, 1, colours6[row[i]]]);
        i = end;
      }
      return runs;
    }),
  );
  function portrait6(i, t, swing) {
    const b = box,
      k = colours6.k;
    ctx.save();
    ctx.translate(i === 0 ? 2 : 3, [-43, -44, -42][i]);
    const trail = (x, y, n, angle, seed) => {
      for (let j = 0; j < n; j++) {
        const d = j / n;
        const u = Math.round(x + angle * d + Math.sin(d * 3 + seed + t * 4) * d * 1.6);
        b(u - 1, y + j, 3, 1, k);
        b(u, y + j, 1, 1, j < 4 ? "#6a6056" : "#413b38");
      }
    };
    if (i === 1) {
      for (const [x, y, n, dx] of [
        [-5, 1, 21, -8],
        [-8, 4, 19, -3],
        [7, 4, 18, 4],
        [8, 6, 14, 1],
      ])
        trail(x, y, n, dx, x);
    }
    if (i === 0) {
      trail(-8, 7, 11, -7, 4);
      trail(-8, 8, 12, -4, 1);
    }
    for (const run of headRuns[i]) b(...run);
    if (i === 1) {
      trail(-4, 1, 19, -6, 2);
      trail(-7, 4, 18, -1, 1);
      trail(6, 2, 17, 3, 4);
      b(-3, 1, 2, 1, "#cacaac");
      b(-2, 2, 1, 2, k);
    }
    if (i === 0) {
      const py = 16 + Math.round(0.7 * swing);
      for (let j = 0; j <= 9; j++) b(6 + j, 15 + Math.round(((py - 15) * j) / 9), 1, 2, "#20171b");
      b(14, py - 4, 6, 6, k);
      b(15, py - 3, 4, 4, "#814433");
      b(15, py - 3, 1, 3, "#da8850");
      b(14, py - 4, 6, 1, "#b67c53");
      b(16, py - 4, 2, 1, "#ffb755");
      for (let j = 0; j < 6; j++) {
        const f = (t * 0.47 + j / 6) % 1;
        b(
          16 + 3 * Math.sin(f * 6) - f * 6,
          py - 6 - f * 15,
          1 + f * 2,
          2,
          f < 0.52 ? "#f8e6d3ac" : "#f8e6d354",
        );
      }
    }
    ctx.restore();
  }

  const fabrics = [
    ["#26232a", "#414339", "#646646", "#a6a074", "#d5d49a", "#e88348"],
    ["#26242a", "#55553e", "#8b8b56", "#b2b178", "#d9ce8d", "#ffad54"],
    ["#2b2729", "#524938", "#736440", "#ac9665", "#ffca7e", "#72c9bf"],
  ];
  function dress6(i, t, swing) {
    const [dark, mid, base, hi, lit] = fabrics[i],
      b = box,
      p = poly,
      k = "#13131f";
    const W = [12, 13, 10][i];
    const leather = i === 2 ? "#966b3e" : mid;
    const px = -W - (i === 2 ? 7 : 2);
    b(px, -20, W + 5, 18, k);
    b(px + 1, -19, 7, 15, leather);
    b(px + 1, -19, 7, 2, hi);
    b(px + 1, -12, 7, 2, dark);
    if (i === 2) {
      b(-17, -25, 7, 16, k);
      b(-16, -24, 5, 14, "#a4733e");
      b(-15, -24, 4, 2, "#ceb077");
      b(-17, -17, 2, 10, mid);
      b(-13, -20, 1, 13, dark);
      for (let j = 0; j < 21; j++) b(-13 + Math.floor(j / 6), -39 + j, 1, 1, k);
      b(-13, -40, 1, 2, hi);
    }
    if (i === 1) {
      b(-12, -38, 1, 21, k);
      b(-12, -38, 1, 3, hi);
    }
    p(
      [
        [-W, 0],
        [-W, -18],
        [-7, -24],
        [6, -24],
        [W + 1, -18],
        [W, 0],
        [6, 3],
        [-7, 3],
      ],
      k,
    );
    b(-W + 1, -18, 2 * W - 1, 17, leather);
    b(-W + 4, -21, W * 2 - 7, 8, base);
    b(-7, -23, 14, 2, hi);
    for (let j = 0; j < 4; j++) {
      b(-6, -18 + j * 2, 15, 1, dark);
      b(1, -18 + j * 2, 2, 1, base);
    }
    b(-10, -2, 21, 3, k);
    b(-8, -2, 15, 1, "#755737");
    b(4, -2, 4, 2, hi);
    for (let j = 0; j < 4; j++) {
      let x = -6 + 4 * j;
      b(x, -10, 5, 8, k);
      b(x + 1, -9, 3, 6, leather);
      b(x + 1, -9, 3, 2, i === 2 ? "#af8350" : base);
      b(x + 1, -8, 2, 1, hi);
      b(x + 2, -6, 1, 2, dark);
    }
    b(-W, -5, 6, 10, k);
    b(-W + 1, -4, 4, 8, base);
    b(-W + 1, -4, 4, 2, hi);
    if (i === 2) {
      b(-4, -2, 11, 5, "#292523");
      b(-3, -1, 9, 2, "#95835c");
      for (let j = 0; j < 3; j++) {
        const n = Math.round(Math.sin(t * 5 + j * 0.33) * 1.5);
        b(3 + j * 2 + n, 2, 1, 6, "#a44359");
        b(3 + j * 2 + n, 2, 1, 2, "#fd93a0");
      }
    }
    if (i === 1) {
      b(-9, -4, 3, 4, "#aaa878");
      b(-5, -6, 2, 3, base);
      b(10, -10, 3, 8, "#525e4c");
      b(10, -10, 3, 2, hi);
      b(11, -6, 2, 1, lit);
    }
    for (const x of [-7, 8]) {
      b(x, -22, 4, 12, mid);
      b(x + 1, -22, 3, 9, hi);
      b(x, -19, 4, 2, dark);
      b(x + 1, -22, 2, 1, lit);
    }
    ctx.save();
    ctx.translate(4 + Math.round(0.8 * swing), 1);
    portrait6(i, t, swing);
    ctx.restore();
    const sy = -13 + Math.round(1.8 * swing),
      slope = [0.46, 0.17, 0.54][i];
    const elbowX = equipped ? -9 + Math.round(1.5 * swing) : Math.round(swing * 8) - 6;
    const palmX = equipped ? 5 + Math.round(swing * 2) : elbowX + Math.round(swing * 5) + 9;
    const palmY = equipped ? sy + 2 : Math.round(-7 - 8 * swing);
    if (equipped) {
      carried(4, sy, slope, ["#7c815c", "#a5a57a", "#b48a5c"][i]);
      b(16, sy + Math.round(12 * slope), 5, 4, k);
      b(17, sy + Math.round(12 * slope), 3, 2, i === 0 ? "#cbc6ad" : "#d99b72");
      if (!i) {
        b(9, sy + 4, 8, 6, k);
        b(10, sy + 5, 6, 4, "#79644b");
        b(11, sy + 5, 1, 4, hi);
        b(14, sy + 5, 1, 4, hi);
      }
    }
    function limb(x1, y1, x2, y2, size, back) {
      const samples = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1));
      for (let j = 0; j <= samples; j++) {
        const f = j / samples,
          x = Math.round(x1 + (x2 - x1) * f),
          y = Math.round(y1 + (y2 - y1) * f);
        const R = size + (back ? 1 : 0);
        const shade = back ? k : i === 2 ? "#595151" : i === 0 && size === 2 ? "#be8061" : base;
        b(x - R, y - R, 2 * R + 1, 2 * R + 1, shade);
        if (!back) {
          if (i === 2) {
            const red = "#ab5440",
              line = "#cda37f";
            if (size === 3) {
              b(x - R, y - R, 2 * R + 1, 1, j % 6 < 3 ? red : j % 6 === 3 ? line : "#5b5550");
            } else if (j % 6 < 3) b(x + R, y - R, 1, 2 * R + 1, j % 6 === 2 ? line : red);
          } else if (size === 2) {
            b(x, y - 2, 1, 1, "#f8bc87");
            if (j % 4 === 0) b(x, y, 1, 2, "#825548");
          }
        }
      }
    }
    for (const pass of [true, false]) {
      limb(-8, -18, elbowX, -7, 3, pass);
      limb(elbowX, -6, palmX, palmY, 2, pass);
    }
    if (i !== 2) {
      b(-11, -21, 6, 2, hi);
      b(-9, -21, 3, 1, lit);
      b(-10, -18, 4, 3, mid);
      b(-10, -17, 2, 1, base);
      b(-7, -14, 2, 2, hi);
      b(-12, -13, 6, 1, dark);
    } else {
      b(-10, -21, 6, 2, "#ad5340");
      b(-10, -19, 6, 1, "#d4ad8e");
      b(elbowX - 3, -13, 7, 2, "#b45640");
      b(elbowX - 3, -11, 7, 1, "#edc399");
    }
    if (i === 2) {
      b(-10, -19, 5, 1, "#e7ccaa");
      b(-10, -16, 6, 1, "#3b3438");
      b(-10, -15, 6, 1, "#ac6451");
      b(-10, -14, 6, 1, "#dc9c78");
      b(-10, -12, 6, 1, "#947b67");
      b(-10, -10, 5, 1, "#3c3738");
    } else {
      b(-9, -16, 2, 1, hi);
      b(-11, -15, 2, 1, base);
      b(-10, -12, 3, 1, mid);
      b(-6, -19, 2, 3, mid);
      b(-11, -20, 2, 1, lit);
    }
    const length = Math.max(1, palmX - elbowX);
    if (equipped) {
      for (let j = 0; j < length; j++) {
        const fy = Math.round(-6 + ((palmY + 6) * j) / length),
          cx = elbowX + j;
        if (i === 2) {
          const c = ["#433b3c", "#964331", "#af5843", "#e0a07b", "#ad9580", "#555151", "#4b4849"][j % 7];
          b(cx, fy - 2, 1, 5, c);
          b(cx, fy + 2, 1, 1, "#362d3766");
        } else {
          b(cx, fy - 2, 1, 5, i === 0 ? "#af7456" : "#b89c73");
          b(cx, fy - 2, 1, 1, i === 0 ? "#e59e72" : "#e7c696");
          b(cx, fy + 2, 1, 1, "#785445");
          if (j % 4 === 0 || j % 5 === 1) b(cx, fy + (j % 3) - 1, 1, 2, i === 0 ? "#794944" : "#88775b");
          if (j === length - 2) b(cx, fy - 2, 1, 5, k);
        }
      }
      b(elbowX - 2, -7, 3, 1, i === 2 ? "#b4775e" : "#cfa075");
      if (i === 1) {
        b(-1, palmY - 1, 4, 4, k);
        b(0, palmY, 2, 2, "#847558");
        b(0, palmY, 2, 1, "#bbddcd");
        b(3, -21, 6, 1, mid);
        b(8, -21, 2, 2, base);
      }
    }
    b(palmX - 2, palmY - 2, 6, 5, k);
    if (i === 0) {
      for (let j = 0; j < 3; j++) b(palmX - 1 + j * 2, palmY - 1, 1, 3, "#e1dec7");
    } else {
      b(palmX - 1, palmY - 1, 4, 3, "#b27450");
      b(palmX, palmY - 1, 3, 1, "#fbc490");
      b(palmX - 5, palmY - 1, 3, 4, k);
      b(palmX - 4, palmY, 1, 1, "#a1c0c3");
    }
  }

  const equipped = true;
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

  const strideLengths = [76, 80, 74],
    strideStarts = [0.21, 0.56, 0.05];
  function footPatrol(t, travel) {
    const b = box,
      p = poly,
      k = "#101320";
    function run(i) {
      const [dark, mid, base, hi] = fabrics[i];
      const stride = strideLengths[i],
        phase = (travel / stride + strideStarts[i]) % 1;
      const beat = phase * 2 * Math.PI;
      const swing = -Math.cos(beat - 0.4);
      const bounce = 0.5 - 0.5 * Math.cos((phase - 0.15) * Math.PI * 4);
      const hip = -23 - Math.round(4 * bounce);
      const spacing = Math.min(75, Math.floor(w * 0.263));
      ctx.save();
      ctx.translate((i - 1) * spacing + [0, -2, 2][i], [0, 2, -3][i]);
      b(-17, -1, 36, 3, "#1512227a");
      b(-10, 0, 24, 2, bounce > 0.77 ? "#16142272" : "#161422b0");
      function leg(q, near) {
        // Grounded for 30% of a stride. A short flight separates footfalls.
        const half = stride * 0.15;
        let x, y, tilt;
        if (q < 0.3) {
          x = half - stride * q;
          y = -3;
          tilt = 0;
        } else {
          const keys = [
            [0.3, -half, -3, 0],
            [0.39, -17, -8, 0.5],
            [0.49, -19, -16, 1],
            [0.57, -15, -20, 1],
            [0.67, -6, -17, 0.75],
            [0.76, 5, -15, 0.4],
            [0.85, 15, -11, 0],
            [0.93, 16, -6, -0.18],
            [1, half, -3, 0],
          ];
          const n = keys.findIndex((v) => q < v[0]),
            a = keys[n - 1],
            z = keys[n];
          const s = (q - a[0]) / (z[0] - a[0]);
          const ix = (j) => a[j] + s * (z[j] - a[j]);
          x = ix(1);
          y = ix(2);
          tilt = ix(3);
        }
        x = Math.round(x);
        y = Math.round(y);
        const dx = x,
          dy = y - hip;
        const bend = Math.sqrt(Math.max(0, 13.8 ** 2 - (dx * dx + dy * dy) / 4)) / Math.hypot(dx, dy);
        const X = Math.round(dx * 0.5 + dy * bend),
          Y = Math.round(hip + dy * 0.5 - dx * bend);
        function segment(x0, y0, x1, y1, r0, r1, color) {
          const len = Math.max(0.1, Math.hypot(x1 - x0, y1 - y0));
          const u = (y1 - y0) / len,
            v = (x0 - x1) / len;
          p(
            [
              [x0 - u * r0, y0 - v * r0],
              [x1 - u * r1, y1 - v * r1],
              [x1 + u * r1, y1 + v * r1],
              [x0 + u * r0, y0 + v * r0],
            ],
            color,
          );
        }
        for (const outer of [1, 0]) {
          segment(0, hip - 1, X, Y, 5 + outer, 3.8 + outer, outer ? k : near ? mid : dark);
          b(X - 3 - outer, Y - 3 - outer, 7 + 2 * outer, 7 + 2 * outer, outer ? k : near ? mid : dark);
          segment(X, Y, x, y, 3.6 + outer, 2.4 + outer, outer ? k : near ? mid : dark);
        }
        if (near) {
          segment(1, hip, X + 1, Y - 1, 2.5, 1.9, base);
          const cx = Math.round(X * 0.55),
            cy = Math.round((hip + Y) * 0.5);
          b(cx - 4, cy - 2, 6, 5, dark);
          b(cx - 3, cy - 2, 5, 4, base);
          b(cx - 3, cy - 2, 4, 1, hi);
          b(cx - 2, cy, 2, 1, mid);
          b(X - 1, Y - 2, 5, 5, dark);
          b(X, Y - 2, 4, 3, base);
          b(X + 1, Y - 2, 3, 1, hi);
          const sx = Math.round((X + x) / 2),
            sy = Math.round((Y + y) / 2);
          b(sx - 2, sy, 4, 2, dark);
          b(sx, sy - 1, 2, 1, base);
        } else {
          b(X, Y - 2, 3, 3, mid);
          b(X + 1, Y - 1, 2, 1, base);
        }
        const tipX = x + Math.round(6 - tilt * 4),
          tipY = y + Math.round(tilt * 4);
        b(x - 3, y - 2, 6, 5, k);
        b(x - 2, y - 2, 4, 2, near ? "#805b43" : "#483a39");
        segment(x, y + 1, tipX, tipY + 1, 2, 1.5, k);
        b(tipX - 2, tipY, 2, 1, near ? "#aa8054" : "#644538");
      }
      leg((phase + 0.5) % 1, false);
      const far = equipped ? 7 : Math.round(-swing * 10);
      p(
        [
          [2, hip - 16],
          [9, hip - 17],
          [10 + far, hip - 7],
          [16 + far, hip - 4],
          [13 + far, hip],
          [5 + far, hip - 3],
        ],
        dark,
      );
      b(13 + far, hip - 4, 5, 3, k);
      leg(phase, true);
      // The torso leans into the run, with the head kept level.
      ctx.translate(3, hip);
      dress6(i, t, swing);
      ctx.restore();
    }
    run(2);
    run(0);
    run(1);
  }

  const roster = [
    { name: "Czołg", draw: tank, duration: 9, margin: 76, exhaust: [-57, -19], muzzle: [71, -34], lamp: [52, -22] },
    { name: "Samolot wojskowy", draw: jet, duration: 6, margin: 55, altitude: 0.115 },
    { name: "Rakieta", draw: rocket, duration: 4, margin: 42, altitude: 0.115 },
    { name: "BTR", draw: carrier, duration: 8, margin: 56, exhaust: [-52, -17], muzzle: [25, -34], burst: 4, lamp: [49, -20] },
    { name: "Samolot", draw: smallPlane, duration: 7, margin: 38, altitude: 0.115 },
    { name: "Goons", draw: footPatrol, duration: 7, margin: 117 },
    ...additionalVehicles(helicopter, truck, articulated, eagle, propPlane),
  ];
  // Heights share the same scene units as the 68–70 px patrol.
  const scales = new Map([
    [tank, 2.0],
    [carrier, 2.08],
    [truck, 2.32],
    [articulated, 2.21],
    [eagle, 2.08],
    [jet, 1.66],
    [smallPlane, 1.54],
    [rocket, 1.25],
    [propPlane, 1.88],
    [helicopter, 1.24],
    [footPatrol, 1],
  ]);
  function scaleFor(unit) {
    return scales.get(unit.draw) ?? 1;
  }
  const between = (min, max) => min + Math.random() * (max - min);
  let remaining = [],
    current,
    passStart = 0,
    shotTime = Infinity;
  function nextUnit() {
    if (!remaining.length) remaining = roster.slice();
    // On refill the previous unit remains available after this first draw.
    const choices = remaining.filter((unit) => unit !== current);
    current = !current ? roster[5] : choices[Math.floor(Math.random() * choices.length)];
    remaining.splice(remaining.indexOf(current), 1);
    shotTime = current.muzzle ? current.duration * between(0.32, 0.55) : Infinity;
  }
  nextUnit();
  // The patrol runs into view while the opening is still bringing up the light.
  passStart = -current.duration * (preference.matches ? 0.485 : 0.2);
  shotTime = Infinity;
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
      for (let j = 4; j >= 1; j--) {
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

  function exhaustTrail([pipeX, pipeY], age, speed) {
    const interval = 0.17,
      lifetime = 1.25;
    const newest = Math.floor(age / interval);
    const oldest = Math.max(0, Math.ceil((age - lifetime) / interval));
    ctx.save();
    for (let i = oldest; i <= newest; i++) {
      const seconds = age - i * interval,
        fade = seconds / lifetime;
      const sway = Math.sin(i * 2.4);
      const x = pipeX - seconds * (speed * 0.78 + 5 + sway * 2);
      const y = pipeY - seconds * (8 + sway * 3) - 4 * fade * fade;
      const radius = 1.5 + fade * 4;
      ctx.globalAlpha = 0.7 * (1 - fade);
      fireball(x, y, radius, "#565559");
      fireball(x - radius * 0.4, y - radius * 0.5, radius * 0.8, "#b3a79b");
    }
    ctx.restore();
    box(pipeX, pipeY - 1, 5, 3, "#454747");
  }
  function gunshot([tipX, tipY], age, speed) {
    if (age < 0 || age > 0.85) return;
    ctx.save();
    ctx.translate(Math.round(tipX * zoom), Math.round(tipY * zoom));
    if (age < 0.13) {
      const size = 1 - age / 0.13;
      ctx.scale(size, size);
      poly(
        [
          [0, 0],
          [6, -4],
          [9, -2],
          [20, -3],
          [15, 0],
          [22, 2],
          [9, 2],
          [7, 4],
          [3, 1],
        ],
        "#ffad62",
      );
      poly(
        [
          [0, 0],
          [7, -2],
          [15, 0],
          [6, 2],
        ],
        "#fff1bb",
      );
    } else {
      const fade = (age - 0.13) / 0.72;
      ctx.globalAlpha = 0.6 * (1 - fade);
      for (let i = 0; i < 4; i++) {
        const x = 4 + i * 2 + age * (i * 4 - speed * 0.8);
        const y = -age * (6 + i * 2) + Math.sin(i * 2) * 2;
        fireball(x, y, 1.6 + fade * 3, "#c2b8a9");
      }
    }
    ctx.restore();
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
    const names = [
      "engine0",
      "jet",
      "flyby",
      "engine1",
      "plane",
      null,
      "rotor",
      "prop",
      "engine2",
      "engine3",
      "engine4",
    ];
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
      previousSize = 0,
      steps = [null, null, null],
      lastTravel = -100,
      which = -1;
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
      sceneSession?.setItem("scene.sound", String(on));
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
        sceneSession?.removeItem("scene.sound");
        sync();
        ui(true);
      }
    }
    button.onclick = () => {
      if (!wanted && +level.value === 0) {
        level.value = "45";
        sceneSession?.setItem("scene.volume", level.value);
      }
      setEnabled(!wanted);
    };
    level.oninput = () => {
      sceneSession?.setItem("scene.volume", level.value);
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
    function engine(unit, pan, proximity) {
      const name = names[unit];
      if (!name) return;
      const fly = current.altitude != null;
      const level = (fly ? 0.39 : 0.35) * proximity;
      if (!motor) motor = play(name, 0, pan, 1, 6800, true);
      if (!motor) return;
      target(motor.amp.gain, level, 0.1);
      target(motor.lr.pan, pan, 0.063);
      target(
        motor.node.playbackRate,
        1 - (fly ? 0.12 : 0.066) * Math.tanh(pan * 3) + 0.011 * Math.sin(elapsed * 3),
        0.09,
      );
      target(motor.low.frequency, 700 + proximity * (fly ? 7200 : 4700), 0.11);
    }
    function frame(x, travel, age) {
      if (!live) return;
      const unit = roster.indexOf(current);
      const fresh = pass !== passStart || previousSize !== w || which !== unit;
      if (fresh) {
        pass = passStart;
        which = unit;
        previousSize = w;
        steps.fill(null);
        stop(motor, 0.047);
        motor = null;
      }
      const pan = clamp(((2 * x) / w - 1) * 0.92);
      const edge = Math.max(
        0,
        Math.min(
          1,
          (x + current.margin * scaleFor(current)) / (w * 0.21 + current.margin * scaleFor(current)),
          (w - x + current.margin * scaleFor(current)) / (w * 0.21 + current.margin * scaleFor(current)),
        ),
      );
      const near = edge * (1 - 0.38 * pan * pan);
      engine(unit, pan, near);
      if (unit === 5) {
        for (let i = 0; i < 3; i++) {
          const idx = Math.floor(2 * (travel / strideLengths[i] + strideStarts[i]));
          const spot = x + (i - 1) * Math.min(75, Math.floor(w * 0.263)) + [0, -2, 2][i];
          const distance = Math.max(0, Math.min(1, (spot + 24) / 100, (w - spot + 24) / 100));
          if (steps[i] !== null && idx > steps[i] && travel - lastTravel < 18 && distance > 0) {
            play(
              "boot" + ((idx + i) % 4),
              [0.25, 0.31, 0.215][i] * distance,
              clamp(((2 * spot) / w - 1) * 0.88),
              [0.94, 0.83, 1.05][i] * rnd(0.95, 1.06),
              5500,
            );
          }
          steps[i] = idx;
        }
        lastTravel = travel;
      }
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
      if (!fresh && current.muzzle) {
        for (let n = 0; n < (current.burst ?? 1); n++) {
          if (crossed(passStart + shotTime + n * 0.26))
            play("crack", 0.43 * near, pan, rnd(0.79, 1.03), 7400);
        }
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
    level.value = sceneSession?.getItem("scene.volume") ?? level.value;
    if (!preference.matches && sceneSession?.getItem("scene.sound") === "true") setEnabled(true);
    else ui();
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
    squadron = null;
  let trauma = 0,
    flash = 0,
    night = 0,
    lastElapsed = 0,
    nextFlare = 0,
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
        const x0 = x - 40 - k * 15;
        if (x0 < -20 || x0 > w) continue;
        ctx.globalAlpha = 0.5 * fade * (1 - k / 34) ** 1.4;
        const wide = 1 + Math.floor(k / 9);
        box(x0, y - 1 - Math.floor(wide / 2), 15, wide, "#ffe9d2");
        box(x0, y + 5 + Math.floor(wide / 2), 15, 1, "#f2b99a");
      }
      ctx.globalAlpha = 1;
      if (x > w + 80) continue;
      ctx.save();
      ctx.translate(Math.round(x), y);
      jet();
      ctx.restore();
      onGlow(() => {
        const flame = 9 + (Math.floor(elapsed * 40 + back) % 4) * 3;
        ctx.save();
        ctx.translate(Math.round(x), y);
        box(-44 - flame, 0, flame, 3, "#ff7a32");
        box(-44 - flame * 0.6, 1, flame * 0.6, 1, "#fff0c0");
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
    if (current.altitude == null) return null;
    const scale = scaleFor(current),
      margin = Math.ceil(current.margin * scale);
    const x = -margin + (w + 2 * margin) * ((elapsed - passStart) / current.duration);
    return x > -20 && x < w + 20 ? { x, y: flightLevel(scale) } : null;
  }
  function flightLevel(scale) {
    return Math.max(current === roster[6] ? 36 : Math.ceil(22 * scale), Math.round(h * 0.095));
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

  function drawFlares() {
    for (const flare of flares) {
      const age = elapsed - flare.born;
      if (age < 1) {
        const y = mix(h * 0.7, flare.y, 1 - (1 - age) ** 2);
        for (let j = 0; j < 16; j++) {
          ctx.globalAlpha = 1 - j / 16;
          box(flare.x + Math.sin(j * 0.7 + age * 20) * 0.7, y + j * 2, 1, 2, j < 4 ? "#fff3cf" : "#ff9f5a");
        }
        ctx.globalAlpha = 1;
        light(flare.x, y, 44, LAMP, 0.8);
        continue;
      }
      const burn = age - 1,
        x = flare.x + Math.sin(burn * 0.9 + flare.x) * 9 + burn * 2.2,
        y = flare.y + burn * 8.5;
      const power = Math.min(1, burn * 5) * smooth((9 - burn) / 2) * (0.86 + 0.14 * Math.sin(burn * 31) * Math.sin(burn * 17));
      flare.now = { x, y, power };
      for (let j = 0; j < 9; j++) {
        ctx.globalAlpha = 0.24 * power * (1 - j / 9);
        fireball(x - j * 1.6 + Math.sin(burn * 2 + j) * 2, y - 6 - j * 5, 1.5 + j * 0.6, "#e8dccd");
      }
      ctx.globalAlpha = Math.min(1, power);
      // Parachute, lines and the burning charge.
      poly([[x - 6, y - 12], [x - 3, y - 16], [x + 3, y - 16], [x + 6, y - 12]], "#f4e6d2");
      for (const side of [-5, 5]) for (let j = 0; j < 9; j += 2) box(x + side * (1 - j / 9), y - 11 + j, 1, 1, "#c9b7a8");
      fireball(x, y, 2.4, "#fffbe6");
      ctx.globalAlpha = 1;
      light(x, y, 215, WHITE, 1.25 * power);
    }
  }
  function headlights(x, y, scale, plane) {
    const dark = smooth((night - 0.3) * 2);
    if (!current.lamp || dark < 0.02) return;
    const [lx, ly] = [x + current.lamp[0] * scale, y + current.lamp[1] * scale];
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
    for (const shell of shells) {
      if (!crossed(shell.born + shell.fall)) continue;
      if (!shell.called) continue;
      shake(shell.air ? 0.26 : 0.46);
      flash = Math.max(flash, 0.7);
      shock(shell.x, shell.y - 5, shell.air ? 7 : 9, "front");
      const [dx, dy] = place("front");
      scatter(shell.x + dx, shell.y + dy - 4, 26, 190, "#ff9d4a", shell.air ? Math.PI * 2 : 2.7);
      sounds.hit("boom", shell.air ? 0.4 : 0.62, shell.x, shell.air ? 1.35 : 1);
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

    // The night belongs to searchlights, flares and flak.
    const target = aircraft();
    for (const beam of beams) {
      const idle = -Math.PI / 2 + 0.62 * Math.sin(elapsed * beam.rate + beam.phase);
      const aim = target ? Math.atan2(target.y - h * 0.62, target.x - w * beam.x) : idle;
      beam.angle += (aim - beam.angle) * (1 - Math.exp(-dt * (target ? 3.4 : 1.6)));
    }
    if (night > 0.75 && running() > OPENING) {
      if (elapsed > nextFlare) {
        nextFlare = elapsed + between(5, 8);
        flares.push({ x: w * between(0.1, 0.82), y: h * between(0.13, 0.26), born: elapsed });
        sounds.hit("rush", 0.08, w / 2, 0.7);
      }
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

  function draw() {
    if (elapsed - passStart >= current.duration + 0.35) {
      passStart = elapsed;
      nextUnit();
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

    const age = elapsed - passStart;
    const progress = age / current.duration;
    const spriteScale = scaleFor(current);
    const margin = Math.ceil(current.margin * spriteScale);
    const x = -margin + (w + 2 * margin) * progress;
    const y = current.altitude ? flightLevel(spriteScale) : ground;
    const plane = current.altitude ? "sky" : "front";
    ctx.save();
    if (!current.altitude) ctx.translate(...place("front"));
    ctx.translate(snap(x), snap(y));
    zoom = spriteScale;
    const speed = (w + 2 * margin) / (spriteScale * current.duration);
    if (current.exhaust) exhaustTrail(current.exhaust, age, speed);
    current.draw(elapsed, x + margin);
    // Lit windows must not shine through whoever is passing in front of them.
    glowCtx.save();
    glowCtx.setTransform(ctx.getTransform());
    glowCtx.globalCompositeOperation = "destination-out";
    onGlow(() => current.draw(elapsed, x + margin));
    glowCtx.restore();
    sounds.frame(x, x + margin, age);
    if (current.muzzle) {
      for (let i = 0; i < (current.burst ?? 1); i++) {
        const since = age - shotTime - i * 0.26;
        gunshot(current.muzzle, since, speed);
        if (since >= 0 && since < 0.16) {
          const [tipX, tipY] = current.muzzle;
          light(x + (tipX + 8) * spriteScale, y + tipY * spriteScale, 130, LAMP, 2.2 * (1 - since / 0.16), plane);
        }
      }
    }
    ctx.restore();
    zoom = 1;
    headlights(x, y, spriteScale, plane);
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
      drawFlares();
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
    const oldProgress = (elapsed - passStart) / current.duration;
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
    roster[5].duration = (w + 2 * roster[5].margin) / 119;
    passStart = elapsed - oldProgress * current.duration;
    canvas.width = glowCanvas.width = w * detail;
    canvas.height = glowCanvas.height = h * detail;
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
