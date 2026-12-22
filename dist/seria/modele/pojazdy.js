"use strict";
// Ground vehicles. Bodies are painted once into sprites; only wheels, tracks, suspension,
// aerials, cloth and dust change from frame to frame.
function createVehicles() {
  const { INK, RAMPS, clamp, mix, hash, sheet, blit, loop } = pixelArt;
  const { smooth, course, blob, trail } = motionArt;
  const { rect, layers } = partArt;

  // ---- Running gear ----
  const LIGHT = [0.5, -0.866];
  // Frames cover one repeat of the pattern, about one pixel of travel each.
  function wheelFrames(r, { rim = 0.62, lugs = 24, bolts = 8, material = "olive", solid = false } = {}) {
    const frames = [],
      turn = (Math.PI * 2) / bolts,
      count = Math.max(4, Math.round(r * turn));
    const metal = RAMPS[material],
      rubber = RAMPS.rubber,
      R = r * rim;
    for (let n = 0; n < count; n++) {
      const spin = (n / count) * turn;
      const s = sheet(-r - 2, -r - 2, r + 3, r + 3);
      for (let y = -r - 1; y <= r + 1; y++)
        for (let x = -r - 1; x <= r + 1; x++) {
          const d = Math.hypot(x, y),
            a = Math.atan2(y, x) - spin;
          const lit = d ? (x * LIGHT[0] + y * LIGHT[1]) / d : 0;
          const tooth = (((a / (Math.PI * 2)) * lugs) % 1 + 1) % 1;
          if (d > r + 0.35 || (!solid && d > r - 0.6 && tooth > 0.55)) continue;
          let color;
          if (d > r - 0.6) color = lit > 0.55 ? rubber[2] : INK;
          else if (d > r - 3.2 && !solid) color = rubber[clamp(Math.round(3 - lit * 1.7 + (tooth > 0.55 ? 1 : 0)), 1, 5)];
          else if (d > R + 0.4) {
            const bead = d < R + 1.7;
            color = rubber[clamp(Math.round((bead ? 4.4 : 2.9) - lit * (bead ? -1.2 : 1.5)), 1, 5)];
          } else {
            const f = d / R;
            if (f > 0.88) color = metal[clamp(Math.round(1.6 - lit * 1.5), 0, 4)];
            else if (f > 0.42) {
              // The dish is hollow, so its lit side is opposite the sun.
              color = metal[clamp(Math.round(3.1 + lit * 1.2), 1, 5)];
              const k = Math.round((a / (Math.PI * 2)) * bolts),
                b = (k / bolts) * Math.PI * 2 + spin;
              const far = Math.hypot(x - Math.cos(b) * R * 0.66, y - Math.sin(b) * R * 0.66);
              if (far < Math.max(0.75, R * 0.085)) color = metal[0];
              else if (far < Math.max(1.5, R * 0.17)) color = metal[5];
            } else if (f > 0.34) color = INK;
            else color = metal[clamp(Math.round(1.8 - lit * 1.6), 0, 4)];
          }
          s.put(x, y, color);
          if (y > r * 0.25 && hash(x, y, 5) < 0.3 && d < r - 1) s.put(x, y, "#8f6f62", 0.4);
        }
      frames.push(s.bake());
    }
    return { frames, step: (r * turn) / count, r };
  }
  // Links follow a closed path. Six frames move them by one link.
  const LINK = 6;
  function trackFrames(path, bounds, inner) {
    const frames = [];
    const legs = path.map((p, i) => {
      const q = path[(i + 1) % path.length];
      return { p, q, long: Math.hypot(q[0] - p[0], q[1] - p[1]) };
    });
    const total = legs.reduce((sum, leg) => sum + leg.long, 0),
      pitch = total / Math.round(total / LINK);
    for (let n = 0; n < LINK; n++) {
      const s = sheet(...bounds);
      if (inner) s.part(inner, "dark", { ink: false, top: 3, foot: 5, rim: false });
      let run = 0;
      for (const { p, q, long } of legs) {
        const ux = (q[0] - p[0]) / long,
          uy = (q[1] - p[1]) / long;
        for (let k = 0; k < long; k += 0.45)
          for (let o = -2.2; o <= 1.8; o += 0.45) {
            const phase = ((((run + k) / pitch + n / LINK) % 1) + 1) % 1;
            // Outer side of a path that runs clockwise on the screen.
            const x = p[0] + ux * k + uy * o,
              y = p[1] + uy * k - ux * o;
            if (o > 1 && phase > 0.6) continue;
            const up = -ux;
            const tone = o > 1 ? (phase < 0.2 ? 1 : 3) : phase > 0.82 ? 5 : o < -1.2 ? 4 : phase < 0.24 ? 1 : 2;
            s.put(Math.floor(x), Math.floor(y), RAMPS.steel[clamp(Math.round(tone + (up > 0.5 ? 0 : 0.8)), 0, 5)]);
          }
        run += long;
      }
      s.dust(-8, 2, 0.7);
      frames.push(s.bake());
    }
    return frames;
  }

  function roll(ctx, wheel, x, y, travel) {
    blit(ctx, wheel.frames[Math.floor(loop(travel / wheel.step, wheel.frames.length))], x, y);
  }
  // The ground is uneven. Every axle passes the same bump, one after another.
  const bump = (at) => (Math.sin(at * 0.043) + Math.sin(at * 0.097 + 2) + Math.sin(at * 0.021 + 1)) / 3;
  function shadow(ctx, xa, xb) {
    ctx.fillStyle = "#12101f66";
    ctx.fillRect(xa + 8, -3, xb - xa - 16, 1);
    ctx.fillRect(xa, -2, xb - xa, 4);
    ctx.fillRect(xa + 6, 2, xb - xa - 12, 1);
  }
  function aerial(ctx, x, y, long, t, bend = 1, tip = "#ffb765") {
    for (let j = 0; j < long; j++) {
      const f = j / long,
        sway = (-5 * f * f + Math.sin(t * 7 + x) * 1.6 * f * f + Math.sin(t * 17) * 0.6 * f) * bend;
      ctx.fillStyle = j < 5 ? "#4e4e5e" : INK;
      ctx.fillRect(Math.round(x + sway), Math.round(y - j), j < 5 ? 2 : 1, 1);
    }
    ctx.fillStyle = tip;
    ctx.fillRect(Math.round(x + (-5 + Math.sin(t * 7 + x) * 1.6 + Math.sin(t * 17) * 0.6) * bend), Math.round(y - long), 1, 2);
  }
  // Bodies rock by shearing whole columns, which keeps every pixel square. Positive slope lifts the nose.
  function rock(ctx, image, x, y, slope, pivot = 0) {
    const left = image.x + x,
      w = image.canvas.width,
      h = image.canvas.height;
    const lift = (k) => Math.round(-slope * (left + k + 0.5 - pivot));
    for (let from = 0; from < w; ) {
      let to = from + 1;
      while (to < w && lift(to) === lift(from)) to++;
      ctx.drawImage(image.canvas, from, 0, to - from, h, left + from, image.y + y + lift(from), to - from, h);
      from = to;
    }
  }
  const settle = (t, at, power, pace = 11, fade = 3.6) => (t < at ? 0 : power * Math.exp(-(t - at) * fade) * Math.sin((t - at) * pace + 0.4));
  const kick = (t, at, fade = 7) => (t < at ? 0 : Math.min(1, (t - at) * 40) * Math.exp(-(t - at) * fade));

  // Muzzle blast: a jet forward and two side jets from the brake.
  function blast(ctx, x, y, age, size) {
    if (age < 0 || age > 0.13) return;
    const f = age / 0.13;
    for (const [color, scale] of [["#ff7a32", 1], ["#ffb95a", 0.72], ["#fff6d2", 0.42]]) {
      ctx.fillStyle = color;
      const long = size * 5.4 * scale * (0.55 + 0.45 * Math.sin(Math.PI * Math.min(1, f * 1.4 + 0.25))) * (1 - f * 0.4);
      for (let k = 0; k < long; k++) {
        const r = size * scale * Math.sin(Math.PI * Math.min(1, (k / long) ** 0.55)) * (0.8 + 0.4 * hash(k, Math.floor(age * 60), 3));
        ctx.fillRect(Math.round(x + k), Math.round(y - r), 1, Math.max(1, Math.round(r * 2)));
      }
      for (const side of [-1, 1])
        for (let k = 0; k < size * 2.1 * scale * (1 - f); k++) ctx.fillRect(Math.round(x - 4 - k * 0.55), Math.round(y + side * (2 + k)), Math.max(1, Math.round(4 * scale - k * 0.2)), 1);
    }
  }
  function smokeOf(ctx, x, y, age, size, wind) {
    if (age < 0.05 || age > 2.4) return;
    ctx.save();
    for (let k = 0; k < 24; k++) {
      const f = age / (1.2 + 1.2 * hash(k, 1, 40));
      if (f >= 1) continue;
      const push = (1 - Math.exp(-age * 5)) * size;
      const side = k < 16 ? 0 : k % 2 ? 1 : -1;
      ctx.globalAlpha = 0.5 * (1 - f) ** 1.3;
      ctx.fillStyle = ["#fff0da", "#d9c3bb", "#a99aa3"][Math.min(2, Math.floor(f * 3 + hash(k, 5, 40) * 0.7))];
      blob(ctx, x + (side ? -0.5 : 0.4 + k * 0.33) * push - wind * age, y + (side * (0.6 + 0.25 * (k - 15)) * push + (hash(k, 3, 40) - 0.5) * push * 1.4) - age * 7, size * (0.45 + 1.1 * f) * (0.7 + 0.6 * hash(k, 4, 40)));
    }
    ctx.restore();
  }
  // Tyres and tracks throw up dust in proportion to speed; hard acceleration adds more.
  function dustFrom(ctx, t, pose, spots, seed = 0) {
    spots.forEach((dx, i) =>
      trail(ctx, t, {
        life: 1.35, every: 0.06, alpha: 0.5, size: [1.6, 8.5], tones: ["#c9a08c", "#a98577", "#8a6c6c", "#6f5b66"], rise: 7, wind: -4, spread: 8, seed: seed + i * 7,
        at: (born) => {
          const old = pose(born);
          return { x: old.x + dx, y: old.y - 2, power: clamp(old.speed / 110 + Math.max(0, old.push) / 130 + (old.dust ?? 0), 0, 1.6) };
        },
      }),
    );
  }
  function fumes(ctx, t, pose, [dx, dy], up = 9) {
    trail(ctx, t, {
      life: 1.35, every: 0.06, alpha: 0.5, size: [1, 5], tones: ["#3d3a45", "#5a535c", "#7d7278", "#a0928f"], rise: up, wind: -6, spread: 6, seed: 31,
      at: (born) => {
        const old = pose(born);
        return { x: old.x + dx, y: old.y + dy, power: clamp(0.35 + old.push / 70 + (old.rev ?? 0), 0.15, 1.7) };
      },
    });
  }

  function placed(ctx, pose, paint) {
    ctx.save();
    ctx.translate(Math.round(pose.x), Math.round(pose.y));
    paint();
    ctx.restore();
  }

  // ---- Crew ----
  const CREW = [
    "......kkkkkkk.....",
    "....kkHHHHHHHkk...",
    "...kHHHhhhhhhhhk..",
    "..kHhhhhhhhhhkkkk.",
    "..khhhhhhhhkkyyYk.",
    "..kghhhhhhkoyyYYk.",
    "..kgghkkkkhkkkkkk.",
    "..kggkeeekSSSSSk..",
    "..kggkeEekSkkSkk..",
    "..kkgkeeekSSSSSSk.",
    "...kkdkkkdSSSSSSk.",
    "....kddddmmmsskk..",
    "....kkdddddssk....",
    "...kCCcccckkk.....",
    "..kcccccccCck.....",
    ".kuukccccckuuk....",
    "kUUuuukkkuuUUuk...",
    "kUuuuuuuuuuuuuuk..",
    "kuuvuuuuuvuuuuuk..",
    "kuuvvuuuuvvuuuuk..",
    "kuvvuuuuuuvvuuuk..",
  ];
  function crew(s, x, y, helmet = "olive", scarf = ["#8f3d35", "#cf6a48"], coat = "olive") {
    const [hi, light, base] = RAMPS[helmet],
      c = RAMPS[coat];
    s.art(
      CREW,
      {
        k: INK, H: hi, h: light, g: base, o: "#5a4a44", y: "#6fa3a5", Y: "#d8efcf", e: "#33353f", E: "#7a7a80",
        S: "#f0a873", s: "#c97e56", d: "#8f5440", m: "#2a2630", c: scarf[0], C: scarf[1], U: c[1], u: c[2], v: c[4],
      },
      x,
      y,
    );
  }
  function scarfTail(ctx, x, y, t, colors = ["#8f3d35", "#cf6a48"]) {
    for (let j = 0; j < 13; j++) {
      const wave = Math.sin(t * 11 - j * 0.62) * (j / 13) * 2.6;
      ctx.fillStyle = INK;
      ctx.fillRect(Math.round(x - j), Math.round(y + wave + j * 0.12) - 1, 1, 5);
      ctx.fillStyle = colors[Math.sin(t * 11 - j * 0.62) > 0.2 ? 1 : 0];
      ctx.fillRect(Math.round(x - j), Math.round(y + wave + j * 0.12), 1, 3);
    }
  }
  function duffel(s, x, y, dx, dy, material) {
    s.part([[x + 2, y], [x + dx - 2, y], [x + dx, y + 2], [x + dx, y + dy - 2], [x + dx - 2, y + dy], [x + 2, y + dy], [x, y + dy - 2], [x, y + 2]], material, { top: 0.8, foot: 3.8 });
    for (let k = 5; k < dx - 2; k += 7) s.line(x + k, y + 1, x + k, y + dy - 2, (a, b) => s.tint(a, b, 0.62));
  }

  // ---- Main battle tank ----
  function tank() {
    const road = wheelFrames(11, { rim: 0.74, lugs: 1, bolts: 6, material: "olive", solid: true });
    const idler = wheelFrames(9, { rim: 0.8, lugs: 12, bolts: 6, material: "olive" });
    const axles = [-80, -54, -28, -2, 24, 50, 76];
    const tracks = trackFrames(
      [[-84, -2], [82, -2], [104, -17], [110, -25], [106, -33], [98, -37], [-98, -38], [-109, -35], [-113, -27], [-108, -18]],
      [-122, -44, 120, 3],
      [[-84, -3], [82, -3], [106, -20], [106, -33], [96, -38], [-100, -39], [-110, -30], [-106, -18]],
    );

    const hull = sheet(-126, -72, 128, 0);
    hull.part([[-117, -58], [-112, -64], [54, -64], [72, -60], [119, -47], [121, -43], [108, -33], [-112, -33], [-117, -40]], "nato", { top: 1.1, foot: 3.3 });
    // Glacis plate catches the sun.
    hull.line(72, -61, 118, -48, (x, y) => { hull.tint(x, y + 1, 1.3); hull.tint(x, y + 2, 1.16); });
    hull.seam(66, -61, 66, -46);
    hull.louvre(-110, -61, 24, 6, 3);
    hull.louvre(-84, -61, 15, 4, 2);
    hull.seam(-64, -63, -64, -46);
    // Tow cable, tools and fire extinguisher along the side.
    for (let x = -58; x < 8; x++) {
      const y = Math.round(-55 + Math.sin((x + 58) * 0.095) * 1.8);
      hull.put(x, y, (x & 2) ? "#b0a894" : "#6d6b78");
      hull.put(x, y + 1, "#1d1e2a");
    }
    hull.part([-62, -58, 6, 7], "steel");
    hull.part([8, -58, 6, 7], "steel");
    hull.stroke(18, -53, 44, -53, "#8b6243");
    hull.stroke(18, -52, 44, -52, "#3a2a2b");
    hull.part([42, -56, 9, 6], "steel");
    hull.part([54, -57, 11, 6], "rust", { top: 0.6, foot: 2.4 });
    // Skirts: thick blocks in front, thin plates further back.
    for (let j = 0; j < 5; j++) {
      const x = -112 + j * 31;
      hull.part([[x, -47], [x + 31, -47], [x + 31, -23], [x + 27, -20], [x + 4, -20], [x, -23]], "nato", { top: 1, foot: 3.7, seed: j + 4 });
      hull.bolts(x + 5, -43, 4, 7);
      hull.seam(x + 4, -30, x + 27, -30, 0.3);
      hull.put(x + 15, -25, "#1a1b27");
      hull.put(x + 16, -25, "#a8a46b");
    }
    for (let j = 0; j < 2; j++) {
      const x = 43 + j * 32;
      hull.part([[x, -50], [x + 31, -50], [x + (j ? 29 : 31), -21], [x + (j ? 22 : 27), -18], [x + 4, -18], [x, -21]], "nato", { top: 0.5, foot: 3.2, seed: 20 + j });
      hull.panel(x + 4, -45, 22, 20, 0.35);
      hull.bolts(x + 6, -43, 2, 18);
      hull.bolts(x + 6, -28, 2, 18);
    }
    hull.part([108, -53, 9, 8], "steel", { top: 0.4, foot: 3 });
    hull.rect(112, -51, 4, 4, "#fff0bd");
    hull.rect(115, -50, 1, 2, "#ffffff");
    hull.part([-121, -52, 6, 9], "nato");
    hull.rect(-121, -50, 2, 4, "#e2553c");
    hull.part([111, -39, 6, 5], "steel");
    hull.wear(70, 3, [-112, -62, 108, -22]);
    hull.dust(-44, -14, 0.85);

    const turret = sheet(-96, -108, 160, -56);
    // Bustle rack with rolled tarpaulin and cans.
    duffel(turret, -92, -83, 25, 9, "khaki");
    duffel(turret, -90, -91, 21, 9, "brown");
    for (let j = 0; j < 4; j++) turret.stroke(-93 + j * 8, -86, -93 + j * 8, -71, "#2c2b39");
    turret.stroke(-94, -86, -68, -86, "#6d6b78");
    turret.stroke(-94, -78, -68, -78, "#6d6b78");
    turret.stroke(-94, -71, -68, -71, "#4e4e5e");
    turret.part([[-70, -88], [-62, -93], [22, -93], [36, -91], [36, -66], [-52, -64], [-64, -68], [-70, -74]], "nato", { top: 0.9, foot: 3.6 });
    turret.part([-50, -67, 74, 5], "dark", { rim: false });
    // The arrow-shaped front armour.
    turret.part([[22, -93], [38, -92], [71, -80], [70, -76], [48, -65], [20, -65]], "nato", { top: 0.2, foot: 3.9, right: 1.1, seed: 8 });
    turret.line(24, -78, 69, -78, (x, y) => { turret.tint(x, y, 0.45); turret.tint(x, y - 1, 1.24); });
    turret.seam(44, -90, 44, -67, 0.35);
    turret.bolts(28, -87, 3, 6);
    turret.bolts(28, -70, 3, 6);
    turret.panel(-62, -86, 24, 14, 0.4);
    turret.bolts(-60, -84, 2, 20);
    turret.bolts(-60, -74, 2, 20);
    for (let row = 0; row < 2; row++)
      for (let j = 0; j < 4; j++) {
        const x = -31 + j * 6 + row * 2,
          y = -88 + row * 7;
        turret.part([[x, y + 5], [x + 3, y - 1], [x + 7, y + 1], [x + 4, y + 7]], "steel", { top: 0.5, foot: 3 });
        turret.put(x + 4, y + 1, "#12131f");
      }
    turret.number("214", 1, -82, "#efe3c4", 1, 0.9);
    turret.rect(1, -76, 11, 1, "#efe3c4", 0.35);
    // Hatches, sight and machine gun.
    turret.part([-46, -96, 24, 4], "steel", { top: 1, foot: 3 });
    turret.part([-14, -97, 25, 5], "steel", { top: 1, foot: 3 });
    turret.part([[13, -93], [13, -104], [16, -107], [24, -107], [26, -104], [26, -93]], "nato", { top: 0.4, foot: 3.2 });
    turret.rect(21, -104, 4, 5, "#1d1e2a");
    turret.rect(22, -103, 3, 2, "#e58f58");
    turret.put(24, -103, "#fff0bd");
    turret.stroke(-38, -97, -38, -103, "#2c2b39", 2);
    turret.part([-48, -105, 17, 5], "black", { top: 0.6, foot: 3 });
    turret.stroke(-31, -104, -13, -104, "#1d1e2a", 2);
    turret.stroke(-31, -104, -15, -104, "#6d6b78");
    turret.part([-45, -101, 8, 6], "olive");
    // Gun: mantlet, sleeve, fume extractor and muzzle reference.
    turret.part([[56, -87], [70, -85], [76, -82], [76, -75], [64, -71], [58, -72]], "steel", { top: 0.6, foot: 3.8 });
    const gun = sheet(40, -92, 164, -68);
    gun.part([52, -82, 94, 6], "olive", { top: 0.3, foot: 4.2, grain: 0 });
    gun.part([[99, -83], [102, -84], [116, -84], [119, -83], [119, -75], [116, -74], [102, -74], [99, -75]], "olive", { top: 0.2, foot: 4.2, grain: 0 });
    for (const x of [84, 92, 126, 134]) gun.line(x, -81, x, -77, (a, b) => gun.tint(a, b, 0.5));
    gun.part([144, -84, 8, 9], "steel", { top: 0.4, foot: 3.6 });
    gun.rect(151, -81, 1, 3, "#0b0c14");
    gun.part([146, -87, 4, 4], "steel");
    turret.wear(42, 12, [-68, -92, 66, -68]);

    const commander = sheet(-20, -122, 14, -92);
    crew(commander, -9, -116, "black");
    commander.part([-13, -96, 23, 4], "steel", { top: 0.8, foot: 3 });

    const [hullArt, turretArt, commanderArt, gunArt] = [hull, turret, commander, gun].map((s) => s.bake());
    const FIRE = 5.9;
    const drive = course((t) => 1 - 0.95 * smooth(3.3, 4.9, t) + 0.95 * smooth(6.7, 8.9, t), 11.5);
    return {
      id: "czolg",
      name: "Czołg",
      duration: 11.5,
      cues: [{ at: FIRE, name: "cannon", vol: 0.6, rate: 1, cut: 9000 }],
      lamp: [116, -49],
      pose(t, { w, ground }) {
        const { x, speed, push } = drive(t, -165, w + 135);
        const shot = kick(t, FIRE, 5);
        return {
          x: x - 5 * shot, y: ground, speed, push, travel: x - 5 * shot,
          slope: 0.00024 * push + settle(t, 4.75, -0.012) + settle(t, FIRE, 0.034, 10, 3.2),
          recoil: 13 * kick(t, FIRE, 4.2), rev: smooth(6.5, 7, t) * (1 - smooth(8, 9, t)) * 0.9,
        };
      },
      // Parts in the vehicle's own coordinates.
      body(ctx, t, { travel, slope = 0, recoil = 0 }) {
        shadow(ctx, -112, 110);
        const lift = Math.round(bump(travel) * 1.1);
        blit(ctx, tracks[Math.floor(loop(travel, LINK))], 0, 0);
        roll(ctx, idler, -101, -27, travel);
        roll(ctx, idler, 98, -26, travel);
        axles.forEach((x) => roll(ctx, road, x, -15 - Math.max(0, Math.round(bump(travel + x) * 1.2)), travel));
        rock(ctx, hullArt, 0, lift, slope);
        // The turret keeps the gun steady, so it follows the hull only in part.
        const sway = Math.round(bump(travel - 20) * 1.2),
          lean = slope * 0.55;
        aerial(ctx, -60, -92 + sway, 38, t);
        aerial(ctx, -52, -92 + sway, 26, t + 2, 0.8, INK);
        scarfTail(ctx, -7, -101 + sway, t);
        blit(ctx, commanderArt, 0, sway);
        rock(ctx, gunArt, -Math.round(recoil), sway, lean);
        rock(ctx, turretArt, 0, sway, lean);
      },
      draw(ctx, t, env) {
        const at = (s) => this.pose(s, env),
          pose = at(t);
        dustFrom(ctx, t, at, [-94, -40]);
        fumes(ctx, t, at, [-120, -56]);
        placed(ctx, pose, () => {
          this.body(ctx, t, pose);
          smokeOf(ctx, 154, -80, t - FIRE, 9, 0);
        });
        // The blast lifts dust under the barrel.
        const age = t - FIRE;
        if (age > 0.03 && age < 1.5) {
          ctx.save();
          for (let k = 0; k < 16; k++) {
            ctx.globalAlpha = 0.36 * (1 - age / 1.5);
            ctx.fillStyle = k % 2 ? "#c9a08c" : "#a98577";
            blob(ctx, pose.x + 60 + k * 9 + (k - 5) * 5 * (1 - Math.exp(-age * 4)), pose.y - 2 - age * 9 * hash(k, 2, 7), 1.5 + 5 * Math.min(1, age * 2) * hash(k, 1, 7));
          }
          ctx.restore();
        }
      },
      glow(ctx, t, env) {
        const pose = this.pose(t, env);
        placed(ctx, pose, () => blast(ctx, 153 - pose.recoil * 0.4, -80, t - FIRE, 9));
      },
      flash: (t, env, pose) => (t >= FIRE && t < FIRE + 0.18 ? { x: pose.x + 168, y: pose.y - 80, power: 1 - (t - FIRE) / 0.18, radius: 230 } : null),
    };
  }

  // ---- Eight-wheeled personnel carrier ----
  function carrier() {
    const wheel = wheelFrames(18, { rim: 0.56, lugs: 24, bolts: 8, material: "olive" });
    const axles = [-68, -25, 25, 68];
    const under = sheet(-112, -48, 112, 0);
    under.part([-96, -40, 190, 24], "dark", { ink: false, rim: false, top: 3, foot: 5 });
    for (const x of axles) under.part({ x, y: -21, r: 21 }, "dark", { ink: false, rim: false, top: 5, foot: 4 });

    const hull = sheet(-124, -112, 128, 0);
    // Lower hull below the sharp belt line, upper hull leaning inwards above it.
    hull.part([[-114, -48], [119, -48], [116, -43], [97, -20], [-101, -20], [-112, -34]], "faded", { top: 2.2, foot: 4.6 });
    hull.part([[-114, -47], [-104, -70], [-96, -75], [38, -75], [58, -70], [120, -48], [118, -45], [-113, -45]], "faded", { top: 0.6, foot: 2.9 });
    hull.line(-112, -46, 118, -46, (x, y) => { hull.tint(x, y, 1.25); hull.tint(x, y + 1, 0.5); });
    // Bow: folded trim vane, tow eyes and lamps.
    hull.part([[66, -68], [70, -70], [110, -54], [107, -50], [74, -60]], "faded", { top: 0.1, foot: 2, seed: 3 });
    hull.seam(80, -63, 78, -58, 0.4);
    hull.seam(94, -58, 92, -53, 0.4);
    hull.part([104, -42, 8, 5], "steel");
    hull.part([96, -58, 10, 9], "steel", { top: 0.5, foot: 3 });
    hull.rect(101, -56, 4, 5, "#fff0bd");
    hull.put(104, -55, "#ffffff");
    hull.stroke(94, -60, 108, -60, "#22222f");
    // Driver's block with armoured shutters.
    hull.glass([[43, -72], [55, -69], [61, -61], [43, -61]], 0.45);
    hull.part([[41, -76], [56, -73], [62, -68], [58, -68], [53, -71], [41, -73]], "faded", { top: 0.2, foot: 1.6 });
    hull.part([22, -72, 15, 8], "faded", { top: 0.7, foot: 2.4 });
    hull.glass([[25, -70], [35, -70], [35, -66], [25, -66]]);
    // Side door between the second and third axle.
    hull.panel(-13, -72, 25, 25, 0.55);
    hull.panel(-13, -45, 25, 22, 0.55);
    hull.part([-9, -61, 7, 3], "steel");
    hull.part([-10, -28, 19, 4], "steel", { top: 0.6, foot: 3 });
    hull.bolts(-11, -70, 2, 21);
    // Firing ports and vision blocks.
    for (const x of [-86, -60, -34]) {
      hull.part({ x: x + 0.5, y: -58, r: 4 }, "steel", { top: 0.8, foot: 3.6 });
      hull.rect(x - 1, -59, 3, 3, "#12131f");
      hull.part([x + 7, -67, 11, 5], "dark");
      hull.rect(x + 8, -66, 9, 2, "#4c6d7e");
      hull.rect(x + 14, -66, 2, 1, "#c9dccb");
    }
    hull.number("037", 14, -57, "#efe3c4", 1, 0.9);
    // Exhaust under a pierced heat shield.
    hull.part([[-112, -66], [-107, -72], [-72, -72], [-70, -66], [-72, -63], [-110, -63]], "rust", { top: 1.2, foot: 3.8 });
    for (let j = 0; j < 9; j++) hull.rect(-105 + j * 4, -69, 2, 3, "#2c2027");
    hull.part([-119, -70, 9, 6], "steel", { top: 1, foot: 4 });
    // Arches.
    for (const x of axles) {
      hull.part({ x, y: -20, r: 22 }, "dark", { ink: false, rim: false, top: 4.2, foot: 5 });
      for (let a = Math.PI; a < Math.PI * 2; a += 0.02) {
        hull.put(x + Math.cos(a) * 22.4, -20 + Math.sin(a) * 22.4, INK);
        if (a > 3.5) hull.tint(x + Math.cos(a) * 23.6, -20 + Math.sin(a) * 23.6, 1.24);
      }
    }
    // Load on the roof.
    duffel(hull, -98, -85, 27, 11, "khaki");
    duffel(hull, -72, -83, 21, 9, "olive");
    hull.part([-49, -84, 15, 10], "brown", { top: 0.7, foot: 3.2 });
    hull.seam(-42, -83, -42, -75, 0.4);
    hull.stroke(-100, -76, -32, -76, "#22222f");
    hull.wear(80, 41, [-106, -72, 112, -24]);
    hull.dust(-50, -16, 0.95);

    const turret = sheet(-32, -108, 118, -70);
    turret.part([[-23, -75], [-18, -88], [-8, -93], [24, -93], [36, -86], [40, -75]], "faded", { top: 0.3, foot: 3.5 });
    turret.part([-22, -77, 60, 4], "dark", { rim: false });
    turret.panel(-6, -90, 14, 12, 0.35);
    turret.bolts(13, -88, 3, 6);
    for (let j = 0; j < 3; j++) {
      turret.part([[-28 + j * 5, -83], [-31 + j * 5, -90], [-27 + j * 5, -92], [-23 + j * 5, -84]], "steel", { top: 0.6, foot: 3.4 });
      turret.put(-29 + j * 5, -90, "#12131f");
    }
    turret.part([-3, -99, 13, 7], "steel", { top: 0.6, foot: 3.2 });
    turret.rect(6, -97, 3, 3, "#e58f58");
    turret.part([14, -97, 14, 5], "faded");
    turret.part([30, -90, 14, 9], "steel", { top: 0.6, foot: 3.6 });
    const gun = sheet(28, -96, 120, -76);
    gun.part([34, -88, 69, 4], "black", { top: 0.1, foot: 3, grain: 0 });
    gun.part([36, -84, 31, 3], "black", { top: 1.4, foot: 3, ink: false });
    for (let j = 0; j < 5; j++) gun.rect(52 + j * 8, -89, 2, 5, "#1d1e2a");
    gun.part([101, -90, 12, 8], "steel", { top: 0.2, foot: 3.4 });
    for (const x of [104, 108]) gun.rect(x, -88, 2, 4, "#12131f");

    const gunner = sheet(-70, -112, -30, -74);
    crew(gunner, -60, -102, "olive", ["#514a3c", "#8f7f59"], "khaki");
    gunner.part([-64, -81, 25, 5], "steel", { top: 0.8, foot: 3 });

    const [underArt, hullArt, turretArt, gunnerArt, gunArt] = [under, hull, turret, gunner, gun].map((s) => s.bake());
    const SHOTS = [0, 1, 2, 3, 4, 5].map((i) => 3.9 + i * 0.17 + (i > 2 ? 0.45 : 0));
    const drive = course((t) => 1 - 0.42 * smooth(2.6, 3.7, t) + 0.62 * smooth(5.4, 7, t), 8.5);
    return {
      id: "btr",
      name: "BTR",
      duration: 8.5,
      cues: SHOTS.map((at) => ({ at, name: "autocannon", vol: 0.45, rate: 1, cut: 8000 })),
      lamp: [105, -53],
      pose(t, { w, ground }) {
        const { x, speed, push } = drive(t, -135, w + 135);
        const shot = Math.max(...SHOTS.map((s) => kick(t, s, 16)));
        return { x, y: ground, speed, push, travel: x, slope: 0.00026 * push + settle(t, 3.7, -0.01, 9) + 0.007 * shot + 0.006 * (bump(x + 60) - bump(x - 60)), recoil: 5 * shot };
      },
      body(ctx, t, { travel, slope = 0, recoil = 0 }) {
        shadow(ctx, -100, 100);
        const lift = Math.round(bump(travel) * 1.5);
        rock(ctx, underArt, 0, lift, slope);
        aerial(ctx, -30, -74 + lift, 42, t);
        rock(ctx, gunnerArt, 0, lift, slope);
        rock(ctx, hullArt, 0, lift, slope);
        axles.forEach((x) => roll(ctx, wheel, x, -18 - Math.max(0, Math.round(bump(travel + x) * 2)), travel));
        rock(ctx, gunArt, -Math.round(recoil), lift, slope * 0.4);
        rock(ctx, turretArt, 0, lift, slope);
      },
      draw(ctx, t, env) {
        const at = (s) => this.pose(s, env),
          pose = at(t);
        dustFrom(ctx, t, at, [-84, 8], 3);
        fumes(ctx, t, at, [-120, -68]);
        placed(ctx, pose, () => {
          this.body(ctx, t, pose);
          SHOTS.forEach((s) => smokeOf(ctx, 115, -86, t - s, 3.2, pose.speed * 0.8));
        });
        // Spent cases tumble out of the turret.
        SHOTS.forEach((s, i) => {
          const age = t - s,
            from = at(s);
          if (age < 0 || age > 0.9) return;
          const y = from.y - 84 - (46 + 20 * hash(i, 1, 9)) * age + 190 * age * age;
          ctx.fillStyle = Math.floor(age * 24) % 2 ? "#ffd98a" : "#b87a35";
          if (y < from.y) ctx.fillRect(Math.round(from.x + 24 + (from.speed - 34 - 22 * hash(i, 2, 9)) * age), Math.round(y), Math.floor(age * 24) % 2 ? 3 : 1, Math.floor(age * 24) % 2 ? 1 : 3);
        });
      },
      glow(ctx, t, env) {
        const pose = this.pose(t, env);
        placed(ctx, pose, () => SHOTS.forEach((s) => blast(ctx, 114, -86, (t - s) * 1.5, 4.4)));
      },
      flash(t, env, pose) {
        const shot = SHOTS.find((s) => t >= s && t < s + 0.1);
        return shot ? { x: pose.x + 122, y: pose.y - 86, power: 0.75 * (1 - (t - shot) / 0.1), radius: 130 } : null;
      },
    };
  }

  // ---- Heavy cab-over truck ----
  function truck() {
    const wheel = wheelFrames(18, { rim: 0.6, lugs: 22, bolts: 10, material: "olive" });
    const axles = [-94, -53, 47, 94];
    const bed = sheet(-138, -118, 66, 0);
    bed.part([-126, -40, 190, 8], "black", { top: 1.6, foot: 4 });
    // Tank and boxes between the axles.
    bed.part([-28, -40, 32, 22], "steel", { top: 0.7, foot: 4.2 });
    for (const x of [-20, -5]) bed.line(x, -39, x, -20, (a, b) => { bed.tint(a, b, 0.5); bed.tint(a + 1, b, 1.2); });
    bed.part([6, -39, 18, 18], "olive", { top: 1, foot: 3.6 });
    bed.panel(9, -36, 12, 12, 0.35);
    bed.part([-128, -38, 10, 5], "steel");
    bed.rect(-129, -37, 3, 4, "#e2553c");
    bed.rect(-129, -33, 3, 2, "#ffb765");
    for (const x of [-113, 26]) bed.part([x, -30, 3, 18], "rubber", { ink: false });
    // Mudguards.
    for (const x of axles.slice(0, 3)) {
      for (let a = Math.PI * 1.04; a < Math.PI * 1.96; a += 0.015)
        for (let r = 20; r < 23.2; r += 0.5) bed.put(x + Math.cos(a) * r, -18 + Math.sin(a) * r, r > 22.4 ? "#7e8156" : r > 21 ? "#40493b" : INK);
    }
    // Drop sides with stakes and lashing hooks.
    bed.part([-128, -57, 170, 17], "olive", { top: 1, foot: 3.6 });
    for (let j = 0; j < 5; j++) {
      const x = -128 + j * 34;
      bed.seam(x + 34, -56, x + 34, -42, 0.5);
      bed.panel(x + 6, -53, 22, 9, 0.28);
      bed.part([x + 1, -48, 4, 7], "steel");
    }
    bed.number("48", 24, -51, "#efe3c4", 1, 0.8);
    // Tarpaulin: sags between the bows and is tied down along the side.
    const roof = [];
    for (let x = -127; x <= 41; x += 2) {
      const f = loop(x + 127, 33.6) / 33.6;
      const end = Math.min(1, Math.min(x + 127, 41 - x) / 10);
      roof.push([x, -114 + Math.sin(f * Math.PI) * 2.6 + (1 - Math.sqrt(Math.max(0, 1 - (1 - end) ** 2))) * 12]);
    }
    bed.part([...roof, [41, -55], [-127, -55]], "khaki", { top: 0.4, foot: 4, grain: 0.5 });
    for (let j = 0; j <= 5; j++) {
      const x = Math.round(-126 + j * 33.4);
      if (j > 0 && j < 5) {
        bed.line(x, -112, x, -57, (a, b) => { bed.tint(a - 1, b, 0.72); bed.tint(a, b, 1.3); bed.tint(a + 1, b, 1.12); bed.tint(a + 2, b, 0.8); });
      }
      // Folds fan out from every bow.
      if (j < 5)
        for (const [from, to, y] of [[4, 13, -104], [28, 19, -100], [7, 25, -86], [30, 12, -76], [5, 16, -68]])
          bed.line(x + from, y, x + to, y + 15, (a, b, i) => { if (i % 5) { bed.tint(a, b, 0.78); bed.tint(a + 1, b, 1.1); } });
    }
    for (let x = -122; x < 40; x += 8) {
      bed.put(x, -60, "#e2cf9b");
      bed.stroke(x, -59, x + 3, -55, "#2c2b39");
      bed.stroke(x + 5, -59, x + 3, -55, "#2c2b39");
    }
    bed.dust(-58, -12, 0.85);

    const cab = sheet(36, -124, 142, 0);
    // Gear behind the cab: spare wheel, intake and exhaust stack.
    cab.part([44, -66, 26, 30], "dark", { rim: false });
    cab.part([[43, -112], [46, -116], [52, -116], [54, -112], [54, -66], [43, -66]], "olive", { top: 0.5, foot: 3.6 });
    cab.louvre(45, -111, 8, 12, 3);
    cab.part([57, -110, 7, 48], "rust", { top: 0.8, foot: 3.6 });
    for (let j = 0; j < 7; j++) cab.rect(59, -100 + j * 5, 3, 2, "#2c2027");
    // Flat, upright cab made of plain plates.
    cab.part([[66, -112], [70, -116], [118, -116], [124, -112], [131, -74], [131, -34], [66, -34]], "olive", { top: 0.7, foot: 3.7, right: 1 });
    cab.seam(69, -78, 130, -78, 0.35);
    cab.panel(75, -111, 33, 62, 0.6);
    cab.glass([[79, -107], [105, -107], [105, -84], [79, -84]], 0.4);
    cab.line(78, -108, 106, -108, (x, y) => cab.tint(x, y, 1.3));
    cab.glass([[110, -109], [119, -109], [126, -82], [110, -82]], 0.35);
    cab.part([79, -73, 9, 4], "steel");
    cab.bolts(79, -64, 5, 6);
    cab.panel(80, -62, 24, 10, 0.25);
    cab.part([112, -72, 14, 9], "olive", { top: 1.2, foot: 3 });
    cab.louvre(114, -70, 10, 6, 2);
    cab.number("7", 116, -58, "#efe3c4", 1, 0.8);
    // Mirror, roof hatch with ring, beacon.
    cab.stroke(108, -104, 113, -100, INK);
    cab.part([110, -101, 6, 13], "black", { top: 0.6, foot: 3 });
    cab.part([78, -120, 27, 5], "steel", { top: 0.8, foot: 3 });
    cab.part([110, -121, 7, 6], "rust", { top: 0, foot: 1.6 });
    // Bumper, lamps and steps.
    cab.part([[104, -36], [135, -36], [135, -20], [130, -17], [112, -17]], "black", { top: 0.6, foot: 3.6 });
    cab.rect(128, -33, 6, 7, "#1d1e2a");
    cab.rect(129, -32, 5, 5, "#fff0bd");
    cab.rect(132, -31, 2, 3, "#ffffff");
    cab.rect(129, -25, 4, 2, "#ff9a45");
    cab.part([70, -34, 8, 13], "steel");
    cab.rect(71, -28, 6, 1, "#12131f");
    for (let a = Math.PI * 1.03; a < Math.PI * 1.97; a += 0.015)
      for (let r = 19; r < 24; r += 0.5) cab.put(94 + Math.cos(a) * r, -18 + Math.sin(a) * r, r > 23 ? "#a8a46b" : r > 21.5 ? "#40493b" : INK);
    cab.wear(46, 71, [68, -112, 128, -40]);
    cab.dust(-62, -14, 0.9);

    const [bedArt, cabArt] = [bed, cab].map((s) => s.bake());
    // Two gear changes: the speed sags, the cab nods and the stack coughs.
    const gears = [2.7, 5.9];
    const drive = course((t) => 0.72 + 0.055 * t - gears.reduce((s, g) => s + 0.2 * Math.exp(-(((t - g) / 0.32) ** 2)), 0), 10);
    return {
      id: "ciezarowka",
      name: "RMMV HX 8×8",
      duration: 10,
      lamp: [133, -30],
      pose(t, { w, ground }) {
        const { x, speed, push } = drive(t, -150, w + 150);
        return { x, y: ground, speed, push, travel: x, slope: 0.00028 * push + gears.reduce((s, g) => s + settle(t, g + 0.25, 0.012, 9), 0), rev: gears.reduce((s, g) => s + 1.2 * smooth(g + 0.1, g + 0.3, t) * (1 - smooth(g + 0.6, g + 1.2, t)), 0) };
      },
      draw(ctx, t, env) {
        const at = (s) => this.pose(s, env),
          pose = at(t);
        dustFrom(ctx, t, at, [-108, 34], 5);
        fumes(ctx, t, at, [58, -112], 15);
        placed(ctx, pose, () => this.body(ctx, t, pose));
      },
      body(ctx, t, { travel, slope = 0 }) {
        shadow(ctx, -122, 126);
        ctx.fillStyle = "#1a1b27";
        ctx.fillRect(-112, -36, 224, 18);
        const rear = Math.round(bump(travel - 70) * 1.5),
          front = Math.round(bump(travel + 70) * 1.5);
        // The spare sits between cab and load.
        axles.forEach((x) => roll(ctx, wheel, x, -18 - Math.max(0, Math.round(bump(travel + x) * 2)), travel));
        rock(ctx, bedArt, 0, rear, slope * 0.5);
        // The cab hangs on its own springs and nods more than the frame.
        rock(ctx, cabArt, 0, front, slope * 1.9 + 0.012 * (bump(travel + 110) - bump(travel + 60)), 66);
        // Loose tail of the tarpaulin.
        for (let j = 0; j < 46; j++) {
          const pull = Math.sin(t * 8 - j * 0.16) * 2.2 + 2.6,
            wide = Math.max(1, Math.round((pull * j) / 46));
          ctx.fillStyle = INK;
          ctx.fillRect(-127 - wide - 1, -103 + j + rear, wide + 2, 1);
          ctx.fillStyle = Math.sin(t * 8 - j * 0.16) > 0 ? "#94815b" : "#504a3e";
          ctx.fillRect(-127 - wide, -103 + j + rear, wide, 1);
        }
        aerial(ctx, 72, -115 + front, 22, t, 0.7);
      },
    };
  }

  // ---- Articulated tracked carrier ----
  function articulated() {
    const road = wheelFrames(8, { rim: 0.72, lugs: 1, bolts: 5, material: "olive", solid: true });
    const drive = wheelFrames(8, { rim: 0.8, lugs: 10, bolts: 5, material: "steel" });
    const unit = (x) => ({
      tracks: trackFrames(
        [[x - 38, -2], [x + 34, -2], [x + 46, -13], [x + 48, -20], [x + 43, -26], [x - 42, -26], [x - 49, -21], [x - 48, -12]],
        [x - 56, -32, x + 56, 3],
        [[x - 38, -3], [x + 34, -3], [x + 45, -16], [x + 42, -26], [x - 42, -26], [x - 47, -18]],
      ),
      wheels: [-33, -17, -1, 15, 31].map((dx) => x + dx),
      drive: x + 40,
      idler: x - 41,
    });
    const units = [unit(-64), unit(60)];

    const rear = sheet(-126, -112, -2, 0);
    rear.part([[-116, -34], [-119, -44], [-114, -80], [-108, -87], [-22, -87], [-15, -80], [-11, -44], [-14, -34]], "splinter", { top: 0.7, foot: 3.6 });
    rear.part([[-117, -40], [-12, -40], [-12, -28], [-18, -24], [-112, -24], [-117, -28]], "splinter", { top: 1.6, foot: 4.2, seed: 6 });
    rear.bolts(-110, -36, 9, 11);
    rear.seam(-115, -46, -13, -46, 0.4);
    for (const x of [-103, -76, -49]) {
      rear.part([x, -79, 21, 18], "splinter", { top: 0.6, foot: 2.6, seed: x + 200 });
      rear.glass([[x + 3, -76], [x + 18, -76], [x + 18, -65], [x + 3, -65]], 0.35);
      rear.bolts(x + 2, -62, 2, 16);
    }
    rear.louvre(-104, -57, 22, 8, 3);
    rear.panel(-76, -57, 30, 9, 0.4);
    rear.part([-64, -54, 6, 3], "steel");
    rear.number("410", -40, -56, "#efe3c4", 1, 0.9);
    rear.part([-124, -72, 8, 17], "olive", { top: 0.8, foot: 3 });
    rear.stroke(-121, -71, -121, -57, "#2b3231");
    rear.rect(-119, -52, 3, 4, "#e2553c");
    // Roof rack.
    duffel(rear, -106, -98, 29, 11, "khaki");
    duffel(rear, -78, -97, 22, 10, "brown");
    rear.part([-54, -98, 17, 11], "olive", { top: 0.6, foot: 3 });
    rear.seam(-46, -97, -46, -88, 0.4);
    rear.stroke(-110, -90, -32, -90, "#22222f");
    for (let x = -110; x <= -32; x += 13) rear.stroke(x, -92, x, -87, "#22222f");
    rear.wear(46, 91, [-112, -84, -18, -42]);
    rear.dust(-50, -20, 0.85);

    const front = sheet(-8, -124, 126, 0);
    front.part([[8, -34], [5, -44], [9, -82], [14, -88], [72, -88], [79, -84], [92, -60], [112, -54], [117, -46], [115, -34]], "splinter", { top: 0.7, foot: 3.6, right: 0.9 });
    front.part([[7, -40], [118, -40], [116, -28], [108, -24], [14, -24], [8, -28]], "splinter", { top: 1.6, foot: 4.2, seed: 9 });
    front.bolts(14, -36, 9, 11);
    front.line(93, -60, 112, -54, (x, y) => front.tint(x, y + 1, 1.3));
    front.panel(13, -82, 24, 38, 0.55);
    front.glass([[16, -79], [34, -79], [34, -64], [16, -64]], 0.4);
    front.part([17, -57, 7, 3], "steel");
    front.panel(41, -82, 29, 38, 0.55);
    front.glass([[44, -79], [67, -79], [67, -64], [44, -64]], 0.45);
    front.part([45, -57, 7, 3], "steel");
    front.glass([[73, -81], [78, -81], [89, -61], [73, -61]], 0.3);
    front.louvre(76, -55, 17, 9, 3);
    front.part([100, -52, 12, 11], "steel", { top: 0.6, foot: 3.2 });
    front.rect(106, -50, 5, 6, "#fff0bd");
    front.rect(109, -49, 2, 3, "#ffffff");
    front.part([[112, -42], [122, -42], [122, -32], [114, -30]], "black", { top: 0.8, foot: 3.4 });
    front.stroke(76, -84, 82, -90, INK);
    front.part([80, -95, 6, 10], "black", { top: 0.6, foot: 3 });
    // Ring mount on the roof.
    front.part([24, -92, 32, 5], "steel", { top: 0.8, foot: 3 });
    front.stroke(56, -92, 59, -100, "#2c2b39", 2);
    front.part([50, -105, 20, 6], "black", { top: 0.4, foot: 3 });
    front.stroke(69, -104, 92, -104, "#1d1e2a", 2);
    front.stroke(69, -104, 90, -104, "#8f8b88");
    front.part([52, -100, 8, 7], "olive");
    front.part([[62, -92], [68, -112], [71, -112], [67, -92]], "olive", { top: 0.4, foot: 3 });
    front.wear(48, 97, [10, -84, 104, -42]);
    front.dust(-50, -20, 0.85);

    const gunner = sheet(16, -124, 62, -84);
    crew(gunner, 31, -112, "khaki", ["#40597a", "#7da0b8"], "olive");
    gunner.part([27, -91, 25, 4], "steel", { top: 0.8, foot: 3 });

    const [rearArt, frontArt, gunnerArt] = [rear, front, gunner].map((s) => s.bake());
    const haul = course((t) => 1 + 0.16 * Math.sin(t * 1.5) + 0.07 * Math.sin(t * 3.1), 9.5);
    const hill = (at) => 3.4 * bump(at * 0.8) + 1.6 * Math.sin(at * 0.031);
    return {
      id: "bv",
      name: "Bv410",
      duration: 9.5,
      lamp: [111, -47],
      pose(t, { w, ground }) {
        const { x, speed, push } = haul(t, -135, w + 135);
        return { x, y: ground, speed, push, travel: x };
      },
      draw(ctx, t, env) {
        const at = (s) => this.pose(s, env),
          pose = at(t);
        dustFrom(ctx, t, at, [-100, 14], 9);
        fumes(ctx, t, at, [2, -84], 13);
        placed(ctx, pose, () => this.body(ctx, t, pose));
      },
      body(ctx, t, { travel }) {
        shadow(ctx, -112, -14);
        shadow(ctx, 12, 108);
        // Both cars ride the ground on their own, one after the other.
        const slopes = [-64, 60].map((x) => -(hill(travel + x + 40) - hill(travel + x - 40)) / 80);
        const lifts = [-64, 60].map((x) => Math.round(Math.min(0, hill(travel + x) * 0.5 - 1.2)));
        // Steering joint: bellows between two rams.
        for (let j = 0; j < 9; j++) {
          const x = -14 + j * 2.6,
            y = Math.round(mix(lifts[0], lifts[1], j / 8));
          ctx.fillStyle = j % 2 ? "#3d3946" : INK;
          ctx.fillRect(Math.round(x), -54 + y + (j % 2), 3, 18 - (j % 2) * 2);
        }
        ctx.fillStyle = "#99949a";
        ctx.fillRect(-13, -34 + lifts[0], 14, 2);
        ctx.fillStyle = "#4e4e5e";
        ctx.fillRect(-1, -35 + lifts[1], 13, 4);
        units.forEach(({ tracks, wheels, drive: d, idler }) => {
          blit(ctx, tracks[Math.floor(loop(travel, LINK))], 0, 0);
          roll(ctx, drive, d, -19, travel);
          roll(ctx, drive, idler, -18, travel);
          wheels.forEach((x) => roll(ctx, road, x, -12 - Math.max(0, Math.round(bump(travel + x) * 1.2)), travel));
        });
        rock(ctx, rearArt, 0, lifts[0], slopes[0], -64);
        aerial(ctx, 14, -87 + lifts[1], 34, t);
        rock(ctx, gunnerArt, 0, lifts[1], slopes[1], 60);
        rock(ctx, frontArt, 0, lifts[1], slopes[1], 60);
      },
    };
  }

  // ---- Protected patrol car ----
  function eagle() {
    const wheel = wheelFrames(18, { rim: 0.58, lugs: 22, bolts: 8, material: "sand" });
    const axles = [-53, 55];
    const body = sheet(-104, -122, 106, 0);
    body.part([-78, -38, 158, 16], "dark", { rim: false, top: 3, foot: 5 });
    // Cab with leaning sides, short bonnet and a box for kit at the back.
    body.part([[-87, -30], [-90, -44], [-86, -68], [-52, -72], [-50, -30]], "desert", { top: 0.8, foot: 3.5 });
    body.part([[-54, -28], [-56, -48], [-47, -84], [-41, -88], [6, -88], [13, -85], [34, -60], [80, -54], [88, -47], [89, -30], [34, -26]], "desert", { top: 0.6, foot: 3.6, right: 0.9 });
    body.line(35, -60, 80, -54, (x, y) => { body.tint(x, y + 1, 1.32); body.tint(x, y + 2, 1.14); });
    body.seam(-54, -50, 86, -49, 0.35);
    // Two armoured doors with small, thick panes.
    for (const [x, wide] of [[-47, 28], [-17, 29]]) {
      body.panel(x, -83, wide, 53, 0.6);
      body.part([[x + 4, -79], [x + wide - 4, -79], [x + wide - 3, -60], [x + 3, -60]], "khaki", { top: 1, foot: 3.4 });
      body.glass([[x + 7, -76], [x + wide - 7, -76], [x + wide - 6, -63], [x + 6, -63]], 0.38);
      body.bolts(x + 5, -58, 3, Math.floor((wide - 10) / 2));
      body.part([x + 5, -54, 8, 3], "steel");
      body.panel(x + 5, -47, wide - 10, 12, 0.25);
    }
    body.glass([[14, -80], [17, -80], [31, -61], [14, -61]], 0.25);
    body.part([[34, -66], [35, -80], [38, -83], [42, -80], [42, -60], [35, -61]], "black", { top: 0.6, foot: 3 });
    body.part([[8, -76], [14, -78], [14, -66], [9, -66]], "black", { top: 0.4, foot: 3 });
    // Bonnet vents, lamps, bumper and winch.
    body.louvre(42, -51, 20, 8, 3);
    body.bolts(46, -56, 4, 8, 1);
    body.part([75, -49, 12, 12], "steel", { top: 0.6, foot: 3.2 });
    body.rect(80, -47, 6, 7, "#fff0bd");
    body.rect(84, -46, 2, 4, "#ffffff");
    body.rect(76, -40, 3, 2, "#ff9a45");
    body.part([[74, -33], [95, -33], [96, -24], [92, -20], [76, -20]], "black", { top: 0.5, foot: 3.6 });
    body.part([92, -30, 6, 6], "rust", { top: 0.4, foot: 2.4 });
    body.stroke(90, -52, 95, -34, "#22222f", 2);
    // Box, spare can, rear lamp.
    body.panel(-83, -64, 26, 14, 0.4);
    body.part([-74, -60, 7, 3], "steel");
    body.part([-86, -86, 17, 17], "olive", { top: 0.7, foot: 3.2 });
    body.line(-84, -84, -72, -72, (x, y) => body.tint(x, y, 0.65));
    body.line(-72, -84, -84, -72, (x, y) => body.tint(x, y, 0.65));
    duffel(body, -70, -83, 21, 12, "khaki");
    body.rect(-90, -44, 3, 6, "#e2553c");
    body.part([-96, -34, 10, 8], "black", { top: 0.8, foot: 3.2 });
    // Step under the doors.
    body.part([-30, -28, 60, 5], "steel", { top: 0.6, foot: 3.4 });
    for (let x = -26; x < 26; x += 6) body.rect(x, -26, 3, 1, "#12131f");
    for (const x of axles) {
      body.part({ x, y: -20, r: 23 }, "dark", { ink: false, rim: false, top: 4.4, foot: 5 });
      for (let a = Math.PI; a < Math.PI * 2; a += 0.016)
        for (let r = 22; r < 26; r += 0.5) body.put(x + Math.cos(a) * r, -20 + Math.sin(a) * r, r > 25 ? "#dcb47c" : r > 23.5 ? "#6a5145" : INK);
    }
    body.number("5", 66, -52, "#40302f", 1, 0.8);
    body.wear(60, 55, [-84, -84, 80, -34]);
    body.dust(-54, -16, 0.9, "#a07c62");

    // Remote weapon station.
    const mount = sheet(-50, -122, 44, -84);
    mount.part([-30, -92, 28, 5], "steel", { top: 0.6, foot: 3 });
    mount.part([[-23, -92], [-21, -101], [-9, -101], [-7, -92]], "desert", { top: 0.6, foot: 3 });
    mount.part([-34, -109, 13, 12], "olive", { top: 0.6, foot: 3.2 });
    mount.seam(-32, -104, -23, -104, 0.4);
    mount.part([-20, -112, 26, 8], "black", { top: 0.3, foot: 3 });
    mount.stroke(6, -109, 34, -109, "#1d1e2a", 3);
    mount.stroke(6, -109, 32, -109, "#8f8b88");
    for (let j = 0; j < 4; j++) mount.rect(9 + j * 4, -108, 2, 1, "#12131f");
    mount.part([32, -111, 6, 5], "steel", { top: 0.2, foot: 3 });
    mount.part([-12, -105, 14, 10], "desert", { top: 0.6, foot: 3.2 });
    mount.rect(-2, -103, 3, 5, "#1d1e2a");
    mount.rect(-1, -102, 2, 2, "#e58f58");

    const [bodyArt, mountArt] = [body, mount].map((s) => s.bake());
    // A bump in the road throws the car into the air for a moment.
    const JUMP = 2.35,
      AIR = 0.5,
      LAND = JUMP + AIR;
    const drive = course((t) => 1.05 - 0.22 * smooth(LAND, LAND + 0.3, t) + 0.35 * smooth(LAND + 0.4, LAND + 1.6, t), 5.6);
    return {
      id: "eagle",
      name: "Eagle V",
      duration: 5.6,
      lamp: [86, -44],
      pose(t, { w, ground }) {
        const { x, speed, push } = drive(t, -112, w + 112);
        const f = (t - JUMP) / AIR,
          hop = f > 0 && f < 1 ? 13 * 4 * f * (1 - f) : 0;
        const slope = 0.0003 * push + 0.05 * smooth(-0.35, 0.1, f) * (1 - smooth(0.1, 0.95, f)) - 0.03 * smooth(0.5, 1, f) * (1 - smooth(1, 1.2, f)) + settle(t, LAND, 0.035, 10, 3.4);
        return {
          x, y: ground - hop, speed, push, travel: x, slope, hop, ground,
          squash: settle(t, LAND, 6.5, 12, 4.4), dust: t > LAND && t < LAND + 0.25 ? 1.6 : hop ? -3 : 0,
        };
      },
      draw(ctx, t, env) {
        const at = (s) => this.pose(s, env),
          pose = at(t);
        dustFrom(ctx, t, (s) => ({ ...at(s), y: env.ground }), [-68, 40], 13);
        fumes(ctx, t, at, [-94, -28], 4);
        placed(ctx, pose, () => this.body(ctx, t, pose));
        // Two rings of dust where the wheels come down.
        const age = t - LAND;
        if (age > 0 && age < 0.9) {
          const spot = at(LAND);
          ctx.save();
          for (let k = 0; k < 18; k++) {
            const side = k % 2 ? 1 : -1,
              from = spot.x + (k % 4 < 2 ? -53 : 55);
            ctx.globalAlpha = 0.55 * (1 - age / 0.9);
            ctx.fillStyle = k % 3 ? "#c9a08c" : "#8a6c6c";
            blob(ctx, from + side * (10 + 46 * (1 - Math.exp(-age * 5)) * hash(k, 1, 3)), env.ground - 2 - 26 * hash(k, 2, 3) * Math.sin(Math.min(1, age * 1.3) * 2.6), 1.5 + 4.5 * hash(k, 3, 3) * Math.min(1, age * 4));
          }
          ctx.restore();
        }
      },
      body(ctx, t, { travel, slope = 0, hop = 0, squash = 0 }) {
        ctx.save();
        ctx.translate(0, Math.round(hop));
        shadow(ctx, -82 + Math.round(hop), 84 - Math.round(hop));
        ctx.restore();
        const lift = Math.round((hop ? -2 : bump(travel * 1.2) * 2) + squash);
        aerial(ctx, -50, -84 + lift, 44, t, 1.3);
        aerial(ctx, -62, -80 + lift, 30, t + 1, 1.1, INK);
        rock(ctx, bodyArt, 0, lift, slope);
        // In the air the wheels drop out of their arches.
        axles.forEach((x) => roll(ctx, wheel, x, -18 + (hop > 1 ? Math.round(3 - slope * x) : -Math.max(0, Math.round(bump(travel + x) * 2))), travel));
        // The station keeps its aim while the car rocks.
        blit(ctx, mountArt, Math.round(Math.sin(t * 0.9) * 1.2), Math.round(lift * 0.5));
      },
    };
  }

  // ---- Rocket artillery ----
  function himars() {
    const wheel = wheelFrames(17, { rim: 0.58, lugs: 22, bolts: 10, material: "olive" });
    const axles = [-78, -40, 60];
    const frame = sheet(-104, -112, 100, 0);
    frame.part([-98, -38, 186, 9], "black", { top: 1.4, foot: 4 });
    frame.part([-4, -38, 26, 18], "olive", { top: 1, foot: 3.6 });
    frame.panel(-1, -35, 20, 12, 0.35);
    frame.part([-18, -36, 12, 14], "steel", { top: 0.7, foot: 4 });
    frame.part([-102, -36, 8, 6], "steel");
    frame.rect(-103, -35, 3, 4, "#e2553c");
    frame.part([-99, -30, 3, 18], "rubber", { ink: false });
    // Bed, turntable and the lifting arm's bearing.
    frame.part([-96, -44, 118, 7], "olive", { top: 0.8, foot: 3 });
    for (let x = -90; x < 18; x += 12) frame.seam(x, -43, x, -39, 0.4);
    frame.part([-72, -52, 44, 9], "steel", { top: 0.8, foot: 3.8 });
    frame.bolts(-68, -48, 7, 6);
    // Gear behind the cab.
    frame.part([20, -76, 14, 40], "olive", { top: 0.8, foot: 3.8 });
    frame.louvre(22, -73, 10, 12, 3);
    frame.part([23, -57, 8, 14], "steel", { top: 0.8, foot: 3.4 });
    for (const x of axles.slice(0, 2))
      for (let a = Math.PI * 1.06; a < Math.PI * 1.94; a += 0.015)
        for (let r = 19; r < 22.4; r += 0.5) frame.put(x + Math.cos(a) * r, -17 + Math.sin(a) * r, r > 21.6 ? "#7e8156" : r > 20 ? "#40493b" : INK);
    frame.wear(30, 61, [-94, -44, 18, -24]);
    frame.dust(-46, -12, 0.9);

    const cab = sheet(26, -112, 104, 0);
    // Armoured cab: flat plates, small windows and a sloping nose.
    cab.part([[34, -88], [38, -93], [66, -93], [73, -88], [87, -60], [90, -52], [90, -30], [34, -30]], "nato", { top: 0.6, foot: 3.6, right: 1 });
    cab.seam(36, -56, 88, -56, 0.35);
    cab.line(74, -87, 88, -58, (x, y) => { cab.tint(x - 1, y, 1.3); cab.tint(x - 2, y, 1.14); });
    cab.panel(39, -88, 27, 52, 0.6);
    cab.part([42, -85, 21, 18], "olive", { top: 0.6, foot: 2.6 });
    cab.glass([[45, -82], [60, -82], [60, -70], [45, -70]], 0.4);
    // Blast shutter folded above the windscreen.
    cab.glass([[69, -85], [73, -85], [84, -62], [69, -62]], 0.3);
    cab.part([[66, -91], [74, -91], [79, -82], [76, -81], [71, -87], [66, -87]], "olive", { top: 0.2, foot: 2 });
    cab.part([42, -62, 8, 3], "steel");
    cab.bolts(41, -52, 5, 5);
    cab.panel(42, -48, 20, 9, 0.25);
    cab.louvre(72, -52, 14, 9, 3);
    cab.number("142", 44, -46, "#efe3c4", 1, 0.85);
    cab.part([44, -97, 18, 5], "steel", { top: 0.8, foot: 3 });
    cab.stroke(70, -78, 76, -82, INK);
    cab.part([75, -84, 5, 12], "black", { top: 0.6, foot: 3 });
    cab.part([[70, -34], [94, -34], [95, -22], [90, -18], [80, -18]], "black", { top: 0.6, foot: 3.6 });
    cab.rect(87, -31, 6, 7, "#1d1e2a");
    cab.rect(88, -30, 5, 5, "#fff0bd");
    cab.rect(91, -29, 2, 3, "#ffffff");
    cab.rect(88, -24, 4, 2, "#ff9a45");
    cab.part([38, -31, 8, 11], "steel");
    cab.rect(39, -26, 6, 1, "#12131f");
    for (let a = Math.PI * 1.03; a < Math.PI * 1.97; a += 0.015)
      for (let r = 18; r < 23; r += 0.5) cab.put(60 + Math.cos(a) * r, -17 + Math.sin(a) * r, r > 22 ? "#a8a46b" : r > 20.5 ? "#40493b" : INK);
    cab.wear(36, 83, [36, -90, 86, -36]);
    cab.dust(-56, -14, 0.9);

    // The launcher turns around its rear bearing. u runs along the tubes.
    const OLIVE = RAMPS.olive,
      GREEN = ["#c4c98e", "#8d9a64", "#6a7b50", "#4d5f44", "#38483a", "#27332e"];
    const close = (v, at, wide = 0.6) => Math.abs(v - at) < wide;
    const pod = layers([
      { at: rect(-30, -5, 98, 5), ramp: RAMPS.steel, tone: 1.4, fall: 0.5, detail: (u) => (loop(u, 14) < 1 ? 1.4 : 0) },
      {
        at: rect(-34, -29, 100, 25), ramp: GREEN, pick: (u, v) => RAMPS_OF(u, v), tone: 0.7, fall: 3,
        detail: (u, v) => {
          // Six tubes in three visible rows, held by frames.
          if (u > 62.5) return close(loop(v + 4.5, 8), 0, 1) || close(loop(v + 4.5, 8), 8, 1) ? 1.6 : "#c9803f";
          if ([-33, -10, 14, 38, 61].some((at) => close(u, at, 1.7))) return -0.7;
          if ([-31, -8, 16, 40, 59].some((at) => close(u, at))) return 1.8;
          const row = loop(v + 4.5, 8);
          return row < 1 ? 1.9 : row > 5.8 ? -0.7 : 0.1;
        },
      },
      { at: rect(-20, -34, 74, 5.5), ramp: OLIVE, tone: 1, detail: (u) => (loop(u, 18) < 1 ? 1.6 : 0) },
      { at: rect(48, -37, 10, 5), ramp: RAMPS.steel, tone: 1 },
      { at: [[-8, -4], [6, -4], [2, 6], [-4, 6]], ramp: RAMPS.steel, tone: 1.4 },
    ]);
    function RAMPS_OF(u, v) {
      const n = Math.sin(u * 0.11 + 1.3) + Math.sin(u * 0.05 - v * 0.17) + 0.6 * Math.sin(u * 0.23 + v * 0.3);
      return n > 0.9 ? RAMPS.brown : GREEN;
    }
    const PIVOT = [-52, -50],
      UP = 0.82;
    const SHOTS = [6.2, 6.95, 7.7];
    const drive = course((t) => 1 - smooth(2.7, 4.2, t) + 1.15 * smooth(9.9, 11.8, t) + 1e-4, 14.5);
    const raised = (t) => UP * smooth(4.4, 5.8, t) * (1 - smooth(8.6, 9.9, t));
    const [frameArt, cabArt] = [frame, cab].map((s) => s.bake());
    // Rocket flight, measured from the mouth of its tube.
    const flight = (age) => 60 * age + 620 * age * age;
    const unit = {
      id: "himars",
      name: "HIMARS",
      duration: 14.5,
      // The pod goes up, locks, fires three times and comes down again.
      cues: [
        { at: 4.35, name: "hydraulics", vol: 0.42, rate: 1, cut: 9000 },
        { at: 5.72, name: "latch", vol: 0.4, rate: 1, cut: 9000 },
        ...SHOTS.map((at) => ({ at, name: "launcher", vol: 0.5, rate: 1, cut: 9000 })),
        { at: 8.55, name: "hydraulics", vol: 0.36, rate: 0.9, cut: 9000 },
        { at: 9.85, name: "latch", vol: 0.4, rate: 0.86, cut: 9000 },
      ],
      lamp: [91, -28],
      pose(t, { w, ground }) {
        const { x, speed, push } = drive(t, -120, w + 120);
        return {
          x, y: ground, speed, push, travel: x, raise: raised(t),
          slope: 0.00026 * push + settle(t, 4.05, -0.012) + SHOTS.reduce((s, at) => s + settle(t, at, 0.022, 12, 4.2), 0),
          rev: smooth(9.8, 10.2, t) * (1 - smooth(11, 12, t)),
        };
      },
      body(ctx, t, { travel, slope = 0, raise = 0 }) {
        shadow(ctx, -96, 88);
        const lift = Math.round(bump(travel) * 1.4);
        axles.forEach((x) => roll(ctx, wheel, x, -17 - Math.max(0, Math.round(bump(travel + x) * 2)), travel));
        const py = PIVOT[1] + lift - slope * PIVOT[0];
        if (raise > 0.03) {
          // Lifting rams.
          for (const [color, wide] of [[INK, 4], ["#99949a", 2]]) {
            ctx.fillStyle = color;
            const x1 = PIVOT[0] + 34 * Math.cos(raise),
              y1 = py - 34 * Math.sin(raise) - 2;
            for (let k = 0; k <= 40; k++) ctx.fillRect(Math.round(mix(-22, x1, k / 40) - wide / 2), Math.round(mix(-44, y1, k / 40) - wide / 2), wide, wide);
          }
        }
        rock(ctx, frameArt, 0, lift, slope);
        pod(ctx, PIVOT[0], py, -raise - slope);
        rock(ctx, cabArt, 0, lift, slope * 1.5, 40);
        aerial(ctx, 36, -92 + lift, 30, t, 0.9);
      },
      rocketAt(i, t, env) {
        const age = t - SHOTS[i];
        if (age < 0) return null;
        const from = unit.pose(SHOTS[i], env),
          c = Math.cos(UP),
          s = Math.sin(UP),
          row = -8.5 - 8 * i;
        const d = 74 + flight(age);
        return { x: from.x + PIVOT[0] + d * c - row * -s, y: from.y + PIVOT[1] - d * s + row * c + 16 * age * age, angle: -UP + 0.05 * age, age };
      },
      draw(ctx, t, env) {
        const at = (s) => unit.pose(s, env),
          pose = at(t);
        dustFrom(ctx, t, at, [-84, 30], 17);
        fumes(ctx, t, at, [27, -78], 14);
        // Back blast rolls over the ground behind the truck.
        SHOTS.forEach((s, i) => {
          const age = t - s;
          if (age < 0.02 || age > 3) return;
          const from = at(s);
          ctx.save();
          for (let k = 0; k < 22; k++) {
            const f = age / (1.5 + 1.5 * hash(k, i, 51));
            if (f >= 1) continue;
            const push = 1 - Math.exp(-age * 3.4);
            ctx.globalAlpha = 0.55 * (1 - f) ** 1.2;
            ctx.fillStyle = ["#fff0da", "#e6cfc0", "#c2abab", "#94828f"][Math.min(3, Math.floor(f * 4 + hash(k, 5, i)))];
            blob(ctx, from.x - 78 - push * (12 + 105 * hash(k, 1, i)), Math.min(env.ground - 2, from.y - 24 + push * 22 * (0.4 + hash(k, 2, i)) - age * (8 + 13 * hash(k, 3, i))), 3 + 12 * push * (0.5 + 0.7 * hash(k, 4, i)));
          }
          ctx.restore();
        });
        SHOTS.forEach((s, i) =>
          trail(ctx, t - s, {
            life: 2.7, every: 0.011, alpha: 0.7, size: [2, 8.5], tones: ["#fff0da", "#f1d8c8", "#d3bbb8", "#a896a2", "#827690"], rise: 3, wind: -6, spread: 11, seed: 60 + i, until: 1.05,
            at: (born) => unit.rocketAt(i, s + born, env),
          }),
        );
        placed(ctx, pose, () => unit.body(ctx, t, pose));
        SHOTS.forEach((s, i) => {
          const r = unit.rocketAt(i, t, env);
          if (!r || r.age > 1.1) return;
          const c = Math.cos(r.angle),
            q = Math.sin(r.angle);
          for (let k = -14; k <= 14; k++) {
            const wide = k > 9 ? 1 : 2;
            ctx.fillStyle = INK;
            ctx.fillRect(Math.round(r.x + k * c) - 1, Math.round(r.y + k * q) - 1, wide + 2, wide + 2);
          }
          for (let k = -13; k <= 13; k++) {
            ctx.fillStyle = k > 8 ? "#c8453c" : k < -9 ? "#6b7352" : "#e8e0cb";
            ctx.fillRect(Math.round(r.x + k * c), Math.round(r.y + k * q), k > 9 ? 1 : 2, k > 9 ? 1 : 2);
          }
        });
      },
      glow(ctx, t, env) {
        const pose = unit.pose(t, env);
        SHOTS.forEach((s, i) => {
          const r = unit.rocketAt(i, t, env);
          if (!r || r.age > 1.1) return;
          const c = Math.cos(r.angle),
            q = Math.sin(r.angle),
            long = Math.min(34 + 10 * hash(Math.floor(t * 40), i), flight(r.age) + 1);
          for (const [color, wide, f] of [["#ff7a32", 4.4, 1], ["#ffc266", 2.8, 0.7], ["#fffbe0", 1.5, 0.42]]) {
            ctx.fillStyle = color;
            for (let k = 0; k < long * f; k++) blob(ctx, r.x - (14 + k) * c, r.y - (14 + k) * q, wide * (1 - k / (long * f)) ** 0.7);
          }
          // Flame out of the open rear of the tube.
          if (r.age < 0.3) {
            const x = pose.x + PIVOT[0] - 34 * Math.cos(UP),
              y = pose.y + PIVOT[1] + 34 * Math.sin(UP) - 12;
            for (const [color, wide] of [["#ff7a32", 11], ["#ffc266", 7], ["#fffbe0", 4]]) {
              ctx.fillStyle = color;
              blob(ctx, x, y, wide * (1 - r.age / 0.32));
              blob(ctx, x - 9, y + 7, wide * 0.8 * (1 - r.age / 0.32));
            }
          }
        });
      },
      flash(t, env) {
        for (let i = SHOTS.length - 1; i >= 0; i--) {
          const r = unit.rocketAt(i, t, env);
          if (r && r.age < 0.6) return { x: r.x - 20 * Math.cos(UP), y: r.y + 20 * Math.sin(UP), power: 1.1 * (1 - r.age / 0.65), radius: 240 };
        }
        return null;
      },
    };
    return unit;
  }

  const units = [tank(), carrier(), truck(), articulated(), eagle(), himars()];
  for (const unit of units) unit.close = (ctx, t) => unit.body(ctx, t, { travel: t * 62, slope: 0.004 * Math.sin(t * 2.2), raise: 0.82 * smooth(-0.2, 0.6, Math.sin(t * 0.8)) });
  return Object.fromEntries(units.map((unit) => [unit.id, unit]));
}
