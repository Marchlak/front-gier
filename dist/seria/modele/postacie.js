"use strict";
// The patrol: a jointed skeleton dressed in small sprites, so running, kneeling and firing flow into one another.
function createPatrol() {
  const { INK, RAMPS, rgb, clamp, mix, hash, blotch, blit, loop } = pixelArt;
  const { smooth, course, blob } = motionArt;
  const { rect, layers, bone } = partArt;
  const TINTS = {
    // Urban camouflage, a red beret, dark skin and gas mask lenses.
    W: "#ece6e2", V: "#b9b2b6", U: "#7c7682", T: "#55515f", R: "#a32a38", S: "#d04a4e", Q: "#6b1d2c", B: "#8a4f35", L: "#b87148", N: "#5a3227", G: "#2c7a4a", E: "#7be8a4",
    k: "#10111c", a: "#23212a", b: "#38343a", c: "#544c4b", d: "#8e8067", s: "#be805d", t: "#f7b578", r: "#885337", n: "#5f392c", v: "#696450", w: "#979477", x: "#cec69f", y: "#f6e8be", z: "#fff7dd", m: "#383f38", o: "#616746", u: "#9c9964", j: "#585760", g: "#81899b", q: "#573f30", l: "#976741", f: "#c18c51", h: "#e4b872" };
  const FACES = [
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
      ".kabxwddwxakaxxwxk..",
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
  const SKIN = ["#ffd3a3", "#f4ae78", "#d28a5d", "#a86747", "#7b4939", "#54323a"],
    LEATHER = ["#e3ad74", "#b27a4a", "#875a3b", "#634335", "#463230", "#2f2529"],
    PLAID = ["#f08a68", "#c8543f", "#a03f36", "#7a3333", "#562c33", "#3c242c"],
    CHAR = ["#8d8a8c", "#5d5b63", "#45444f", "#343440", "#282832", "#1d1d27"];
  const every = (u, step, wide = 1) => loop(u, step) < wide;

  // ---- Fabrics ----
  const camo = (ramps, seed) => (u, v) => {
    const n = blotch(u / 5 + seed, v * 1.6 + seed * 3, seed) * 0.7 + blotch(u / 2.4, v * 3, seed + 5) * 0.3;
    return n > 0.6 ? ramps[1] : n < 0.35 ? ramps[2] : ramps[0];
  };
  const crease = (u, v, seed) => (hash(Math.floor(u / 2.2), Math.floor(v * 1.4 + 9), seed) > 0.72 ? 0.8 : 0);
  function leg(ramps, seed, far, pad, boots = LEATHER) {
    const cloth = camo(ramps, seed),
      dark = far ? 1.35 : 0;
    return {
      thigh: bone(13, 5, 4.1, {
        dark,
        paint: (u, v, f) => {
          // Cargo pocket on the side.
          if (!far && u > 4 && u < 10.4 && v > -0.55 && v < 0.5) {
            if (u < 5 || u > 9.6 || v > 0.3) return [cloth(u, v), 1.6];
            return [cloth(u, v), v < -0.3 ? -1.1 : -0.3];
          }
          return [cloth(u, v), crease(u, v, seed) + (f > 0.85 ? 0.5 : 0)];
        },
      }),
      shin: bone(13, 3.9, 2.9, {
        dark,
        bulge: (f) => 0.9 * Math.sin(Math.min(1, f * 1.5) * Math.PI),
        paint: (u, v, f) => {
          if (u < 3.6 && v < 0.75) return [pad, u < -2.6 || u > 2.8 ? 1.2 : v < 0 ? -0.8 : 0];
          if (f > 0.86) return [boots, every(u, 2) ? 1.2 : 0.4];
          return [cloth(u + 20, v), crease(u, v, seed + 2) + (f > 0.7 ? 0.6 : 0)];
        },
      }),
      boot: layers([
        { at: [[-3.4, -4.5], [2.6, -4.5], [3.4, -1.4], [7.6, 0], [9, 2], [9, 4], [-4, 4], [-4, 0]], ramp: boots, tone: far ? 3.4 : 2.1, detail: (u, v) => (v > 2.6 ? "#15151f" : u > 0.4 && u < 3.4 && v < 0 && every(v, 1.6, 0.8) ? 1.6 : v > 1.6 ? 1.2 : 0) },
      ]),
    };
  }

  // ---- Heads: the known faces, lit by the same sun as everything else ----
  function head(rows, { lift = 0 } = {}) {
    const h = rows.length;
    const key = (x, y) => (rows[y]?.[x] && TINTS[rows[y][x]] ? rows[y][x] : null);
    const canvas = document.createElement("canvas");
    canvas.width = 22;
    canvas.height = h + 2;
    const g = canvas.getContext("2d"),
      image = g.createImageData(22, h + 2);
    const hollow = (x, y) => !key(x, y) || key(x, y) === "k";
    for (let y = 0; y < h; y++)
      for (let x = 0; x < rows[y].length; x++) {
        const k = key(x, y);
        if (!k) continue;
        let color = [...rgb(TINTS[k])];
        const blend = (goal, f) => (color = color.map((c, i) => mix(c, goal[i], f)));
        if (k !== "k") {
          // Warm edge towards the sun, violet shade on the side away from it.
          if (hollow(x, y - 1) && y < h * 0.4) blend([255, 226, 176], 0.42);
          else if (hollow(x + 1, y) && x > 11) blend([255, 206, 150], 0.34);
          else if (hollow(x - 1, y) && x < 8) blend([26, 24, 44], 0.35);
          blend([26, 24, 44], 0.24 * clamp((y / h - 0.55) * 1.6, 0, 1) * (x < 11 ? 1 : 0.5));
        }
        image.data.set([...color, 255], ((y + 1) * 22 + x + 1) * 4);
      }
    g.putImageData(image, 0, 0);
    return { canvas, x: -11, y: -h - 1 + lift };
  }
  // Loose hair, scarf ends and straps: each strand trails behind the movement.
  function strand(ctx, x, y, long, t, { drag, bounce, seed, tones, wide = 1 }) {
    for (let j = 0; j < long; j++) {
      const f = j / long;
      const X = Math.round(x - drag * f ** 1.4 + Math.sin(t * 6.5 - f * 3 + seed) * f * (0.7 + 0.12 * drag)),
        Y = Math.round(y + j * (1 - 0.028 * drag * f) - bounce * f);
      ctx.fillStyle = INK;
      ctx.fillRect(X - 1, Y, wide + 2, 1);
      if (j === long - 1) ctx.fillRect(X, Y + 1, wide, 1);
      ctx.fillStyle = tones[j < 3 ? 0 : (j + seed) % 5 < 1 ? 0 : j % 4 === 3 ? 2 : 1];
      ctx.fillRect(X, Y, wide, 1);
    }
  }

  // ---- Weapons: the origin is the pistol grip, u points along the barrel ----
  const TAN = RAMPS.sand,
    OD = RAMPS.olive;
  const grip = { at: [[-2.4, 0], [1.6, 0], [0.2, 5.4], [-3.4, 5]], ramp: CHAR, tone: 2.6 };
  const weapons = {
    carbine: {
      muzzle: [31, -2], fore: [13.6, 2.4], stock: 11,
      art: layers([
        { at: rect(17, -3, 6, 1.8), ramp: CHAR, tone: 2 },
        { at: rect(21.5, -3.9, 9.5, 3.7), ramp: CHAR, tone: 1.6, fall: 2, detail: (u) => (every(u, 3) ? 0.9 : 0) },
        { at: [[-12, -3.6], [-5, -3.6], [-5, -0.8], [-8.4, 0.2], [-12, 3]], ramp: CHAR, tone: 1.8 },
        grip,
        { at: [[3, 0], [7.4, 0], [9.2, 7.4], [5.4, 8.4]], ramp: CHAR, tone: 1.9, detail: (u, v) => (every(v, 2.2, 0.8) ? 1 : 0) },
        { at: rect(12.6, -0.6, 2.4, 5), ramp: CHAR, tone: 2.4 },
        { at: rect(-5.4, -4.4, 13.6, 4.8), ramp: TAN, tone: 1.7, fall: 2, detail: (u, v) => (u > 0 && u < 4 && v > -3 && v < -1.6 ? 2 : 0) },
        { at: rect(7.6, -4.4, 11, 4), ramp: TAN, tone: 1.3, fall: 2, detail: (u, v) => (every(u, 2.4, 0.9) && v > -3.4 ? 1.7 : 0) },
        { at: rect(11, -6, 5, 2), ramp: CHAR, tone: 1.4 },
        { at: rect(-1, -8.8, 7.4, 4.8), ramp: CHAR, tone: 1.3, detail: (u, v) => (u > 4.8 && v < -5.6 ? "#ff9a5c" : 0) },
      ]),
    },
    launcher: {
      muzzle: [23, -2.4], fore: [14.4, 3], stock: 13,
      art: layers([
        { at: rect(-14, -3, 8, 2.4), ramp: CHAR, tone: 1.8 },
        { at: rect(-15.4, -4.8, 2.8, 7.6), ramp: CHAR, tone: 2 },
        grip,
        { at: [[12.8, 0], [16, 0], [15.8, 6.2], [13, 6.2]], ramp: CHAR, tone: 2.2 },
        { at: rect(9, -4.9, 14, 5.2), ramp: CHAR, tone: 1.1, fall: 2.4, detail: (u) => (u > 21.4 ? "#0d0e16" : near(u, 11.5, 0.6) ? 1 : 0) },
        { at: rect(-7, -5, 7, 5.4), ramp: OD, tone: 1.9, fall: 2 },
        { at: [[-1.6, -6.6], [0, -8.2], [8.6, -8.2], [10.2, -6.6], [10.2, 3.2], [8.6, 4.8], [0, 4.8], [-1.6, 3.2]], ramp: OD, tone: 0.9, fall: 3, detail: (u, v) => (every(v + 0.6, 3.2, 1) ? 1.7 : u > 8.4 || u < -0.2 ? 0.8 : 0) },
        { at: rect(0.4, -12, 7, 3.8), ramp: CHAR, tone: 1.4, detail: (u, v) => (u > 5.8 && v < -9.4 ? "#ff9a5c" : 0) },
      ]),
    },
    rifle: {
      muzzle: [43, -2], fore: [14.5, 1], stock: 14,
      art: layers([
        { at: rect(20, -3.1, 14, 1.9), ramp: CHAR, tone: 1.6 },
        { at: rect(33, -4, 10, 3.8), ramp: CHAR, tone: 1.5, fall: 2, detail: (u) => (every(u, 3.3) ? 1 : 0) },
        { at: rect(15, -0.9, 9, 1.8), ramp: CHAR, tone: 2.2 },
        { at: [[-15, -4.2], [-5, -4.2], [-4, -1], [-9, 0.2], [-10.6, 3.4], [-15, 3.4]], ramp: TAN, tone: 1.6, detail: (u) => (u < -13.4 ? "#2c2b39" : 0) },
        grip,
        { at: rect(3.6, 0, 5, 4.6), ramp: CHAR, tone: 2 },
        { at: rect(-5.4, -4.8, 14.8, 5), ramp: TAN, tone: 1.6, fall: 2, detail: (u, v) => (u > -2 && u < 4 && v < -2.6 ? "#4e4e5e" : 0) },
        { at: rect(9, -4, 12, 3.8), ramp: TAN, tone: 1.4, fall: 2, detail: (u, v) => (every(u, 3.4, 1.5) && v > -3 && v < -1.2 ? 2.2 : 0) },
        { at: rect(-0.4, -6.2, 1.8, 1.6), ramp: CHAR, tone: 2 },
        { at: rect(7, -6.2, 1.8, 1.6), ramp: CHAR, tone: 2 },
        { at: rect(-3.4, -8.8, 14, 2.9), ramp: CHAR, tone: 1, fall: 2.4 },
        { at: rect(-5, -9.6, 3.6, 4.4), ramp: CHAR, tone: 1.4 },
        { at: rect(9.4, -10, 5, 5.2), ramp: CHAR, tone: 1.2, detail: (u) => (u > 13 ? "#8fd3d6" : 0) },
      ]),
    },
  };
  function near(v, at, wide = 0.5) {
    return Math.abs(v - at) < wide;
  }

  // ---- Clothing of the upper body: the origin is the hip joint ----
  const pouch = (u, v, du, dv, ramp, tone = 1.7) => ({ at: rect(u, v, du, dv), ramp, tone, fall: 1.2, detail: (a, b) => (b < v + 2.2 ? -0.9 : near(b, v + 2.8, 0.6) ? 1.4 : near(a, u + du / 2, 0.6) && b < v + 4 ? 1.2 : 0) });
  const webbing = (from) => (u, v) => (every(v - from, 3, 0.9) ? 1.1 : every(u, 3, 0.8) ? 0.4 : 0);
  function torso({ shirt, vest, belt, extra = [], back = [] }) {
    return layers([
      ...back,
      { at: [[-8, 3], [-8.6, -12], [-7.4, -19], [-3, -23.6], [4, -23.6], [8.4, -18], [9, -8], [8, 3]], ramp: shirt[0], pick: camo(shirt, 3), tone: 1.9 },
      { at: [[-1, -26], [6, -26], [7, -21], [-3, -21]], ramp: shirt[0], tone: 2.8 },
      // Plates, side band and shoulder strap.
      { at: [[-9.6, -4], [-10, -17], [-7, -21], [-4, -20], [-4, -4]], ramp: vest, tone: 2, detail: webbing(-18) },
      { at: rect(-6, -11, 9, 8), ramp: vest, tone: 2.4, detail: webbing(-11) },
      { at: [[0, -3], [0, -18], [3, -21], [8, -20], [10.4, -14], [10.4, -4], [8, -2.6]], ramp: vest, tone: 1.5, detail: webbing(-20) },
      { at: [[-7, -20], [-3.6, -24.4], [4, -24], [5, -20.4], [2, -21.4], [-3, -21]], ramp: vest, tone: 0.9 },
      { at: [[-9, -1.6], [9.4, -1.6], [9, 2.6], [-8.6, 2.6]], ramp: belt, tone: 2, detail: (u, v) => (u > 4 && u < 7 && v > -1 && v < 2 ? "#c9b98a" : every(u, 4, 0.8) ? 1 : 0) },
      ...extra,
    ]);
  }
  const bag = (list) => layers(list);
  const glove = (ramp, tone = 1.6) => layers([{ at: [[-2.6, -2.6], [2.4, -2.8], [3.2, -0.6], [2.6, 2.6], [-1.8, 2.8], [-2.8, 1]], ramp, tone, detail: (u, v) => (v > 0 && every(u, 1.8, 0.8) ? 1 : 0) }]);

  const KHAKI = RAMPS.khaki;
  const men = {
    knight: {
      name: "Knight", stride: 77, start: 0.56, gun: weapons.carbine, face: head(FACES[1], { lift: 3 }), neck: [2.4, -21.5],
      near: leg([KHAKI, OD, RAMPS.brown], 5, false, OD), far: leg([KHAKI, OD, RAMPS.brown], 9, true, OD),
      torso: torso({
        shirt: [KHAKI, OD, RAMPS.brown], vest: OD, belt: KHAKI,
        extra: [pouch(-0.4, -9.4, 3.6, 7.2, OD, 1.5), pouch(3.2, -9.4, 3.6, 7.2, OD, 1.3), pouch(6.8, -9, 3.6, 6.6, OD, 1.2), { at: rect(4, -17.4, 5, 3), ramp: KHAKI, tone: 0.8, detail: (u, v) => (near(v, -16, 0.6) ? 2 : 0) }, pouch(-6.4, -9, 4.6, 6.4, KHAKI)],
      }),
      pack: bag([
        { at: [[-10, -11], [-8, -13], [2, -13], [3, 9], [-9, 9], [-11, 6]], ramp: OD, tone: 1.8, detail: (u, v) => (near(v, -5) || near(v, 3) ? 1.5 : near(u, -5, 0.6) ? 1 : 0) },
        { at: rect(-10.6, -3, 7, 8.6), ramp: KHAKI, tone: 1.8, detail: (u, v) => (near(v, -1.4, 0.6) ? 1.6 : 0) },
        { at: [[-9, -16.6], [2, -16.6], [3, -12.4], [-10, -12.4]], ramp: KHAKI, tone: 1.2, detail: (u) => (every(u, 4, 0.9) ? 1.4 : 0) },
      ]),
      upper: bone(10.6, 4.3, 3.6, { paint: (u, v) => [camo([KHAKI, OD, RAMPS.brown], 7)(u, v), crease(u, v, 3) + (near(u, 3, 1.6) && v < 0.2 && v > -0.6 ? -0.7 : 0)] }),
      fore: bone(10.2, 3.5, 2.7, { paint: (u, v) => (u < 2.4 ? [CHAR, 0] : [camo([KHAKI, OD, RAMPS.brown], 8)(u, v), crease(u, v, 5)]) }),
      upperFar: bone(10.6, 4, 3.4, { dark: 1.4, paint: (u, v) => [KHAKI, crease(u, v, 4)] }),
      foreFar: bone(10.2, 3.3, 2.6, { dark: 1.2, paint: (u, v) => [KHAKI, crease(u, v, 6)] }),
      hand: glove(CHAR, 1.4),
      hair: [[-3, 3, 26], [-7, 6, 24], [5, 5, 21]],
      fringe: [[-8, 6, 20], [-6, 3, 22], [-4, 1, 20], [7, 3, 18], [9, 6, 15]],
      antenna: [-9, -13, 23],
    },
    bigpipe: {
      name: "Big Pipe", stride: 80, start: 0.21, gun: weapons.launcher, face: head(FACES[0], { lift: 4 }), neck: [2.6, -21.5],
      near: leg([CHAR, OD, RAMPS.black], 14, false, CHAR), far: leg([CHAR, OD, RAMPS.black], 17, true, CHAR),
      torso: torso({
        shirt: [CHAR, CHAR, RAMPS.black], vest: OD, belt: LEATHER,
        extra: [
          // 40 mm rounds across the chest.
          ...[0, 1, 2, 3].map((i) => ({ at: rect(-0.6 + i * 2.9, -10, 2.7, 7), ramp: i % 2 ? TAN : OD, tone: 1.4, detail: (u, v) => (v < -7.6 ? "#e0a54a" : near(v, -6.8, 0.6) ? 2 : 0) })),
          { at: rect(-1, -5.4, 12, 1.8), ramp: LEATHER, tone: 1.8 },
          { at: rect(4.4, -17.6, 4.6, 3.4), ramp: CHAR, tone: 1, detail: (u, v) => (near(u, 6.6, 0.6) || near(v, -16, 0.6) ? "#e8e0c8" : 0) },
          pouch(-7, -8.6, 5, 6.6, OD),
        ],
      }),
      pack: bag([
        { at: [[-10, -10], [-8, -12], [2, -12], [3, 7], [-9, 7], [-11, 4]], ramp: OD, tone: 2, detail: (u, v) => (near(v, -4) ? 1.5 : near(u, -6, 0.6) ? 1 : 0) },
        { at: [[-11, 6], [2, 6], [3, 8], [3, 11], [1, 12.6], [-10, 12.6], [-12, 11], [-12, 8]], ramp: KHAKI, tone: 1.4, fall: 2, detail: (u) => (near(u, -8, 0.8) || near(u, -1, 0.8) ? 1.8 : 0) },
        ...[0, 1, 2].map((i) => ({ at: rect(-9.6 + i * 3.6, -15, 3.2, 5), ramp: TAN, tone: 1.4, detail: (u, v) => (v < -13.2 ? "#e0a54a" : 0) })),
      ]),
      upper: bone(10.6, 4.4, 3.8, { paint: (u, v) => (u < 4.4 ? [CHAR, u > 3.4 ? 1.4 : 0] : [SKIN, tattoo(u, v)]) }),
      fore: bone(10.2, 3.9, 2.8, { paint: (u, v) => (u > 8.4 ? [CHAR, 0] : [SKIN, tattoo(u + 11, v)]) }),
      upperFar: bone(10.6, 4.2, 3.6, { dark: 1.3, paint: (u, v) => (u < 4.4 ? [CHAR, 0] : [SKIN, tattoo(u, v)]) }),
      foreFar: bone(10.2, 3.7, 2.7, { dark: 1.1, paint: (u, v) => [SKIN, tattoo(u, v)] }),
      hand: glove(CHAR, 1.2),
      hair: [[-9, 11, 13], [-8, 12, 11], [-7, 13, 12]],
      fringe: [],
      pipe: true,
    },
    birdeye: {
      name: "Birdeye", stride: 74, start: 0.05, gun: weapons.rifle, face: head(FACES[2], { lift: 3 }), neck: [2.4, -21.5],
      near: leg([RAMPS.brown, KHAKI, LEATHER], 22, false, KHAKI), far: leg([RAMPS.brown, KHAKI, LEATHER], 26, true, KHAKI),
      torso: torso({
        shirt: [PLAID, PLAID, PLAID], vest: KHAKI, belt: LEATHER,
        extra: [pouch(0.4, -9.6, 4.6, 7.4, KHAKI, 1.2), pouch(5.4, -9.4, 4.8, 7, KHAKI, 1), { at: rect(2.6, -17.6, 3, 5), ramp: CHAR, tone: 1.4, detail: (u, v) => (v < -16.4 ? "#72c9bf" : 0) }, pouch(-6.6, -8.8, 5, 6.6, LEATHER, 1.6)],
      }),
      pack: bag([
        { at: [[-11, -15], [-9, -17], [1, -17], [3, 9], [-9, 10], [-12, 7]], ramp: LEATHER, tone: 1.7, detail: (u, v) => (near(v, -7) || near(v, 2) ? 1.5 : near(u, -7, 0.6) ? 1 : 0) },
        { at: rect(-11.6, -5, 7.6, 9), ramp: KHAKI, tone: 1.6, detail: (u, v) => (near(v, -3, 0.6) ? 1.6 : near(u, -8, 0.7) && v < 0 ? 1.4 : 0) },
        { at: [[-11, -21], [1, -21], [3, -19], [3, -17], [-12, -16.6], [-12, -19]], ramp: OD, tone: 1.2, fall: 2, detail: (u) => (near(u, -8, 0.8) || near(u, -1, 0.8) ? 1.8 : 0) },
      ]),
      upper: bone(10.6, 4.2, 3.6, { paint: plaid }),
      fore: bone(10.2, 3.5, 2.8, { paint: (u, v) => (u > 8 ? [PLAID, 1.6] : plaid(u + 11, v)) }),
      upperFar: bone(10.6, 4, 3.4, { dark: 1.4, paint: plaid }),
      foreFar: bone(10.2, 3.4, 2.7, { dark: 1.2, paint: plaid }),
      hand: glove(SKIN, 1.6),
      hair: [],
      fringe: [],
      scarf: [["#d8a862", "#a8743f", "#6e4a30"], 15],
      antenna: [-10, -18, 30],
    },
  };
  // The scavenger: tracksuit with three stripes, fur hat, cheap carbine.
  const NAVY = ["#b9c4dc", "#6a80b0", "#4a5f93", "#374873", "#293555", "#1d253d"];
  const USHANKA = [
    "......kkkkkkkkk.....",
    "....kkoouuouuookk...",
    "...koouuouuouuouok..",
    "..kmooooooooooooook.",
    "..kmmommomommomoook.",
    ".kqqlqllqllkfllflflk",
    ".kqlqlllqlfllflflffk",
    ".kqqlqllqlllfllfllfk",
    ".kqlqllkkkkkkkkkkkk.",
    ".kqqlqlkstttttstttk.",
    ".kqlqqlksnnnttnnnk..",
    ".kqqlqlkstzkttzkttk.",
    ".kqlqllkrsttttrrttk.",
    "..kqqlqkrssttstrrtk.",
    "..kqlqlkrccsttccck..",
    "...kqkkkcrckkkkcrk..",
    "....kk.kbcccrccck...",
    ".......kkbbcbccbk...",
    ".........kkkkkkk....",
  ];
  const stripes = (u, v) => [NAVY, 0].slice(near(v, -0.42, 0.11) || near(v, 0, 0.11) || near(v, 0.42, 0.11) ? 2 : 0);
  const striped = (cuff) => (u, v) => {
    if (cuff && u > cuff) return [NAVY, 1.2];
    return stripes(u, v).length ? [NAVY, crease(u, v, 12) * 0.6] : "#efe6d2";
  };
  const scavLegs = (far) => {
    const base = leg([NAVY, NAVY, NAVY], 31, far, NAVY),
      dark = far ? 1.35 : 0;
    return { boot: layers([{ at: [[-3.4, -3], [2.4, -3], [4, -0.6], [8, 0.6], [9, 2.2], [9, 4], [-4, 4], [-4, 0]], ramp: ["#fff6e2", "#e6ddcd", "#c4bdb8", "#96929a", "#6b6a78", "#4a4a5c"], tone: far ? 3 : 1.4, detail: (u, v) => (v > 2.8 ? "#3a3a48" : near(u, 2.4, 0.5) || near(u, 4.6, 0.5) ? 2.4 : 0) }]),
      thigh: far ? base.thigh : bone(13, 4.8, 4, { dark, paint: striped() }), shin: far ? base.thigh && bone(13, 3.8, 2.9, { dark, paint: (u, v) => [NAVY, crease(u, v, 14)] }) : bone(13, 3.8, 2.9, { dark, paint: striped(11.4) }) };
  };
  const scav = {
    name: "Scav", stride: 72, start: 0.3, face: head(USHANKA, { lift: 3 }), neck: [2.4, -21.5],
    near: scavLegs(false), far: scavLegs(true),
    torso: torso({ shirt: [NAVY, NAVY, NAVY], vest: LEATHER, belt: CHAR, extra: [pouch(0, -9.4, 4.6, 7, LEATHER, 1.6), pouch(5, -9.2, 4.6, 6.8, LEATHER, 1.4)] }),
    pack: bag([
      { at: [[-9, -10], [-7, -12], [2, -12], [3, 8], [-8, 9], [-11, 6]], ramp: KHAKI, tone: 1.7, detail: (u, v) => (near(v, -4) ? 1.5 : near(u, -3, 0.6) ? 1 : 0) },
      { at: rect(-9.4, 0, 6, 6), ramp: LEATHER, tone: 1.6, detail: (u, v) => (near(v, 1.6, 0.6) ? 1.6 : 0) },
    ]),
    upper: bone(10.6, 4.2, 3.6, { paint: striped() }), fore: bone(10.2, 3.5, 2.8, { paint: striped(8.8) }),
    upperFar: bone(10.6, 4, 3.4, { dark: 1.4, paint: (u, v) => [NAVY, crease(u, v, 4)] }), foreFar: bone(10.2, 3.4, 2.7, { dark: 1.2, paint: (u, v) => [NAVY, crease(u, v, 6)] }),
    hand: glove(SKIN, 1.4), hair: [], fringe: [],
    gun: {
      muzzle: [22, -2], fore: [11.4, 1.6], stock: 9,
      art: layers([
        { at: rect(15, -2.8, 5, 1.6), ramp: CHAR, tone: 1.8 }, { at: rect(19, -3.6, 3.4, 3.2), ramp: CHAR, tone: 1.4 },
        { at: [[-13, -3], [-5, -3.2], [-5, -0.8], [-10, 1], [-13, 2.6]], ramp: LEATHER, tone: 1.4 }, grip,
        { at: [[2.6, 0], [6.6, 0], [10, 6], [7, 8.6]], ramp: RAMPS.rust, tone: 1.8 },
        { at: rect(-5.4, -4, 12.6, 4.4), ramp: CHAR, tone: 1.5, fall: 2 }, { at: rect(7, -4, 8.6, 4.2), ramp: LEATHER, tone: 1, fall: 2.2 }, { at: rect(5, -5.6, 2, 2), ramp: CHAR, tone: 1.6 },
      ]),
    },
  };

  // ---- The captain: boonie hat, mutton chops, a carbine and a cigar ----
  const BOONIE = [
    "......kkkkkkkk.......",
    "....kkuuuuxuuukk.....",
    "...kouuuuuuuxuuuk....",
    "...koouuuuuuuuuuk....",
    "...kooooouuuoouuk....",
    "...kmmmkmmmkmmmmk....",
    ".kkkoouuuuuuuuuukkkk.",
    "kouuuuuuuuuuuuxxxxxuk",
    "kmmooooooooooouuuuuuk",
    ".kkmmmmmmmmmmmmmmmkk.",
    "...kqlrssssssssssk...",
    "...kqqqqqstsqqqqk....",
    "...kqlskzkttskzkttk..",
    "...kqqrsstttssrttk...",
    "...kqqqrstttttrqqk...",
    "...kqlqqqlqqlqqqqk...",
    "...kqqqlqqqqqqqlqk...",
    "...kqqqskrrrrrsqqk...",
    "....kqqsstttttqkk....",
    ".....kkkrsssssk......",
    "........kkkkkk.......",
  ];
  const SLATE = ["#c3c9c4", "#87928f", "#65716f", "#4d5859", "#394346", "#262e36"];
  const FLAG = (u, v) => {
    // Union Jack patch on the sleeve, three pixels high.
    const x = u - 3,
      y = v * 4 + 1.6;
    if (x < 0 || x > 5 || y < 0 || y > 3.4) return null;
    if (near(y, 1.7, 0.6) || near(x, 2.5, 0.6)) return "#c8453c";
    return near(y, 1.7, 1.1) || near(x, 2.5, 1.2) ? "#f4e8d2" : "#37487a";
  };
  const captain = {
    name: "Kapitan Price", stride: 78, start: 0.12, face: head(BOONIE, { lift: 3 }), neck: [2.4, -21.5],
    near: leg([KHAKI, RAMPS.olive, KHAKI], 41, false, CHAR), far: leg([KHAKI, RAMPS.olive, KHAKI], 45, true, CHAR),
    torso: torso({
      shirt: [SLATE, SLATE, SLATE], vest: TAN, belt: LEATHER,
      extra: [
        pouch(-0.2, -9.6, 3.6, 7.4, TAN, 1.6), pouch(3.4, -9.6, 3.6, 7.4, TAN, 1.3), pouch(7, -9.2, 3.4, 6.8, TAN, 1.1),
        // Smoke grenade, radio on the shoulder, olive scarf.
        { at: rect(-5.6, -10.4, 3.4, 7), ramp: OD, tone: 1.2, detail: (u, v) => (v < -8.8 ? "#8b8fa0" : near(v, -7, 0.6) ? "#f0a24a" : 0) },
        { at: rect(4.6, -18, 3.6, 5.6), ramp: CHAR, tone: 1.2, detail: (u, v) => (v < -16.8 ? "#7dffb0" : near(v, -14.4, 0.5) ? 1.6 : 0) },
        { at: [[-4.6, -24.6], [6.4, -25], [8.4, -21.4], [5, -19], [0, -18.4], [-5.4, -21]], ramp: OD, tone: 0.9, fall: 1.8, detail: (u, v) => (loop(u + v, 4) < 1 ? -1.2 : loop(u - v, 4) < 1 ? 1.2 : 0) },
      ],
    }),
    pack: bag([
      { at: [[-10, -12], [-8, -14], [1, -14], [3, 7], [-9, 8], [-11, 5]], ramp: KHAKI, tone: 1.8, detail: (u, v) => (near(v, -5) || near(v, 2) ? 1.5 : near(u, -5, 0.6) ? 1 : 0) },
      { at: rect(-10.8, -8, 6.6, 8), ramp: CHAR, tone: 1.6, detail: (u, v) => (near(v, -6, 0.6) && u < -7 ? "#ffb04a" : near(v, -3.4, 0.6) ? 1.4 : 0) },
      { at: [[-10, 7], [2, 7], [3, 10], [1, 12.4], [-9, 12.4], [-11, 10]], ramp: OD, tone: 1.3, fall: 2, detail: (u) => (near(u, -7, 0.8) || near(u, -1, 0.8) ? 1.8 : 0) },
    ]),
    upper: bone(10.6, 4.3, 3.7, { paint: (u, v) => FLAG(u, v) ?? [SLATE, u > 8.6 ? 1.4 : crease(u, v, 3)] }),
    fore: bone(10.2, 3.7, 2.8, { paint: (u) => (u < 1.6 ? [SLATE, 1] : u > 8.6 ? [CHAR, 0] : near(u, 7.2, 0.7) ? "#2b3145" : [SKIN, u < 5 ? 0.5 : 0]) }),
    upperFar: bone(10.6, 4.1, 3.5, { dark: 1.4, paint: (u, v) => [SLATE, crease(u, v, 4)] }),
    foreFar: bone(10.2, 3.5, 2.7, { dark: 1, paint: (u) => (u < 1.6 ? [SLATE, 1] : [SKIN, 0]) }),
    hand: glove(LEATHER, 1.2), hair: [], fringe: [], antenna: [-9, -15, 27],
    gun: {
      muzzle: [37, -2], fore: [13.8, 2.2], stock: 12,
      art: layers([
        { at: rect(18, -3, 7, 1.8), ramp: CHAR, tone: 1.8 },
        { at: rect(24, -4.1, 13, 4.1), ramp: CHAR, tone: 1, fall: 2.6, detail: (u) => (near(u, 25.4, 0.6) || near(u, 35.4, 0.6) ? 1.2 : 0) },
        { at: [[-13, -3.8], [-5, -3.6], [-5, -0.8], [-9, 0.2], [-13, 3.2]], ramp: CHAR, tone: 1.5, detail: (u) => (every(u, 3, 0.8) ? 0.9 : 0) },
        grip,
        { at: [[3, 0], [7.4, 0], [9.6, 7.6], [5.6, 8.8]], ramp: RAMPS.steel, tone: 1.9, detail: (u, v) => (every(v, 2.2, 0.8) ? 1 : 0) },
        { at: rect(12.6, -0.4, 2.6, 5.2), ramp: CHAR, tone: 2.2 },
        { at: rect(-5.4, -4.4, 13.6, 4.8), ramp: CHAR, tone: 1.2, fall: 2, detail: (u, v) => (u > 0 && u < 4 && v > -3 && v < -1.6 ? "#8b8fa0" : 0) },
        { at: rect(7.6, -4.6, 11.4, 4.4), ramp: CHAR, tone: 1, fall: 2.4, detail: (u, v) => (every(u, 2.4, 0.9) && v > -3.6 ? 1.5 : 0) },
        // Lamp under the barrel and a scope on top.
        { at: rect(17, 0, 5, 2.6), ramp: CHAR, tone: 1.5, detail: (u) => (u > 20.8 ? "#fff3cf" : 0) },
        { at: rect(-1.4, -9.2, 9.6, 3.6), ramp: CHAR, tone: 1, fall: 2.2, detail: (u) => (u > 7 ? "#8fd3d6" : near(u, 3.4, 0.7) ? 1.4 : 0) },
        { at: rect(0.6, -5.8, 5, 1.8), ramp: CHAR, tone: 2 },
      ]),
    },
  };
  const headOf = (man, pose) => {
    const c = Math.cos(pose.lean),
      s = Math.sin(pose.lean),
      [u, v] = man.neck;
    return [Math.round(pose.hip[0] + u * c - v * s + pose.head[0]), Math.round(pose.hip[1] + u * s + v * c + pose.head[1] + 1)];
  };

  function tattoo(u, v) {
    return blotch(u / 1.9, v * 2.6, 61) > 0.6 ? 2.1 : 0;
  }
  function plaid(u, v) {
    const across = loop(u, 5),
      along = loop(v * 3.4 + 9, 4);
    if (across < 1) return ["#ead0a6", 0][0];
    return [across > 3.4 || along < 1 ? CHAR : PLAID, across > 2.4 && along > 2 ? -0.5 : 0.1];
  }

  // ---- Movement ----
  // Ankle over one stride: height, foot angle and place, joined by a smooth curve.
  const SWING = [
    [0.34, -13, -9.4, 0.85], [0.42, -19, -14, 1.35], [0.52, -17.5, -19.5, 1.55], [0.62, -7.5, -21, 1.25], [0.72, 4.5, -17.5, 0.55], [0.82, 14, -12.5, 0.02], [0.91, 17, -8, -0.32], [1, 13, -5, -0.24],
  ];
  function footAt(q, stride) {
    const half = stride * 0.17;
    if (q < 0.34) {
      const a = q < 0.07 ? mix(-0.24, 0, q / 0.07) : 0.85 * smooth(0.17, 0.35, q);
      // The heel or the toe stays on the ground while the foot rolls over it.
      const y = a > 0 ? -(8 * Math.sin(a) + 4 * Math.cos(a)) : -(4 + 4 * Math.sin(-a));
      return [half - stride * q + (a > 0 ? 8 * (1 - Math.cos(a)) : 0), y, a];
    }
    const i = Math.max(1, SWING.findIndex((k) => q <= k[0])),
      p = [SWING[Math.max(0, i - 2)], SWING[i - 1], SWING[i], SWING[Math.min(SWING.length - 1, i + 1)]],
      f = (q - p[1][0]) / (p[2][0] - p[1][0]);
    const curve = (k) => 0.5 * (2 * p[1][k] + (p[2][k] - p[0][k]) * f + (2 * p[0][k] - 5 * p[1][k] + 4 * p[2][k] - p[3][k]) * f * f + (3 * p[1][k] - p[0][k] - 3 * p[2][k] + p[3][k]) * f ** 3);
    return [curve(1), curve(2), curve(3)];
  }
  function running(phase, stride, effort = 1) {
    const beat = phase * Math.PI * 2,
      step = Math.cos((phase - 0.42) * Math.PI * 4);
    return {
      hip: [0, -26 - 2.3 * step],
      lean: 0.2 * effort + 0.035 * Math.cos((phase - 0.2) * Math.PI * 4),
      near: footAt(loop(phase, 1), stride),
      far: footAt(loop(phase + 0.5, 1), stride),
      gun: [7.6 + 1.5 * Math.cos(beat - 0.7), -10.4 + 1.3 * Math.sin((phase - 0.1) * Math.PI * 4), 0.36 + 0.1 * Math.cos(beat - 0.9)],
      twist: 1.7 * Math.cos(beat),
      head: [1.2, 0.5 * step, 0],
      sag: 1.5 * Math.sin((phase - 0.02) * Math.PI * 4),
    };
  }
  const KNEEL = { hip: [-2, -15.5], lean: 0.1, near: [-14.5, -8.8, 1.2], far: [11, -4, 0], gun: [10.5, -18.6, -0.02], twist: 0, head: [2.6, 1.2, 0], sag: 0 };
  const STAND = { hip: [0, -26.4], lean: 0.1, near: [-9, -4, 0], far: [9, -4, 0], gun: [11, -15.6, -0.52], twist: 0, head: [0.4, -0.6, 0], sag: 0 };
  const READY = { hip: [0, -27], lean: 0.05, near: [-6, -4, 0], far: [6, -4, 0], gun: [8, -10, 0.5], twist: 0, head: [0.6, 0, 0], sag: 0 };
  function blend(a, b, f) {
    if (f <= 0) return a;
    if (f >= 1) return b;
    const out = {};
    for (const k of ["hip", "lean", "near", "far", "gun", "twist", "head", "sag"]) out[k] = Array.isArray(a[k]) ? a[k].map((v, i) => mix(v, b[k][i], f)) : mix(a[k], b[k], f);
    return out;
  }
  function joint(ax, ay, bx, by, l1, l2, side) {
    const dx = bx - ax,
      dy = by - ay,
      d = Math.min(Math.hypot(dx, dy), l1 + l2 - 0.05) || 0.1;
    const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d),
      off = Math.sqrt(Math.max(0, l1 * l1 - along * along)) * side;
    const ux = dx / (Math.hypot(dx, dy) || 1),
      uy = dy / (Math.hypot(dx, dy) || 1);
    return [ax + ux * along + uy * off, ay + uy * along - ux * off];
  }
  function limb(ctx, from, to, first, second, l1, l2, side) {
    const [jx, jy] = joint(from[0], from[1], to[0], to[1], l1, l2, side);
    const a = Math.atan2(to[1] - jy, to[0] - jx);
    first(ctx, ...from, Math.atan2(jy - from[1], jx - from[0]));
    second(ctx, jx, jy, a);
    return a;
  }

  // Draws one man with his feet at the origin. Returns the muzzle for shots.
  function person(ctx, man, pose, t, { speed = 0, recoil = 0, signal = 0, bolt = 0, high = 0, hands = null, held = null, reach = null } = {}) {
    const [hx, hy] = pose.hip,
      lean = pose.lean - 0.09 * recoil,
      c = Math.cos(lean),
      s = Math.sin(lean);
    const body = (u, v) => [hx + u * c - v * s, hy + u * s + v * c];
    const wind = clamp(speed / 120, 0, 1.2);
    ctx.fillStyle = "#12101f80";
    const wide = 14 - Math.min(5, high * 0.8);
    ctx.fillRect(Math.round(hx - wide), -1, Math.round(wide * 2.2), 2);
    ctx.fillRect(Math.round(hx - wide * 0.7), 1, Math.round(wide * 1.6), 1);

    // Weapon first: both arms reach for it.
    const gunAngle = pose.gun[2] - 0.13 * recoil + 0.35 * signal,
      [gx, gy] = body(pose.gun[0] - 4.2 * recoil - 2 * signal, pose.gun[1] + 3 * signal),
      gc = Math.cos(gunAngle),
      gs = Math.sin(gunAngle);
    const onGun = ([u, v]) => [gx + u * gc - v * gs, gy + u * gs + v * gc];
    let farHand = onGun(man.gun.fore);
    const farShoulder = body(3.4 - pose.twist, -18.4);
    const [nx, ny] = body(man.neck[0], man.neck[1]),
      headX = Math.round(nx + pose.head[0]),
      headY = Math.round(ny + pose.head[1] + 1);
    if (hands) farHand = hands[1];
    // The free hand goes to the face or points somewhere.
    else if (reach) {
      const [tx, ty] = reach.face ? [headX + reach.face[0], headY + reach.face[1]] : [farShoulder[0] + reach.arm[0], farShoulder[1] + reach.arm[1]];
      farHand = [mix(farHand[0], tx, reach.f), mix(farHand[1], ty, reach.f)];
    }
    else if (signal > 0) farHand = [mix(farHand[0], farShoulder[0] + 17, signal), mix(farHand[1], farShoulder[1] - 9 + 3 * Math.sin(t * 15), signal)];

    limb(ctx, farShoulder, farHand, man.upperFar, man.foreFar, 10.6, 10.2, -1);
    const farHip = [hx + 1.4, hy],
      nearHip = [hx - 1, hy];
    limb(ctx, farHip, pose.far, man.far.thigh, man.far.shin, 13, 13, 1);
    man.far.boot(ctx, pose.far[0], pose.far[1], pose.far[2]);
    const [px, py] = body(-9, -9);
    if (man.antenna) {
      const [ax, ay, long] = man.antenna;
      ctx.fillStyle = INK;
      for (let j = 0; j < long; j++) {
        const f = j / long;
        ctx.fillRect(Math.round(px + ax + 7 - f * f * (3 + 7 * wind) + Math.sin(t * 13 - f) * f * 1.6 * wind), Math.round(py + ay + 9 + pose.sag - j), 1, 1);
      }
      ctx.fillStyle = "#e8b872";
      ctx.fillRect(Math.round(px + ax + 7 - 3 - 7 * wind + Math.sin(t * 13 - 1) * 1.6 * wind), Math.round(py + ay + 9 + pose.sag - long), 1, 2);
    }
    // The load lags behind the body and settles a moment later.
    man.pack(ctx, px, py + pose.sag, lean * 0.8);
    limb(ctx, nearHip, pose.near, man.near.thigh, man.near.shin, 13, 13, 1);
    man.near.boot(ctx, pose.near[0], pose.near[1], pose.near[2]);
    man.torso(ctx, hx, hy, lean);

    const top = headY - man.face.canvas.height + 5;
    const tones = ["#8a7a68", "#574b46", "#3a3236"];
    man.hair.forEach(([dx, dy, long], i) =>
      strand(ctx, headX + dx, top + dy, long, t, { drag: 1.5 + 9 * wind, bounce: pose.sag * 1.3, seed: i * 1.7, tones }),
    );
    if (man.scarf) strand(ctx, headX - 6, headY - 5, man.scarf[1], t, { drag: 2 + 15 * wind, bounce: pose.sag, seed: 2, tones: man.scarf[0], wide: 2 });
    blit(ctx, man.face, headX, headY);
    man.fringe.forEach(([dx, dy, long], i) =>
      strand(ctx, headX + dx, top + dy, long, t, { drag: (dx > 0 ? 0.5 : 1) + (dx > 0 ? 2.5 : 6) * wind, bounce: pose.sag * 1.3, seed: 5 + i * 2.1, tones }),
    );
    if (man.pipe) smokePipe(ctx, headX, headY, t, wind);
    man.wear?.(ctx, headX, headY);

    if (!hands) man.gun.art(ctx, gx, gy, gunAngle);
    reach?.item?.(farHand[0], farHand[1]);
    if (hands || signal > 0 || reach?.f > 0.1) man.hand(ctx, farHand[0], farHand[1], -0.5);
    else man.hand(ctx, farHand[0], farHand[1], gunAngle);
    held?.();
    const hold = hands ? hands[0] : onGun([mix(-0.4, 3, bolt), mix(2, -4, bolt)]);
    limb(ctx, body(-2.6 + pose.twist, -18.2), hold, man.upper, man.fore, 10.6, 10.2, -1);
    man.hand(ctx, hold[0], hold[1], hands ? 0 : gunAngle + 0.2);
    return onGun(man.gun.muzzle);
  }
  function smokePipe(ctx, x, y, t, wind) {
    const by = y - 9;
    ctx.fillStyle = "#20171b";
    for (let j = 0; j < 9; j++) ctx.fillRect(x + 6 + j, by + (j > 5 ? 1 : 0), 1, 2);
    ctx.fillStyle = INK;
    ctx.fillRect(x + 14, by - 4, 6, 7);
    ctx.fillStyle = "#814433";
    ctx.fillRect(x + 15, by - 3, 4, 5);
    ctx.fillStyle = "#da8850";
    ctx.fillRect(x + 18, by - 3, 1, 4);
    ctx.fillStyle = "#b67c53";
    ctx.fillRect(x + 14, by - 4, 6, 1);
    ctx.fillStyle = Math.sin(t * 5) > -0.3 ? "#ffb755" : "#e8743a";
    ctx.fillRect(x + 16, by - 4, 2, 1);
    ctx.save();
    for (let j = 0; j < 8; j++) {
      const f = loop(t * 0.6 + j / 8, 1);
      ctx.globalAlpha = 0.6 * (1 - f) ** 1.2;
      ctx.fillStyle = "#f8e6d3";
      blob(ctx, x + 17 - f * 34 * wind + Math.sin(f * 7 + j) * 1.6, by - 6 - f * 17, 0.5 + f * 2.4);
    }
    ctx.restore();
  }

  // ---- What each of them does during a pass ----
  const DURATION = 11,
    SNIPE = [5.1, 6.5],
    THUMP = [4.3, 4.95],
    FLIGHT = 1.25;
  const plans = {
    knight: { run: course((t) => 1.3 - 0.6 * smooth(3.3, 4.3, t) + 0.45 * smooth(5.6, 6.8, t), DURATION), from: -30, to: 330 },
    birdeye: { run: course((t) => 1 - smooth(3, 3.8, t) + 1.12 * smooth(7.1, 7.9, t), DURATION), from: -128, to: 130, target: KNEEL, hold: (t) => smooth(3.15, 3.85, t) * (1 - smooth(7, 7.7, t)) },
    bigpipe: { run: course((t) => 1 - smooth(3.4, 4.1, t) + 1.06 * smooth(5.5, 6.3, t), DURATION), from: -192, to: 210, target: STAND, hold: (t) => smooth(3.5, 4.15, t) * (1 - smooth(5.45, 6.1, t)) },
  };
  const DEPTH = { knight: 2, birdeye: -3, bigpipe: 0 };
  const jolt = (t, at) => (t < at ? 0 : Math.min(1, (t - at) * 45) * Math.exp(-(t - at) * 8));
  function stateOf(id, t, { w }) {
    const man = men[id],
      plan = plans[id];
    const at = plan.run(t, plan.from, w + plan.to),
      phase = loop(at.x / man.stride + man.start, 1);
    const held = plan.hold?.(t) ?? 0,
      effort = clamp(at.speed / 105, 0, 1.15);
    let pose = running(phase, man.stride, effort);
    // A slowing man does not run on the spot: the stride melts into a stance.
    pose = blend(pose, READY, 1 - smooth(0.12, 0.5, effort));
    if (plan.target) pose = blend(pose, plan.target, held);
    const extra = { speed: at.speed, high: Math.max(0, -pose.hip[1] - 26) };
    if (id === "knight") extra.signal = smooth(4, 4.35, t) * (1 - smooth(5.7, 6.1, t));
    if (id === "birdeye") {
      extra.recoil = Math.max(...SNIPE.map((s) => jolt(t, s)));
      extra.bolt = Math.max(...SNIPE.map((s) => smooth(s + 0.35, s + 0.5, t) * (1 - smooth(s + 0.75, s + 0.95, t))));
    }
    if (id === "bigpipe") extra.recoil = 0.8 * Math.max(...THUMP.map((s) => jolt(t, s)));
    return { ...at, man, pose, extra, phase };
  }
  const ORDER = ["birdeye", "bigpipe", "knight"];
  const placed = (ctx, x, y, paint) => {
    ctx.save();
    ctx.translate(Math.round(x), Math.round(y));
    const out = paint();
    ctx.restore();
    return out;
  };
  // Dust from the last footfalls stays where the boots landed.
  function steps(ctx, id, t, env, y) {
    const now = stateOf(id, t, env);
    if (now.speed < 25) return;
    const { stride, start } = now.man;
    const count = (now.x / stride + start) * 2;
    ctx.save();
    for (let k = Math.floor(count); k > count - 3; k--) {
      const age = ((count - k) * stride) / 2 / now.speed;
      if (age > 0.6) continue;
      const x = (k / 2 - start) * stride + stride * 0.17;
      for (let j = 0; j < 4; j++) {
        ctx.globalAlpha = 0.42 * (1 - age / 0.6);
        ctx.fillStyle = j % 2 ? "#c9a08c" : "#8a6c6c";
        blob(ctx, x - 4 + j * 3 - 12 * age * hash(k, j, 2), y - 1 - 15 * age * hash(k, j, 1), 0.8 + 4 * age * (0.6 + hash(k, j, 3)));
      }
    }
    ctx.restore();
  }
  // Big Pipe's grenades come down in the field ahead, well clear of Knight.
  const blasts = ({ w, ground }) =>
    THUMP.map((s, i) => {
      const at = s + FLIGHT,
        { run, from, to } = plans.knight;
      return { at, x: Math.max(w * 0.91, run(at, from, w + to).x + 72) + i * 30, y: ground - 16, size: 15 };
    });
  function shotsOf(id) {
    return id === "birdeye" ? SNIPE : id === "bigpipe" ? THUMP : [];
  }
  const patrol = {
    id: "goonsi",
    name: "Goonsi",
    duration: DURATION,
    pose(t, env) {
      const { x, speed } = stateOf("bigpipe", t, env);
      return { x, y: env.ground, speed };
    },
    feet: (t, env) =>
      ORDER.map((id, i) => {
        const { x, man } = stateOf(id, t, env);
        return { x, beat: (x / man.stride + man.start) * 2, vol: [0.215, 0.31, 0.25][i] };
      }),
    // Who says something, and when. The words are picked in dzwiek.js.
    talk: [
      { at: 1.1, who: "knight" },
      { at: 2.9, who: "bigpipe" },
      { at: THUMP[1] + FLIGHT + 0.7, who: "bigpipe", topic: "wybuch", extra: true },
      { at: 8.3, who: "birdeye" },
    ],
    events: blasts,
    cues: [...SNIPE.map((at) => ({ at, name: "sniper", vol: 0.5, rate: 1, cut: 9000 })), ...THUMP.map((at) => ({ at, name: "thump", vol: 0.35, rate: 1, cut: 2600 }))],
    draw(ctx, t, env) {
      for (const id of ORDER) {
        const state = stateOf(id, t, env),
          y = env.ground + DEPTH[id];
        if (state.x < -70 || state.x > env.w + 70) continue;
        steps(ctx, id, t, env, y);
        const [mx, my] = placed(ctx, state.x, y, () => person(ctx, state.man, state.pose, t, state.extra));
        for (const s of shotsOf(id)) {
          const age = t - s,
            big = id === "bigpipe" ? 1.25 : 1;
          if (age < 0.04 || age > 1.3) continue;
          ctx.save();
          for (let k = 0; k < 9; k++) {
            const f = age / (0.7 + 0.6 * hash(k, 1, 8));
            if (f >= 1) continue;
            ctx.globalAlpha = 0.5 * (1 - f) ** 1.2;
            ctx.fillStyle = k % 3 ? "#e9d3c4" : "#b9a6ab";
            const push = 1 - Math.exp(-age * 7);
            blob(ctx, state.x + mx + 5 + push * k * 3.2 * big, y + my - 2 - age * 9 + (hash(k, 2, 8) - 0.5) * 9 * push, (1.2 + 3.4 * f) * big);
          }
          ctx.restore();
        }
      }
      // Grenades leave in an arc; brass jumps out of the rifle.
      blasts(env).forEach(({ at, x, y }, i) => {
        const age = t - THUMP[i];
        if (age < 0 || t > at) return;
        const from = stateOf("bigpipe", THUMP[i], env).x + 26,
          top = env.ground - 62;
        for (let k = 0; k < 7; k++) {
          const f = (age - k * 0.018) / FLIGHT;
          if (f < 0) continue;
          ctx.globalAlpha = k ? 0.35 * (1 - k / 7) : 1;
          ctx.fillStyle = k ? "#f3d9cd" : "#2f3431";
          ctx.fillRect(Math.round(mix(from, x, f)), Math.round(mix(top, y, f) - 4 * 78 * f * (1 - f)), k ? 2 : 3, k ? 1 : 2);
        }
        ctx.globalAlpha = 1;
      });
      SNIPE.forEach((s) => {
        const age = t - s - 0.5;
        if (age < 0 || age > 0.7) return;
        const x = stateOf("birdeye", s, env).x + 6 - 30 * age,
          y = env.ground - 38 - 55 * age + 190 * age * age;
        ctx.fillStyle = Math.floor(age * 22) % 2 ? "#ffd98a" : "#b87a35";
        if (y < env.ground) ctx.fillRect(Math.round(x), Math.round(y), Math.floor(age * 22) % 2 ? 3 : 1, Math.floor(age * 22) % 2 ? 1 : 3);
      });
    },
    glow(ctx, t, env) {
      const shot = this.flash(t, env);
      if (!shot) return;
      const { x, y, angle, power, wide } = shot;
      for (const [color, r] of [["#ff7a32", 1], ["#ffc266", 0.66], ["#fff6d2", 0.36]]) {
        ctx.fillStyle = color;
        for (let k = 0; k < 24 * r * wide; k++) {
          const f = k / (24 * r * wide),
            span = 4.6 * r * wide * power * Math.sin(Math.PI * f ** 0.6);
          ctx.fillRect(Math.round(x + k * Math.cos(angle)), Math.round(y + k * Math.sin(angle) - span), 1, Math.max(1, Math.round(span * 2)));
        }
      }
    },
    flash(t, env) {
      for (const id of ["birdeye", "bigpipe"])
        for (const s of shotsOf(id)) {
          const age = t - s;
          if (age < 0 || age > 0.09) continue;
          const state = stateOf(id, t, env),
            angle = state.pose.gun[2];
          const [gx, gy] = [state.x + state.pose.hip[0] + state.pose.gun[0] + 2, env.ground + DEPTH[id] + state.pose.hip[1] + state.pose.gun[1]];
          const reach = state.man.gun.muzzle[0];
          return { x: gx - 5 + reach * Math.cos(angle), y: gy + reach * Math.sin(angle) - 2, angle, power: 1 - age / 0.12, wide: id === "birdeye" ? 1 : 0.62, radius: id === "birdeye" ? 150 : 90 };
        }
      return null;
    },
    men: Object.keys(men),
    // One man running on the spot, or holding his firing stance.
    close(ctx, t, id, stance = false) {
      const man = men[id],
        phase = loop((t * 118) / man.stride + man.start, 1);
      if (!stance) return person(ctx, man, running(phase, man.stride), t, { speed: 118, signal: id === "knight" ? smooth(0, 0.3, loop(t, 7) - 5) * (1 - smooth(1.3, 1.6, loop(t, 7) - 5)) : 0 });
      return person(ctx, man, { knight: READY, birdeye: KNEEL, bigpipe: STAND }[id], t, { recoil: jolt(loop(t, 2.4), 1) });
    },
  };

  // ---- The captain calls in an air strike ----
  const PRICE = 12.4,
    RADIO = [3.7, 5.3],
    POINT = [5.5, 6.5],
    CIGAR = [6.9, 8.15],
    PUFF = 8.45,
    DARK = 3.45,
    GOGGLES = 3.95;
  const march = course((t) => 1.12 - 1.12 * smooth(2.6, 3.5, t) + 1.1 * smooth(9, 9.8, t) + 1e-4, PRICE);
  const during = ([a, b], t, soft = 0.28) => smooth(a, a + soft, t) * (1 - smooth(b - soft, b, t));
  // After sunset he lights nothing: the torch goes out and the goggles come down.
  const sneaking = (env) => (env.dark ?? env.night) > 0.5;
  const smoking = (env) => !sneaking(env);
  function captainState(t, env) {
    const at = march(t, -34, env.w + 40),
      effort = clamp(at.speed / 105, 0, 1.15),
      phase = loop(at.x / captain.stride + captain.start, 1);
    const idle = 1 - smooth(0.12, 0.5, effort),
      dark = sneaking(env);
    let pose = blend(running(phase, captain.stride, effort), READY, idle);
    // Breathing, a look at the sky after the call, chin down over the lighter.
    const up = during([POINT[0], POINT[1] + 0.3], t),
      down = dark ? 0 : during(CIGAR, t);
    pose = { ...pose, head: [pose.head[0] + 0.8 * up + 0.8 * down, pose.head[1] + idle * 0.6 * Math.sin(t * 2.1) - up + 1.2 * down, 0], gun: [pose.gun[0], pose.gun[1] + idle * 0.5 * Math.sin(t * 2.1 - 0.6), pose.gun[2] + 0.12 * idle] };
    return { ...at, pose, phase, dark, lit: !dark && t > CIGAR[0] + 0.55 };
  }
  const lampPoint = (state, y) => {
    const { pose, x } = state,
      c = Math.cos(pose.lean),
      s = Math.sin(pose.lean),
      a = pose.gun[2];
    const gx = pose.hip[0] + pose.gun[0] * c - pose.gun[1] * s,
      gy = pose.hip[1] + pose.gun[0] * s + pose.gun[1] * c;
    return { x: x + gx + 21.5 * Math.cos(a) - 1.3 * Math.sin(a), y: y + gy + 21.5 * Math.sin(a) + 1.3 * Math.cos(a), angle: a };
  };
  const torch = (t, env) => (env.night ?? 0) * (sneaking(env) ? 1 - smooth(DARK, DARK + 0.06, t) : 1);
  const price = {
    id: "price",
    name: "Kapitan Price",
    duration: PRICE,
    pose(t, env) {
      const { x, speed } = captainState(t, env);
      return { x, y: env.ground, speed };
    },
    feet: (t, env) => {
      const { x } = captainState(t, env);
      return [{ x, beat: (x / captain.stride + captain.start) * 2, vol: 0.31 }];
    },
    cues: [
      // He never says a word. By day a lighter and a cigar, at night the torch goes off and the goggles come down.
      { at: 3.05, name: "gear", vol: 0.3, rate: 1, cut: 9000 },
      { at: DARK, name: "torch", vol: 0.5, rate: 0.9, cut: 9000, when: sneaking },
      { at: GOGGLES, name: "goggles", vol: 0.42, rate: 1, cut: 14000, when: sneaking },
      { at: RADIO[0] + 0.15, name: "squelch", vol: 0.4, rate: 1, cut: 7000 },
      { at: RADIO[1] - 0.3, name: "squelch", vol: 0.34, rate: 1.12, cut: 7000 },
      { at: POINT[0] - 0.05, name: "gear", vol: 0.36, rate: 1.08, cut: 9000 },
      { at: CIGAR[0] + 0.02, name: "lighter", vol: 0.5, rate: 1, cut: 12000, when: smoking },
      { at: CIGAR[1] + 0.3, name: "exhale", vol: 0.34, rate: 1, cut: 9000, when: smoking },
      { at: 9.05, name: "gear", vol: 0.34, rate: 0.94, cut: 9000 },
    ],
    draw(ctx, t, env) {
      const state = captainState(t, env),
        y = env.ground;
      if (state.x < -60 || state.x > env.w + 60) return;
      const radio = during(RADIO, t),
        point = during(POINT, t),
        light = state.dark ? 0 : during(CIGAR, t);
      const extra = { speed: state.speed, high: Math.max(0, -state.pose.hip[1] - 26) };
      if (radio > 0)
        extra.reach = {
          f: radio, face: [12, -4 + 0.5 * Math.sin(t * 11)],
          item(x, y0) {
            const [X, Y] = [Math.round(x) - 1, Math.round(y0) - 8];
            ctx.fillStyle = INK;
            ctx.fillRect(X - 1, Y - 1, 6, 11);
            ctx.fillRect(X + 3, Y - 9, 1, 9);
            ctx.fillStyle = "#4d5859";
            ctx.fillRect(X, Y, 4, 9);
            ctx.fillStyle = "#87928f";
            ctx.fillRect(X, Y, 4, 1);
            ctx.fillStyle = Math.sin(t * 9) > -0.2 ? "#7dffb0" : "#3f7a5c";
            ctx.fillRect(X + 1, Y + 2, 2, 1);
          },
        };
      else if (point > 0) extra.reach = { f: point, arm: [20, -6 + 0.6 * Math.sin(t * 9)] };
      else if (light > 0)
        extra.reach = {
          f: light, face: [15, 3],
          item(x, y0) {
            ctx.fillStyle = INK;
            ctx.fillRect(Math.round(x) - 2, Math.round(y0) - 7, 5, 6);
            ctx.fillStyle = "#d9b25a";
            ctx.fillRect(Math.round(x) - 1, Math.round(y0) - 6, 3, 5);
          },
        };
      captain.wear = (g, hx, hy) => {
        const lid = state.dark ? smooth(GOGGLES, GOGGLES + 0.22, t) : 0;
        if (state.dark) {
          // Goggles ride on the hat, then fold down over the eyes.
          const gx = hx + 5 + Math.round(3 * Math.sin(lid * Math.PI)),
            gy = hy - 18 + Math.round(9 * lid);
          g.fillStyle = INK;
          g.fillRect(gx - 5, gy - 1, 12, 6);
          g.fillRect(hx - 6, hy - 14, 12, 1);
          g.fillStyle = "#4d5859";
          g.fillRect(gx - 4, gy, 9, 4);
          g.fillStyle = "#87928f";
          g.fillRect(gx - 4, gy, 9, 1);
          g.fillStyle = "#262e36";
          g.fillRect(gx + 5, gy, 1, 4);
          g.fillRect(gx, gy, 1, 4);
        }
        if (t < CIGAR[0] + 0.1 || state.dark) return;
        g.fillStyle = INK;
        g.fillRect(hx + 4, hy - 3, 11, 4);
        g.fillStyle = "#8a5a3a";
        g.fillRect(hx + 5, hy - 2, 8, 2);
        g.fillStyle = "#b97f50";
        g.fillRect(hx + 5, hy - 2, 8, 1);
        g.fillStyle = "#e0b04a";
        g.fillRect(hx + 7, hy - 2, 1, 2);
        g.fillStyle = state.lit ? (Math.sin(t * 6) > -0.4 ? "#ffb755" : "#e8743a") : "#5f4526";
        g.fillRect(hx + 13, hy - 2, 1, 2);
      };
      ctx.save();
      ctx.translate(Math.round(state.x), y);
      person(ctx, captain, state.pose, t, extra);
      ctx.restore();
      if (state.dark || t < CIGAR[0] + 0.6) return;
      // Smoke from the cigar stays behind him, and one big puff goes forward.
      motionArt.trail(ctx, t, {
        life: 1.7, every: 0.07, alpha: 0.46, size: [0.5, 3], tones: ["#fff0da", "#e2cabf", "#b9a3a8"], rise: 13, wind: -3, spread: 5, seed: 90,
        at: (born) => {
          if (born < CIGAR[0] + 0.6) return null;
          const old = captainState(born, env),
            [hx, hy] = headOf(captain, old.pose);
          return { x: old.x + hx + 14, y: y + hy - 3 };
        },
      });
      const age = t - PUFF;
      if (age > 0 && age < 2.2) {
        const from = captainState(PUFF, env),
          [hx, hy] = headOf(captain, from.pose);
        ctx.save();
        for (let k = 0; k < 16; k++) {
          const f = age / (1.2 + hash(k, 1, 91));
          if (f >= 1) continue;
          const push = 1 - Math.exp(-age * 3.6);
          ctx.globalAlpha = 0.5 * (1 - f) ** 1.2;
          ctx.fillStyle = k % 3 ? "#f3e2d2" : "#c9b2b2";
          blob(ctx, from.x + hx + 12 + push * (6 + 30 * hash(k, 2, 91)), y + hy - 2 - age * 9 + (hash(k, 3, 91) - 0.5) * 16 * push, 0.8 + 5 * push * (0.4 + 0.6 * hash(k, 4, 91)));
        }
        ctx.restore();
      }
    },
    glow(ctx, t, env) {
      const state = captainState(t, env),
        y = env.ground,
        [hx, hy] = headOf(captain, state.pose);
      const beam = torch(t, env);
      if (beam > 0.02) {
        const lamp = lampPoint(state, y);
        const shade = ctx.createRadialGradient(lamp.x, lamp.y, 1, lamp.x, lamp.y, 105);
        shade.addColorStop(0, "#fff0c890");
        shade.addColorStop(1, "#ffdf9c00");
        ctx.save();
        ctx.globalAlpha = beam;
        ctx.fillStyle = shade;
        ctx.beginPath();
        ctx.moveTo(lamp.x, lamp.y);
        for (const side of [-0.13, 0.13]) ctx.lineTo(lamp.x + 110 * Math.cos(lamp.angle * 0.55 + side), lamp.y + 110 * Math.sin(lamp.angle * 0.55 + side));
        ctx.fill();
        ctx.fillStyle = "#fff6d2";
        ctx.fillRect(Math.round(lamp.x) - 1, Math.round(lamp.y) - 1, 2, 2);
        ctx.restore();
      }
      if (state.dark && t > GOGGLES + 0.2) {
        const [gx, gy] = [Math.round(state.x) + hx + 5, y + hy - 9];
        ctx.fillStyle = "#39d98a";
        ctx.fillRect(gx + 5, gy, 2, 4);
        ctx.fillStyle = "#b8ffd8";
        ctx.fillRect(gx + 5, gy + 1, 2, 1);
      }
      const flame = state.dark ? 0 : during([CIGAR[0] + 0.35, CIGAR[1] - 0.15], t, 0.1);
      if (flame > 0) {
        const [fx, fy] = [Math.round(state.x) + hx + 15, y + hy - 6];
        for (const [color, r, up] of [["#ff7a32", 2.2, 0], ["#ffc266", 1.5, 1], ["#fff6d2", 0.8, 1]]) {
          ctx.fillStyle = color;
          blob(ctx, fx, fy + up, r * flame);
          ctx.fillRect(fx, Math.round(fy - 1.6 * r * (0.7 + 0.4 * Math.sin(t * 31))), 1, 3);
        }
      }
      if (state.lit) {
        ctx.fillStyle = Math.sin(t * 6) > -0.4 ? "#ff9a4a" : "#c8553a";
        ctx.fillRect(Math.round(state.x) + hx + 13, y + hy - 2, 1, 2);
      }
    },
    lights(t, env) {
      const state = captainState(t, env),
        [hx, hy] = headOf(captain, state.pose),
        face = { x: state.x + hx + 10, y: env.ground + hy - 5 };
      const list = [];
      const beam = torch(t, env);
      if (beam > 0.02) {
        const lamp = lampPoint(state, env.ground);
        list.push({ ...lamp, x: lamp.x - 3, angle: lamp.angle * 0.55, radius: 150, power: 1.5 * beam }, { x: lamp.x, y: lamp.y, radius: 26, power: 0.7 * beam });
      }
      if (state.dark && t > GOGGLES + 0.2) list.push({ ...face, radius: 24, power: 0.9, tint: [0.3, 1, 0.6] });
      const flame = state.dark ? 0 : during([CIGAR[0] + 0.35, CIGAR[1] - 0.15], t, 0.1);
      if (flame > 0) list.push({ ...face, radius: 46, power: flame * (0.9 + 0.25 * Math.sin(t * 37)) });
      return list;
    },
    close(ctx, t) {
      captain.wear = null;
      person(ctx, captain, t % 8 < 4 ? running(loop((t * 118) / captain.stride, 1), captain.stride) : READY, t, { speed: t % 8 < 4 ? 118 : 0 });
    },
  };

  // ---- Airdrop: a crate under a parachute, one quick scavenger, one very good graphics card ----
  const { sheet } = pixelArt;
  const crateArt = (() => {
    const s = sheet(-30, -40, 31, 2);
    s.part([-26, -31, 53, 31], "olive", { top: 1, foot: 3.6 });
    for (const y of [-21, -11]) s.seam(-25, y, 26, y, 0.5);
    for (const x of [-26, 21]) s.part([x, -31, 6, 31], "steel", { top: 0.6, foot: 3.6 });
    s.part([-28, -4, 57, 4], "brown", { top: 0.6, foot: 2.6 });
    // Red cross on a pale panel and tie-down hooks.
    s.part([-9, -25, 19, 17], "sand", { top: 0, foot: 1.2 });
    s.rect(-1, -23, 3, 13, "#c8453c");
    s.rect(-6, -18, 13, 3, "#c8453c");
    s.bolts(-23, -28, 3, 0, 11);
    s.bolts(24, -28, 3, 0, 11);
    s.wear(26, 5, [-24, -29, 24, -5]);
    return s.bake();
  })();
  const lid = layers([
    { at: rect(-54, -5, 54, 6), ramp: RAMPS.olive, tone: 0.9, fall: 2, detail: (u) => (near(u, -48, 1) || near(u, -6, 1) ? "#6d6b78" : 0) },
  ]);
  const canopy = (() => {
    const s = sheet(-52, -40, 53, 6);
    const rim = [];
    for (let i = 0; i <= 24; i++) {
      const a = Math.PI + (i / 24) * Math.PI;
      rim.push([Math.cos(a) * 48, Math.sin(a) * 35]);
    }
    for (let i = 8; i >= 0; i--) rim.push([-48 + i * 12, i % 2 ? -5 : 0]);
    s.part(rim, "sand", { top: 0, foot: 3.4, right: 1.2, grain: 0.1 });
    // Orange gores and seams running to the crown.
    for (let y = -34; y < 0; y++)
      for (let x = -47; x < 48; x++) {
        const wide = 48 * Math.sqrt(Math.max(0, 1 - (y / 35) ** 2)),
          f = (x / Math.max(1, wide)) * 4 + 4;
        if (Math.abs(x) >= wide - 1) continue;
        if (Math.floor(f) % 2 === 0 && y < -5) s.put(x, y, ["#f7a55a", "#de7d42", "#b95c3a"][clamp(Math.round((y + 34) / 14 - (x / wide) * 0.5), 0, 2)], 0.82);
        if (Math.abs(f - Math.round(f)) < 0.06) s.tint(x, y, 0.62);
      }
    return s.bake();
  })();
  const fan = (u, v) => {
    const r = Math.hypot(u, v);
    if (r > 4.3) return null;
    return r < 1.3 ? "#e8574a" : r > 3.7 ? "#4a4e60" : Math.floor((Math.atan2(v, u) / Math.PI) * 4 + 8 + r * 0.4) % 2 ? "#1a1b26" : "#343849";
  };
  const card = layers([
    { at: rect(-13, -5.5, 26, 11), ramp: ["#eef0f4", "#b9bdc9", "#8b8fa0", "#656a7d", "#474b5e", "#313446"], tone: 0.6, fall: 2.2, detail: (u, v) => fan(u + 6.2, v) ?? fan(u - 6.2, v) ?? 0 },
    { at: rect(-13, 5, 26, 2), ramp: ["#8fe08a", "#4faa5c", "#3a8249", "#2b613a", "#20472e", "#183324"], tone: 1 },
    { at: rect(-8, 7, 13, 1.6), ramp: ["#ffe9a0", "#e6b84c", "#b98a34", "#8a642c", "#5f4526", "#3d2e20"], tone: 0.6 },
    { at: rect(-15, -6.5, 2.2, 14.5), ramp: RAMPS.steel, tone: 0.8 },
  ]);
  const LAND = 5,
    REACH = 7.4,
    OPEN = 8.2,
    PROUD = 10.4,
    FLEE = 11.7,
    BOOM = 14.3,
    ZRZUT = 16.4;
  const dash = course((t) => 1 - smooth(REACH - 4.1, REACH - 3.4, t) + 1e-4, 4);
  const crateSpot = (t, env) => {
    const X = env.w * 0.56,
      fall = clamp(t / LAND, 0, 1),
      left = LAND - t;
    const swing = 0.16 * Math.sin(t * 1.9) * clamp(left / 1.2, 0, 1);
    const hop = t > LAND ? 5 * Math.abs(Math.sin((t - LAND) * 9)) * Math.exp(-(t - LAND) * 5) : 0;
    return { x: X - 46 * (1 - fall) + swing * 60, y: mix(-60, env.ground, fall) - hop, swing };
  };
  function scavState(t, env) {
    const X = env.w * 0.56 - 40;
    if (t < REACH) {
      const at = dash(t - (REACH - 4), -60, X);
      return { x: t < REACH - 4 ? -60 : at.x, speed: t < REACH - 4 ? 0 : at.speed };
    }
    const s = Math.max(0, t - FLEE),
      v = 150;
    return { x: X + v * (s < 0.5 ? s * s : s - 0.25), speed: v * Math.min(1, s * 2) };
  }
  const zrzut = {
    id: "zrzut",
    name: "Airdrop i Scav",
    duration: ZRZUT,
    events: (env) => [{ at: BOOM, x: env.w * 0.56, y: env.ground - 14, size: 24 }],
    feet: (t, env) => {
      const { x } = scavState(t, env);
      return [{ x, beat: (x / scav.stride + scav.start) * 2, vol: 0.25 }];
    },
    cues: [
      { at: LAND, name: "boom", own: "landing", vol: 0.26, rate: 1.9, cut: 1500 },
      { at: OPEN, name: "lid", vol: 0.42, rate: 1, cut: 9000 },
      { at: OPEN + 0.3, name: "rummage", vol: 0.42, rate: 1, cut: 9000 },
      { at: PROUD, name: "find", vol: 0.36, rate: 1, cut: 9000 },
    ],
    talk: [
      { at: 5.2, who: "scav", topic: "przyjscie" },
      { at: REACH + 0.3, who: "scav", topic: "szuka" },
      { at: PROUD + 0.25, who: "scav", topic: "skarb" },
      { at: FLEE + 1, who: "scav", topic: "ucieka", extra: true },
    ],
    pose: (t, env) => ({ ...crateSpot(t, env), speed: 0 }),
    draw(ctx, t, env) {
      const box = crateSpot(Math.min(t, BOOM), env);
      // Orange marker smoke, thick after landing.
      if (t < BOOM + 1.4)
        motionArt.trail(ctx, t, {
          life: 2.6, every: 0.05, alpha: 0.5, size: [1.4, 8], tones: ["#ff9a5a", "#f08a56", "#cf7a62", "#a5707a"], rise: 14, wind: -13, spread: 14, seed: 12, until: Math.min(BOOM, OPEN + 1.4),
          at: (born) => {
            const old = crateSpot(born, env);
            return { x: old.x - 22, y: old.y - 28, power: 0.9 };
          },
        });
      const done = smooth(LAND + 0.1, LAND + 1.5, t);
      if (t < BOOM) {
        // Parachute: pulls while falling, then sinks behind the crate and flutters.
        const cx = box.x - box.swing * 78 - done * 62,
          cy = box.y - 92 + done * 88;
        ctx.save();
        if (done < 1) {
          ctx.globalAlpha = 1 - done;
          ctx.fillStyle = "#d9c9b4";
          for (const side of [-44, -20, 0, 20, 44])
            for (let j = 0; j <= 58; j++) {
              const f = j / 58;
              ctx.fillRect(Math.round(mix(cx + side, box.x + side * 0.42, f)), Math.round(mix(cy, box.y - 32, f)), 1, 1);
            }
          ctx.globalAlpha = 1;
        }
        const high = Math.max(0.16, 1 - done * 0.86) * (1 + 0.03 * Math.sin(t * 7)),
          rows = canopy.canvas.height;
        for (let y = 0; y < Math.round(rows * high); y++) {
          const from = Math.floor(y / high),
            wave = Math.round(Math.sin(y * 0.5 + t * 6) * (0.6 + done * 1.6));
          ctx.drawImage(canopy.canvas, 0, from, canopy.canvas.width, 1, Math.round(cx + canopy.x + wave), Math.round(cy + (canopy.y + rows) - rows * high + y), canopy.canvas.width, 1);
        }
        ctx.restore();
        ctx.fillStyle = "#12101f66";
        const wide = 30 * clamp(1 - (env.ground - box.y) / 260, 0.1, 1);
        ctx.fillRect(Math.round(env.w * 0.56 - wide), env.ground - 1, Math.round(wide * 2), 3);
        const open = smooth(OPEN, OPEN + 0.4, t) * 1.75;
        blit(ctx, crateArt, box.x, box.y);
        lid(ctx, box.x + 28, box.y - 31, open);
        // Unwanted things fly out while he digs.
        for (let k = 0; k < 7; k++) {
          const age = t - (OPEN + 0.55 + k * 0.24);
          if (age < 0 || age > 1.3) continue;
          const x = box.x - 6 + (hash(k, 1, 4) - 0.35) * 90 * age,
            y = Math.min(env.ground - 2, box.y - 32 - (70 + 40 * hash(k, 2, 4)) * age + 150 * age * age);
          ctx.fillStyle = INK;
          ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 5, 5);
          ctx.fillStyle = ["#d9a441", "#8fb0b0", "#c8453c", "#a8a46b"][k % 4];
          ctx.fillRect(Math.round(x), Math.round(y), 3, 3);
        }
      }
      // Dust of the touchdown.
      const since = t - LAND;
      if (since > 0 && since < 1) {
        ctx.save();
        for (let k = 0; k < 18; k++) {
          const side = k % 2 ? 1 : -1;
          ctx.globalAlpha = 0.5 * (1 - since);
          ctx.fillStyle = k % 3 ? "#c9a08c" : "#8a6c6c";
          blob(ctx, env.w * 0.56 + side * (16 + 52 * (1 - Math.exp(-since * 5)) * hash(k, 1, 5)), env.ground - 2 - 20 * since * hash(k, 2, 5), 1.5 + 5 * hash(k, 3, 5) * Math.min(1, since * 4));
        }
        ctx.restore();
      }
      if (t >= BOOM) {
        const age = t - BOOM;
        for (let k = 0; k < 16; k++) {
          const x = env.w * 0.56 + (hash(k, 1, 6) - 0.5) * 330 * age,
            y = env.ground - 12 - (110 + 130 * hash(k, 2, 6)) * age + 210 * age * age;
          if (y > env.ground || age > 2) continue;
          const flip = Math.floor(age * 16 + k) % 2;
          ctx.fillStyle = k % 3 ? "#5b6348" : "#7c4334";
          ctx.fillRect(Math.round(x), Math.round(y), flip ? 7 : 2, flip ? 2 : 7);
        }
      }
      const now = scavState(t, env);
      if (now.x < -55 || now.x > env.w + 55) return;
      const held = t > REACH && t < FLEE + 0.25,
        digging = smooth(REACH + 0.2, OPEN, t) * (1 - smooth(PROUD - 0.2, PROUD + 0.1, t)),
        proud = smooth(PROUD - 0.1, PROUD + 0.2, t);
      const phase = loop(now.x / scav.stride + scav.start, 1),
        effort = clamp(now.speed / 105, 0, 1.15);
      let pose = blend(running(phase, scav.stride, effort), READY, 1 - smooth(0.12, 0.5, effort));
      if (held) pose = blend(pose, { ...READY, hip: [4, -23], lean: 0.62, near: [-7, -4, 0], far: [9, -4, 0], head: [3, 3 + Math.sin(t * 9), 0] }, digging);
      const extra = { speed: now.speed, high: Math.max(0, -pose.hip[1] - 26) };
      ctx.save();
      ctx.translate(Math.round(now.x), env.ground + 1);
      if (t > REACH + 0.1) {
        const dig = [27 + 3 * Math.sin(t * 13), -30 + 3 * Math.cos(t * 11)],
          dig2 = [30 + 3 * Math.cos(t * 12), -31 + 3 * Math.sin(t * 10)];
        const show = [12, -57 + 1.5 * Math.sin(t * 8)],
          carry = [12 + 1.4 * Math.sin(phase * 12.6), -31];
        const run = smooth(FLEE - 0.1, FLEE + 0.3, t),
          grab = [mix(show[0], carry[0], run), mix(show[1], carry[1], run)];
        const one = [mix(dig[0], grab[0], proud), mix(dig[1], grab[1], proud)];
        extra.hands = [one, [mix(dig2[0], grab[0] + 7, proud), mix(dig2[1], grab[1] + 1, proud)]];
        if (t > PROUD - 0.1) extra.held = () => card(ctx, one[0] + 9, one[1] - 5, 0.12 * Math.sin(t * 5) - 0.1);
      }
      person(ctx, scav, pose, t, extra);
      ctx.restore();
    },
    glow(ctx, t, env) {
      // Golden light from the open crate.
      const power = smooth(OPEN + 0.1, OPEN + 0.5, t) * (t < BOOM ? 1 : 0);
      if (power > 0) {
        const box = crateSpot(t, env);
        ctx.save();
        for (let k = 0; k < 11; k++) {
          const f = loop(t * 0.7 + hash(k, 1, 2), 1);
          ctx.globalAlpha = power * (1 - f) * 0.9;
          ctx.fillStyle = k % 2 ? "#ffd98a" : "#fff3c4";
          ctx.fillRect(Math.round(box.x - 22 + 44 * hash(k, 2, 2)), Math.round(box.y - 33 - f * 26), 1, 2);
        }
        ctx.globalAlpha = power * (0.5 + 0.1 * Math.sin(t * 9));
        ctx.fillStyle = "#ffc75a";
        ctx.fillRect(Math.round(box.x - 24), Math.round(box.y - 33), 48, 2);
        ctx.restore();
      }
      const shine = t - PROUD;
      if (shine > 0.1 && shine < 0.9) {
        const { x } = scavState(t, env),
          r = Math.round(7 * Math.sin((shine / 0.9) * Math.PI));
        ctx.fillStyle = "#fffbe6";
        ctx.fillRect(Math.round(x + 28 - r), env.ground - 70, r * 2 + 1, 1);
        ctx.fillRect(Math.round(x + 28), env.ground - 70 - r, 1, r * 2 + 1);
      }
    },
    flash: (t, env) => (t > OPEN && t < BOOM ? { x: env.w * 0.56, y: env.ground - 40, power: 0.7 * smooth(OPEN, OPEN + 0.5, t), radius: 90 } : null),
    close(ctx, t) {
      const phase = loop((t * 118) / scav.stride, 1),
        pose = running(phase, scav.stride);
      ctx.save();
      ctx.translate(-34, 0);
      const spot = [12 + 1.4 * Math.sin(phase * 12.6), -32];
      person(ctx, scav, pose, t, { speed: 118, hands: [spot, [spot[0] + 7, spot[1] + 1]], held: () => card(ctx, spot[0] + 7, spot[1] - 4, 0.1 * Math.sin(t * 5)) });
      ctx.restore();
      ctx.save();
      ctx.translate(36, 0);
      const open = 0.9 + 0.8 * Math.sin(t * 0.8);
      blit(ctx, crateArt, 0, 0);
      lid(ctx, 28, -31, clamp(open, 0, 1.75));
      ctx.restore();
    },
  };
  // The crew of the bunker is dressed on the same skeleton.
  const rig = { running, blend, headOf, camo, every, grip, near, webbing, bag, KNEEL, STAND, READY, person, head, leg, torso, bone, glove, pouch, crease, CHAR, LEATHER, SKIN, SLATE, OD, KHAKI, weapons };
  return { goonsi: patrol, price, zrzut, rig };
}
