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
  let sky, sun, clouds, hills, townBack, townFront, field, bunkerArt, roofLine, w, h, ground;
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
    // Houses reach all the way down into the rubble in front of them.
    const bottom = H(0.735);
    townBack = layer(() => {});
    townFront = layer(() => {});
    field = layer(() => {});
    windows = [];
    // Two distant rows of houses. Only their places are decided here, horizon.paint() draws them.
    const rows = [[], []];
    const cells = (from, to, step) => Math.max(0, Math.ceil((to - from) / step));
    rows.forEach((row, depth) => {
      for (let x = -5; x < w; ) {
        const width = Math.floor(8 + depth * 7 + r() * (9 + depth * 8));
        const roof = H(0.454 + 0.065 * depth + r() * 0.061 + 0.014 * Math.sin(x * 0.021));
        row.push({ x, width, roof });
        // Skips ahead in the noise. Without it every house in the city would change its size.
        const floors = cells(roof + 3, Math.min(roof + 43, bottom - 4), 5 + depth);
        for (let n = floors * cells(x + 2, x + width - depth - 1, 4 + depth); n > 0; n--) r();
        x += width - Math.floor(2 * r());
      }
    });
    horizon.paint({
      canvas: townBack,
      hills,
      brush,
      far: rows[0],
      mid: rows[1],
      windows,
      bottom,
      w,
      h,
      sunX: sx,
      church: { x: Math.floor(w * 0.695), y: H(w < h ? 0.47 : 0.447) },
      tower: { x: Math.floor(w * 0.92), y: H(0.44) },
    });
    // The street row, with two houses on fire.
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
    const street = townFront.getContext("2d");
    town.row({ ctx: street, ...brush(street), blocks, windows, burnSites, bottom, w, h, sunX: sx });
    windows = horizon.douse(townBack, windows, burnSites);
    outskirts.paint({ ctx: field.getContext("2d"), brush, w, h, ground, sunX: sx });
  }


  // ---- Who passes by ----
  // Models live in modele/. Each one knows its own way across the scene, its lights, hits and sounds.
  const { units: planesAndRockets, paintBody } = createAircraft();
  const { rig, ...patrol } = createPatrol();
  const units = { ...createVehicles(), ...planesAndRockets, ...patrol };
  // ---- Where they pass ----
  // Scenery lives in sceneria/: from the far hills, through the city and the field, down to the bunker.
  const horizon = createSkyline(noise),
    town = createTown(noise),
    outskirts = createField(noise),
    bunker = createBunker({ brush, noise, rig });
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
      "generator",
      "radio",
      "lamp",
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
      genset = null,
      receiver = null,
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
      motor = genset = receiver = null;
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
    const side = (x) => clamp(((2 * x) / w - 1) * 0.92);
    // Life below the road: a generator that chokes with every power cut, a radio and lamps coming back.
    function bunkerNoise({ generator, run, radio, clicks, cut }) {
      if (!live) return;
      if (generator !== undefined) {
        genset ??= play("generator", 0, side(generator), 1, 1500, true);
        if (genset) {
          target(genset.amp.gain, 0.085 * run, 0.07);
          target(genset.node.playbackRate, 0.4 + 0.6 * run, 0.09);
          target(genset.lr.pan, side(generator), 0.06);
        }
      }
      if (radio !== undefined) {
        receiver ??= play("radio", 0, side(radio), 1, 5200, true);
        if (receiver) {
          target(receiver.amp.gain, 0.04, 0.2);
          target(receiver.lr.pan, side(radio), 0.06);
        }
      }
      if (cut) play("lamp", 0.2, 0, 0.5, 1900);
      for (const { x, tube } of clicks) play("lamp", tube ? 0.075 : 0.06, side(x), (tube ? 1.25 : 0.95) * rnd(0.93, 1.07));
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
    return { frame, sync, hit, bunker: bunkerNoise };
  }
  const sounds = soundScene();

  // ---- Camera, light and time of day ----
  const clamp01 = (n) => Math.max(0, Math.min(1, n));
  const smooth = (n) => clamp01(n) ** 2 * (3 - 2 * clamp01(n));
  const mix = (a, b, f) => a + (b - a) * f;
  // The bunker and the road above it stand still. The further away a layer is, the more it follows the mouse.
  // Sideways, up and down, and how far it rises when the opening starts.
  const planes = {
    sky: [0.5, 0, 0.05],
    clouds: [0.42, 0.2, 0.16],
    hills: [0.32, 0.2, 0.26],
    back: [0.2, 0.15, 0.45],
    front: [0, 0, 0.8],
    near: [0, 0, 0.8],
  };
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

  function place(plane) {
    const [across, along, rise] = planes[plane];
    return [snap(camera.x * across), snap(camera.y * along + camera.lift * rise)];
  }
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
    bunker.jolt(amount, elapsed);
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
    // Nothing gets through to the bunker: the shell lands on the road above it.
    y = Math.min(y - dy, ground - 6);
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

  function drawBunker() {
    const supply = bunker.step({ t: elapsed, night, flash });
    drawLayer(bunkerArt, "near");
    onPlane("near", () => {
      bunker.live({ ctx, ball: fireball, t: elapsed, trauma });
      bunker.shade(ctx);
      bunker.emit({ ctx, t: elapsed });
    });
    onGlow(() => {
      cover(bunkerArt, "near");
      ctx.globalAlpha = 1;
      onPlane("near", () => bunker.emit({ ctx, t: elapsed, bloom: true }));
    });
    for (const { x, y, radius, tint, power } of bunker.outside({ night })) light(x, y, radius, tint, power, "near");
    sounds.bunker(supply);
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
    onPlane("back", () => horizon.live({ ctx, ball: fireball, t: elapsed }));
    onGlow(() => onPlane("back", () => horizon.glow({ ctx, t: elapsed, night })));
    onPlane("front", () => blasts(1, "front"));
    drawLayer(townFront, "front");
    onPlane("front", () => town.live({ ctx, ball: fireball, t: elapsed }));
    atmosphere();
    onPlane("front", distantFire);
    skyTracers("middle");
    onGlow(() => cover(field, "front"));
    drawLayer(field, "front");
    onPlane("front", () => outskirts.live({ ctx, box, ball: fireball, t: elapsed, trauma }));
    drawSquadron();
    onPlane("front", () => {
      blasts(2, "front");
      drawShells();
    });
    for (const { x, y, phase } of burnSites) {
      const flicker = 0.9 + 0.2 * Math.sin(elapsed * 9 + phase) * Math.sin(elapsed * 5.3 + phase);
      light(x, y - 4, 82, FIRE, flicker * mix(0.42, 1.15, night), "front");
    }

    drawUnit();
    drawBunker();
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
      roof: bunker.roof() + place("near")[1],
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
    bunkerArt = layer(() => {});
    bunker.paint({ ctx: bunkerArt.getContext("2d"), w, h, ground });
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
