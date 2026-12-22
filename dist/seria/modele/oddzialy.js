"use strict";
// Two more squads on the skeleton from postacie.js: marines from Black Mesa and the sawmill boss with his guards.
function createSquads(rig) {
  const { INK, RAMPS, clamp, mix, hash, loop } = pixelArt;
  const { smooth, course, blob, trail } = motionArt;
  const { rect, layers, bone } = partArt;
  const { running, blend, headOf, camo, every, near, webbing, bag, grip, KNEEL, STAND, READY, person, head, leg, torso, glove, pouch, crease, CHAR, LEATHER, SKIN, OD, KHAKI } = rig;

  // ---- Cloth ----
  const WHITE = ["#fffaf0", "#e9e1dc", "#cbc2c3", "#a39aa2", "#7a7380", "#524d5c"],
    GREY = ["#bdb5b7", "#918a92", "#736d79", "#585463", "#444150", "#302e3c"],
    BLACK = ["#77747c", "#4a4952", "#35353f", "#282832", "#1e1e28", "#15151f"],
    URBAN = [WHITE, GREY, RAMPS.black],
    DARK_SKIN = ["#d08a5c", "#a5633f", "#844b33", "#66392b", "#4a2a26", "#33202a"],
    PARKA = ["#a3a9ba", "#6a7083", "#4f5467", "#3d4153", "#2d303f", "#20222e"],
    FUR = ["#f0d8b0", "#c9a275", "#a07b56", "#765a44", "#524037", "#362c2e"],
    PINE = ["#b7bd94", "#7a8463", "#5d684e", "#475140", "#343c33", "#252b29"],
    WOOD = ["#f0b27a", "#c07a48", "#965a38", "#6e4230", "#4e312a", "#352428"],
    WOODLAND = [PINE, RAMPS.brown, RAMPS.black];

  // ---- Weapons ----
  const weapons = {
    mp5: {
      muzzle: [25, -2.2], fore: [13.4, 2.6],
      art: layers([
        { at: rect(-13, -3.4, 8, 1.7), ramp: CHAR, tone: 1.6 },
        { at: rect(-14.4, -4.4, 2.4, 6.6), ramp: CHAR, tone: 1.8 },
        grip,
        { at: [[4, 0], [7.6, 0], [10.4, 8], [7, 9]], ramp: CHAR, tone: 1.7, detail: (u, v) => (every(v, 2.2, 0.8) ? 1 : 0) },
        // Grenade launcher under the barrel.
        { at: rect(9.6, -0.6, 12, 3.4), ramp: BLACK, tone: 0.9, fall: 2.4, detail: (u) => (u > 20.4 ? "#0d0e16" : near(u, 12, 0.6) ? 1.2 : 0) },
        { at: rect(-5.6, -4.4, 15, 4.8), ramp: CHAR, tone: 1.2, fall: 2.2, detail: (u, v) => (u > 0 && u < 4 && v > -3 && v < -1.8 ? 2 : 0) },
        { at: rect(9, -4.2, 11, 3.6), ramp: BLACK, tone: 0.8, fall: 2, detail: (u, v) => (every(u, 2.4, 0.9) && v > -3.4 ? 1.6 : 0) },
        { at: rect(19.6, -3, 5.4, 1.8), ramp: CHAR, tone: 1.2 },
        { at: rect(17.8, -6.8, 2.6, 2.8), ramp: CHAR, tone: 1.4 },
        { at: rect(-4, -6.4, 2.6, 2.2), ramp: CHAR, tone: 1.6 },
      ]),
    },
    shotgun: {
      muzzle: [34, -2.4], fore: [16, 1.8],
      art: layers([
        { at: [[-15, -2.4], [-5, -4], [-5, -1.4], [-10, 0.6], [-15, 2.8]], ramp: BLACK, tone: 1.4 },
        grip,
        { at: rect(9, -4, 25, 2.2), ramp: CHAR, tone: 1, fall: 1.8, detail: (u) => (u > 32.6 ? 1.6 : 0) },
        { at: rect(10, -1.6, 21, 1.8), ramp: CHAR, tone: 1.8 },
        { at: rect(11.4, -1.8, 9.4, 4), ramp: BLACK, tone: 0.9, fall: 2, detail: (u) => (every(u, 2, 0.9) ? 1.4 : 0) },
        { at: rect(-5.8, -4.6, 15.6, 5), ramp: BLACK, tone: 0.9, fall: 2.2, detail: (u, v) => (u > 1 && u < 6 && v > -3 && v < -1.4 ? "#8d8a8c" : 0) },
        { at: rect(31, -5.4, 1.6, 1.6), ramp: CHAR, tone: 1 },
      ]),
    },
    svds: {
      muzzle: [45, -2.2], fore: [15, 1.6],
      art: layers([
        { at: rect(24, -3, 15, 1.8), ramp: CHAR, tone: 1.3 },
        { at: rect(38, -3.6, 7, 3), ramp: CHAR, tone: 1.1, detail: (u) => (every(u, 2, 0.9) ? 1.3 : 0) },
        { at: rect(33.6, -5.6, 1.8, 3), ramp: CHAR, tone: 1.4 },
        // Tube stock with a cheek rest.
        { at: rect(-16, -3.8, 11, 1.7), ramp: CHAR, tone: 1.4 },
        { at: rect(-13, -5.6, 6, 2.2), ramp: BLACK, tone: 1 },
        { at: [[-17.4, -4.6], [-14.8, -4.6], [-14.8, 3.6], [-17.4, 3]], ramp: BLACK, tone: 1.3 },
        { at: [[-15.4, 1.8], [-5, -1.4], [-5, 0], [-15.4, 3.2]], ramp: CHAR, tone: 1.8 },
        grip,
        { at: [[4.4, 0], [10, 0], [10.6, 5.6], [6, 6.4]], ramp: CHAR, tone: 1.6, detail: (u, v) => (every(v, 2, 0.8) ? 0.9 : 0) },
        { at: rect(-5.6, -4.6, 16.4, 5), ramp: CHAR, tone: 1.2, fall: 2.2, detail: (u, v) => (u > 1 && u < 6 && v > -3.4 && v < -2 ? 2 : 0) },
        { at: rect(10.6, -4.4, 14, 4.4), ramp: BLACK, tone: 0.7, fall: 2.2, detail: (u, v) => (every(u, 3.4, 1.6) && v > -3.2 && v < -1.2 ? 2 : 0) },
        // PSO scope on a side mount.
        { at: rect(1, -6.6, 4, 2.4), ramp: CHAR, tone: 1.8 },
        { at: rect(-4, -9, 14.4, 2.8), ramp: CHAR, tone: 0.8, fall: 2.2 },
        { at: rect(-6.4, -9.4, 3.4, 3.8), ramp: BLACK, tone: 1.2 },
        { at: rect(9.6, -9.8, 4.6, 4.6), ramp: CHAR, tone: 1, detail: (u) => (u > 13 ? "#8fd3d6" : 0) },
      ]),
    },
    ak: {
      muzzle: [33, -2.4], fore: [13.4, 2],
      art: layers([
        { at: rect(18, -3, 10, 1.7), ramp: CHAR, tone: 1.4 },
        { at: rect(18, -5, 6, 1.6), ramp: CHAR, tone: 1.6 },
        { at: rect(27, -3.8, 6, 3.2), ramp: CHAR, tone: 1.1, detail: (u) => (every(u, 2.6, 1) ? 1.2 : 0) },
        { at: rect(25, -6.2, 1.7, 3), ramp: CHAR, tone: 1.4 },
        { at: [[-15, -3.4], [-5, -3.8], [-5, -0.8], [-10, 0.6], [-15, 3.2]], ramp: BLACK, tone: 1.2 },
        grip,
        { at: [[3.4, 0], [7.6, 0], [11.6, 7.4], [8.2, 9.4]], ramp: CHAR, tone: 1.5, detail: (u, v) => (every(v, 2.4, 0.9) ? 1 : 0) },
        { at: rect(-5.4, -4.4, 14, 4.8), ramp: CHAR, tone: 1.1, fall: 2.2, detail: (u, v) => (u > 1 && u < 5 && v > -3 && v < -1.8 ? 2 : 0) },
        { at: rect(8.4, -4.2, 10, 4.2), ramp: BLACK, tone: 0.8, fall: 2.2, detail: (u, v) => (every(u, 2.8, 1) && v > -3.4 ? 1.5 : 0) },
        { at: rect(16, -0.6, 5, 2.6), ramp: CHAR, tone: 1.4, detail: (u) => (u > 19.8 ? "#fff3cf" : 0) },
        { at: rect(-2, -7.8, 7, 3.2), ramp: BLACK, tone: 0.9, detail: (u) => (u > 3.8 ? "#ff9a5c" : 0) },
      ]),
    },
    sks: {
      muzzle: [38, -2.2], fore: [14.6, 1.8],
      art: layers([
        { at: rect(20, -3, 18, 1.7), ramp: CHAR, tone: 1.4 },
        { at: rect(35, -5, 1.7, 2.4), ramp: CHAR, tone: 1.2 },
        { at: rect(20, -1.4, 8, 1.4), ramp: CHAR, tone: 2 },
        { at: [[-16, -2.6], [-6, -3.8], [2, -3.6], [2, 0.8], [-3, 2.8], [-6, 0.8], [-16, 4]], ramp: WOOD, tone: 1.1, fall: 1.8, detail: (u) => (u < -14.4 ? "#2c2b39" : every(u * 0.7, 3, 0.6) ? 0.7 : 0) },
        { at: rect(3.4, 0, 5.4, 5.6), ramp: CHAR, tone: 1.6 },
        { at: rect(1.4, -4.4, 20, 4.2), ramp: WOOD, tone: 0.9, fall: 2.2, detail: (u) => (every(u * 0.7, 3.4, 0.6) ? 0.7 : 0) },
        { at: rect(-3.6, -5, 12, 2.6), ramp: CHAR, tone: 1.1, fall: 1.6 },
        { at: rect(-2.6, -8.8, 12, 2.6), ramp: CHAR, tone: 0.8, fall: 2 },
        { at: rect(8.8, -9.4, 3.8, 3.8), ramp: CHAR, tone: 1, detail: (u) => (u > 11.4 ? "#8fd3d6" : 0) },
        { at: rect(2, -6.4, 3, 1.8), ramp: CHAR, tone: 1.8 },
      ]),
    },
  };

  // ---- Marines ----
  const HEADS = {
    mask: [
      "......kkkkkkkkk.....",
      "....kkWWWVUUWWkk....",
      "...kVWWTTVWWWUUWk...",
      "..kVWWUTTVWWUUWWWk..",
      "..kVVUWWWWWTTWWWVk..",
      ".kUVTTWWVUWWTWWUUWk.",
      ".kUVTWWVUUUWWWWUVWk.",
      ".kTUVVVVUUVVVTVVVVk.",
      ".kTTUUUUUUUTTTUUUUk.",
      "..kkkkkkkkkkkkkkkkk.",
      "..kaabbkkkkkbkkkkk..",
      "..kabbkGGEEGkGGEGk..",
      "..kaabkGGGEGkGGGGk..",
      "..kaabkGGGGGkGGGGk..",
      "..kaabbkkkkkbkkkkbk.",
      "...kaabbbbccccbbbbk.",
      "...kaaabbckkkkcckkk.",
      "....kaabbkjggjkkjgjk",
      "....kaaabkgkkgkkggjk",
      ".....kaaakjggjkkjjk.",
      "......kkaakkkkkkkk..",
      "........kkkkkk......",
    ],
    beret: [
      "......kkkkkkkk......",
      "....kkSSSSSRRRkkk...",
      "..kkSSRRRRRRRRRRRkk.",
      ".kSRRRRRRRRRkkkRRRRk",
      ".kRRRRRRRRRRkyzkRRQk",
      ".kQRRRRRRRRRkxykRQQk",
      ".kQQQRRRRRRRRkkRRQk.",
      "..kkQQQQQQQQQQQQkk..",
      "..kaakkkkkkkkkkkk...",
      "..knqrsttttttttttk..",
      "..knqrsttttttttttk..",
      "..kqqrstnnnnttnnnk..",
      "..krsrsttzkttrtzkk..",
      "..kstrsttttttstttk..",
      "..krsrstttttsrsttk..",
      "...krrssttttrrrttk..",
      "...krrrsttttttttk...",
      "...kkrrrstrnnnnnk...",
      "....krrrsssttttk....",
      "....kkrrrrsssstk....",
      "......kkkkkkkkk.....",
    ],
    balaclava: [
      "......kkkkkkkk......",
      "....kkcjcjcccckk....",
      "...kbcccccccccjck...",
      "..kbbbcbcccccccccck.",
      "..kbbbbbbbcbcccccck.",
      "..kabbbbbbbbbbcbcck.",
      "..kkkkkkkkkkkkkkkkkk",
      "..kkkkjgggjkkjggyjk.",
      "..kabkjjggyjkjjggjk.",
      "..kabkjjjjgjkjjjjk..",
      "..kabbkkkkkbkkkkkk..",
      "..kabbbbbbbbccbbbck.",
      "..kaabbbbbbbccbbbck.",
      "..kaabbbbbbbbccccbk.",
      "...kaabbbbbbbbbbbk..",
      "...kaaabbbbbbbbbk...",
      "....kaaabbbbbbbbk...",
      "....kkaaaabbbbbk....",
      "......kkkkkkkkk.....",
    ],
    flattop: [
      "....kkkkkkkkkkkkk...",
      "...kjcjbjcbcjbcjbk..",
      "...kcbbbcbbbcbbbbk..",
      "...kbabbabbabbabbk..",
      "...kjbabaabaababak..",
      "..kgjaabaabaabaakk..",
      "..kjgjNBBBBBLLLLLk..",
      "..kgjgBBLLLLLLLLLk..",
      "..kjgNBLLBLLLLBLLk..",
      "..kgjBBaaaaaBaaaak..",
      "..kBNBBLBzkLNBzkk...",
      "..kBLNBLLBBLNLBLk...",
      "..kNBNBLLLLNNLLLBk..",
      "...kNBBLLLBNNNNBBk..",
      "...kNBBLLNBBLLLBk...",
      "...kNNBBNakkkkkkk...",
      "...kNNBBBLNLLLLk....",
      "....kNNBBBLLLLLk....",
      "....kkNNBBBBBBkk....",
      "......kkkkkkkk......",
    ],
  };
  // Sleeves rolled up above the elbow, bare forearms and black gloves.
  const sleeve = (seed) => (u, v) => (u > 8.2 ? [WHITE, u > 9.4 ? 1.6 : -0.4] : [camo(URBAN, seed)(u, v), crease(u, v, seed)]);
  const bare = (skin) => (u) => (u > 7.6 ? [BLACK, near(u, 8.2, 0.6) ? -0.6 : 0.4] : [skin, u < 4 ? -0.1 : 0.4]);
  function marine({ name, start, face, gun, skin = SKIN, seed, antenna, wear }) {
    return {
      name, start, gun, stride: 76, face: head(face, { lift: 3 }), neck: [2.4, -21.5],
      near: leg(URBAN, seed, false, WHITE, BLACK), far: leg(URBAN, seed + 4, true, GREY, BLACK),
      torso: torso({
        shirt: [BLACK, BLACK, BLACK], vest: BLACK, belt: CHAR,
        extra: [
          // Olive straps over the black vest, a knife, a radio and a row of pouches.
          { at: [[-7.6, -21], [-4.4, -23.4], [2.4, -9], [-0.6, -8.6]], ramp: OD, tone: 1.6 },
          { at: [[5.4, -20.8], [8, -19.6], [4.4, -9], [1.8, -9.4]], ramp: OD, tone: 1.2 },
          { at: rect(5.2, -18.4, 3.6, 5.8), ramp: BLACK, tone: 0.8, detail: (u, v) => (v < -16.8 ? "#ff9a4a" : near(v, -14.6, 0.5) ? 1.4 : 0) },
          pouch(-7.8, -9.8, 4.4, 7.6, OD, 1.9), pouch(-3.4, -9.8, 4.2, 7.8, OD, 1.5), pouch(0.8, -9.8, 4.4, 7.8, OD, 1.3), pouch(5.2, -9.6, 5, 7.4, OD, 1.1),
        ],
      }),
      pack: bag([
        { at: [[-11, -14], [-8, -17], [1, -16], [3, 7], [-9, 9], [-13, 4]], ramp: OD, tone: 1.6, fall: 1.6, detail: (u, v) => (near(v, -8) || near(v, 1) ? 1.5 : near(u, -5, 0.6) ? 1 : blotchy(u, v)) },
        { at: rect(-12, -5.6, 7, 9), ramp: OD, tone: 1.4, detail: (u, v) => (near(v, -3.6, 0.6) ? 1.7 : near(u, -8.6, 0.7) && v < -1 ? "#c9b98a" : 0) },
      ]),
      upper: bone(10.6, 4.5, 4.1, { paint: sleeve(seed + 1) }), fore: bone(10.2, 3.6, 2.8, { paint: bare(skin) }),
      upperFar: bone(10.6, 4.3, 3.9, { dark: 1.3, paint: sleeve(seed + 2) }), foreFar: bone(10.2, 3.4, 2.7, { dark: 1.1, paint: bare(skin) }),
      hand: glove(BLACK, 1), hair: [], fringe: [], antenna, wear,
    };
  }
  const blotchy = (u, v) => (hash(Math.floor(u / 3), Math.floor(v / 3), 77) > 0.7 ? 0.8 : 0);
  function cigar(g, x, y) {
    g.fillStyle = INK;
    g.fillRect(x + 4, y - 5, 9, 4);
    g.fillStyle = "#8a5a3a";
    g.fillRect(x + 5, y - 4, 6, 2);
    g.fillStyle = "#b97f50";
    g.fillRect(x + 5, y - 4, 6, 1);
    g.fillStyle = "#ff9a4a";
    g.fillRect(x + 11, y - 4, 1, 2);
  }

  // ---- The sawmill boss and his guards ----
  const HOOD = [
    "......kkkkkkkk......",
    "....kkVVUUUUUUkk....",
    "...kVVUUUUUUUUUUk...",
    "..kVUUUUUUUUUUUUTk..",
    "..kVUUUUUUUTTTTTTTk.",
    ".kVUUUUUUTTkkkkkkTTk",
    ".kUUUUUUTkkabbbbbkTk",
    ".kUUUUUTkabbbbbbbbkk",
    ".kUUUUUTkrrsstttsstk",
    ".kUUUUUTknnnstsnnnk.",
    ".kUUUUUTkrzkstrzksk.",
    ".kTUUUUTkrrsstttssk.",
    ".kTUUUUTkaabbccccbk.",
    ".kTUUUUTkaaabbcccck.",
    ".kTTUUUUTkaabbbcccck",
    "..kTTUUUTkaaabbbcck.",
    "..kTTTUUUTkaaabbbk..",
    "...kTTTUUUTkkkkkk...",
    "....kkTTTUUUTTkk....",
    "......kkkkkkkk......",
  ];
  const HELMET = [
    "......kkkkkkkk......",
    "....kkcjjjcccckk....",
    "...kcjccccccccbck...",
    "..kbcccccccbbccbck..",
    "..kbbccbbbbbbbbbck..",
    ".kbbbbbbbbbbbbbbbbk.",
    ".kabbbbbbbbbbbbckjjk",
    ".kaabkkkkbbbbbbbkjkk",
    ".kkkkjgjjkkkkkkkkkk.",
    "..kkjgggjkmmmmmmmk..",
    "..kkjgjjjkssttsttk..",
    "..kkjjjjjkzkstzktk..",
    "..kamkjjkmsstttsk...",
    "..kammkkmmmmmmmmmk..",
    "...kmmmmmoommmoomk..",
    "...kammmmmommmmmmk..",
    "....kammmmmmommmk...",
    "....kkaammmmmmmk....",
    "......kkkkkkkkk.....",
  ];
  const JUNGLE = [
    ".......kkkkkkk......",
    ".....kkuuooooukk....",
    "....koouoooomooomk..",
    "....kooooomooooomk..",
    "....kmoooomoooomok..",
    "....kaakaaakaaakak..",
    "..kkmoooooooooomokk.",
    ".koooouuoooouuooouuk",
    "kmmmoooooommoooooouk",
    ".kkmmmmmmmmmmmmmmkk.",
    "...kabkkkkkkkkkkk...",
    "...kabbkrssttsttk...",
    "...kabbkrzkstzkttk..",
    "...kabbkkrsstttsk...",
    "...kabbbbkkkkkkkk...",
    "...kaabbbbccbbccbk..",
    "...kaabbbbbbccbbck..",
    "....kaabbbbbbbbbk...",
    "....kkaaabbbbbbkk...",
    "......kkkkkkkkk.....",
  ];
  const BEARD = [
    "......kkkkkkkk......",
    "....kkmoomoomokk....",
    "...kmomoomoomoomk...",
    "..kmomoomoomoomook..",
    "..kmmoomoomoomoook..",
    "..kmmomoomoomoomook.",
    "..kmmmmmmmmmmmmmmmk.",
    "..kaommoomoomoomook.",
    "..kkkkkkkkkkkkkkkk..",
    "..kqrrsttttttttttk..",
    "..kqqrsnnnnttnnnk...",
    "..krsrsttzkttrzkk...",
    "..kstrsttttttstttk..",
    "..kqrqrstttssrsttk..",
    "..kqqqqqrqqqrrrqk...",
    "...kqlqqqqllqqqlqk..",
    "...kqqlqqqkrrrkqqk..",
    "....kqqlqqqllqqqk...",
    "....kkqqqlqqqlqk....",
    "......kkqqqqqkk.....",
    "........kkkkk.......",
  ];
  const slung = weapons.ak.art;
  const parka = (seed) => (u, v) => [PARKA, crease(u, v, seed) + (near(u, 9.6, 0.7) ? 1.2 : 0)];
  const boss = {
    name: "Szturman", start: 0.2, stride: 50, gun: weapons.svds, face: head(HOOD, { lift: 4 }), neck: [2.4, -21.5],
    near: leg(WOODLAND, 61, false, PINE, KHAKI), far: leg(WOODLAND, 66, true, PINE, KHAKI),
    torso: layers([
      // A long winter parka: pockets, storm flap, rifle sling and a fur collar.
      { at: [[-9.6, 8.6], [-9.8, -10], [-8.4, -19], [-3.4, -24], [4, -24], [9, -18.4], [10.2, -8], [10, 8.6]], ramp: PARKA, tone: 1.8, fall: 1.4, detail: (u, v) => (v > 7 ? 1.3 : near(v, -3.4, 0.6) ? 1.2 : crease(u * 1.6, v / 3, 8) * 0.7) },
      { at: [[4.4, -22], [7, -20], [8.2, 8.4], [5.4, 8.4]], ramp: PARKA, tone: 1.1, detail: (u, v) => (every(v + 1, 6, 1.2) && u > 5.8 ? "#c9b98a" : near(u, 5, 0.6) ? 1.6 : 0) },
      { at: rect(-5.4, -1, 8, 6.4), ramp: PARKA, tone: 1.4, detail: (u, v) => (v < 1 ? -0.7 : near(v, 1.6, 0.6) ? 1.6 : 0) },
      { at: [[-7, -22.6], [-4.4, -24], [9.4, -7.6], [8.6, -4.6]], ramp: LEATHER, tone: 1.6 },
      { at: [[-12, -23], [-9, -28], [-2, -29], [6, -27], [9.6, -22.4], [7, -18.6], [1, -17.6], [-6, -18], [-11, -19.6]], ramp: FUR, tone: 1.4, fall: 1.8, detail: (u, v) => (hash(Math.floor(u * 0.9), Math.floor(v * 0.9), 5) - 0.42) * 3.4 },
    ]),
    // His second rifle hangs across the back.
    pack: (ctx, x, y, angle) => slung(ctx, x - 5, y - 6, 1.42 + angle),
    upper: bone(10.6, 4.7, 4.2, { paint: parka(3) }), fore: bone(10.2, 4.2, 3.4, { paint: parka(5) }),
    upperFar: bone(10.6, 4.4, 4, { dark: 1.4, paint: parka(4) }), foreFar: bone(10.2, 4, 3.2, { dark: 1.2, paint: parka(6) }),
    hand: glove(SKIN, 1.4), hair: [], fringe: [],
  };
  const dressed = (ramps, seed, cuff) => ({
    upper: bone(10.6, 4.4, 3.8, { paint: (u, v) => [camo(ramps, seed)(u, v), crease(u, v, seed)] }),
    fore: bone(10.2, 3.6, 2.8, { paint: (u, v) => (u > 8.4 ? [cuff, 0] : [camo(ramps, seed + 1)(u, v), crease(u, v, seed + 2)]) }),
    upperFar: bone(10.6, 4.2, 3.6, { dark: 1.4, paint: (u, v) => [ramps[0], crease(u, v, seed + 3)] }),
    foreFar: bone(10.2, 3.5, 2.7, { dark: 1.2, paint: (u, v) => [ramps[0], crease(u, v, seed + 4)] }),
    hair: [], fringe: [], stride: 50, neck: [2.4, -21.5],
  });
  const BLACKS = [CHAR, PINE, BLACK];
  const guards = {
    // Helmet, headset and a lamp on the rifle: walks in front.
    first: {
      ...dressed(BLACKS, 71, CHAR), name: "Strażnik w hełmie", start: 0.62, gun: weapons.ak, face: head(HELMET, { lift: 3 }), hand: glove(CHAR, 1.2),
      near: leg(BLACKS, 72, false, CHAR, BLACK), far: leg(BLACKS, 75, true, CHAR, BLACK),
      torso: torso({ shirt: BLACKS, vest: BLACK, belt: CHAR, extra: [pouch(-0.4, -9.6, 3.6, 7.4, CHAR, 1.3), pouch(3.2, -9.6, 3.6, 7.4, CHAR, 1.1), pouch(6.8, -9.2, 3.6, 6.8, CHAR, 1), { at: rect(4, -17.6, 5, 3), ramp: PINE, tone: 0.9 }, pouch(-6.6, -9, 5, 6.6, PINE, 1.6)] }),
      pack: bag([{ at: [[-9, -11], [-7, -13], [2, -13], [3, 5], [-8, 6], [-10, 3]], ramp: CHAR, tone: 1.5, detail: webbing(-9) }]),
      antenna: [-8, -12, 25],
    },
    // Jungle hat and a pack for a week in the forest.
    second: {
      ...dressed(WOODLAND, 81, LEATHER), name: "Strażnik w kapeluszu", start: 0.36, gun: weapons.sks, face: head(JUNGLE, { lift: 3 }), hand: glove(LEATHER, 1.6),
      near: leg(WOODLAND, 82, false, PINE), far: leg(WOODLAND, 85, true, PINE),
      torso: torso({ shirt: WOODLAND, vest: PINE, belt: LEATHER, extra: [pouch(0, -9.6, 4.6, 7.4, KHAKI, 1.7), pouch(5, -9.4, 5, 7, KHAKI, 1.4), pouch(-6.8, -8.8, 5, 6.6, PINE, 1.6)] }),
      pack: bag([
        { at: [[-13, -16], [-10, -19], [1, -18], [3, 9], [-10, 11], [-14, 7]], ramp: PINE, tone: 1.4, fall: 1.6, detail: (u, v) => (near(v, -9) || near(v, 2) ? 1.6 : near(u, -6, 0.6) ? 1 : 0) },
        { at: rect(-13.6, -6, 8, 10), ramp: PINE, tone: 1.1, detail: (u, v) => (near(v, -4, 0.6) ? 1.7 : near(u, -9.6, 0.7) && v < -1 ? "#c9b98a" : 0) },
        { at: [[-13, -23], [1, -23], [3, -21], [3, -18.6], [-14, -18.2], [-14, -21]], ramp: KHAKI, tone: 1.5, fall: 2, detail: (u) => (near(u, -9, 0.8) || near(u, -2, 0.8) ? 1.8 : 0) },
      ]),
    },
    // Woollen cap and a beard: watches the rear.
    third: {
      ...dressed([PINE, OD, RAMPS.black], 91, CHAR), name: "Strażnik z brodą", start: 0.9, gun: weapons.ak, face: head(BEARD, { lift: 4 }), hand: glove(CHAR, 1.4),
      near: leg([RAMPS.black, PINE, CHAR], 92, false, CHAR), far: leg([RAMPS.black, PINE, CHAR], 95, true, CHAR),
      torso: torso({ shirt: [PINE, OD, RAMPS.black], vest: OD, belt: CHAR, extra: [pouch(-0.4, -9.6, 3.6, 7.4, OD, 1.5), pouch(3.2, -9.6, 3.6, 7.4, OD, 1.3), pouch(6.8, -9.2, 3.6, 6.8, OD, 1.1), { at: rect(3.4, -17.8, 3, 5), ramp: CHAR, tone: 1.2, detail: (u, v) => (v < -16.6 ? "#7dffb0" : 0) }] }),
      pack: bag([
        { at: [[-11, -13], [-8, -15], [1, -15], [3, 8], [-9, 9], [-12, 5]], ramp: OD, tone: 1.7, detail: (u, v) => (near(v, -6) || near(v, 2) ? 1.5 : near(u, -5, 0.6) ? 1 : 0) },
        { at: rect(-11.6, -4, 7, 8.6), ramp: PINE, tone: 1.4, detail: (u, v) => (near(v, -2.4, 0.6) ? 1.6 : 0) },
      ]),
    },
  };

  // ---- Movement ----
  // A walk keeps one foot on the ground at all times: heel down, roll over the sole, push off.
  const DOWN = 0.6;
  function walkFoot(q, stride) {
    const half = (stride * DOWN) / 2,
      push = 0.58;
    if (q < DOWN) {
      const a = q < 0.09 ? mix(-0.26, 0, q / 0.09) : push * smooth(0.36, DOWN, q);
      return [half - stride * q + (a > 0 ? 8 * (1 - Math.cos(a)) : 0), a > 0 ? -(8 * Math.sin(a) + 4 * Math.cos(a)) : -(4 + 4 * Math.sin(-a)), a];
    }
    const f = (q - DOWN) / (1 - DOWN);
    return [mix(8 * (1 - Math.cos(push)) - half, half, smooth(0, 1, f) * 0.7 + f * 0.3), mix(-7.7, -5, f) - 3.2 * Math.sin(Math.PI * f), mix(push, -0.26, smooth(0.1, 1, f)) + 0.42 * Math.sin(Math.PI * Math.min(1, f * 1.5))];
  }
  function walking(phase, stride) {
    const beat = phase * Math.PI * 2,
      step = Math.cos((phase - 0.3) * Math.PI * 4);
    return {
      hip: [0, -25.4 - 0.9 * step],
      lean: 0.1 + 0.015 * step,
      near: walkFoot(loop(phase, 1), stride),
      far: walkFoot(loop(phase + 0.5, 1), stride),
      gun: [8 + 0.8 * Math.cos(beat - 0.5), -11.4 + 0.6 * step, 0.3 + 0.045 * Math.cos(beat - 0.9)],
      twist: 1.3 * Math.cos(beat),
      head: [1, 0.3 * step, 0],
      sag: 0.8 * Math.sin((phase - 0.05) * Math.PI * 4),
    };
  }
  const AIM = { ...STAND, hip: [-1, -26], lean: 0.07, gun: [10.4, -18.4, -0.02], head: [2.4, 0.8, 0] },
    THROW = { ...STAND, hip: [0, -26], near: [-10, -4, 0], far: [10, -4, 0], lean: -0.06, gun: [6, -8, 0.9] };
  // Runs or walks, holds still from a to b, then goes on.
  const stopping = (a, b, duration, again = 1.05) => course((t) => 1 - smooth(a, a + 0.8, t) + again * smooth(b, b + 0.9, t) + 1e-4, duration);
  const during = ([a, b], t, soft = 0.3) => smooth(a, a + soft, t) * (1 - smooth(b - soft, b, t));
  const jolt = (t, at) => (t < at ? 0 : Math.min(1, (t - at) * 45) * Math.exp(-(t - at) * 9));
  const volley = (at, rounds, beat) => Array.from({ length: rounds }, (_, i) => at + i * beat);

  // A squad: every member has a plan, a stance for the stop and shots to fire. The rest is the same for all.
  function squad({ id, name, duration, members, talk, cues, walk = false, pace, ...more }) {
    const state = (m, t, env) => {
      const at = m.run(t, m.from, env.w + m.to),
        // On a very wide screen even the careful ones have to run.
        slow = walk && env.w < 780,
        stride = slow ? m.man.stride : 76,
        phase = loop(at.x / stride + m.man.start, 1),
        effort = clamp(at.speed / (slow ? 46 : 100), 0, slow ? 1 : 1.15);
      let pose = blend(slow ? walking(phase, stride) : running(phase, stride, effort), READY, 1 - smooth(0.12, 0.55, effort));
      const held = m.stance ? during(m.hold, t, 0.7) : 0;
      if (held) pose = blend(pose, m.stance, held);
      // Nobody stands like a statue: breathing, and a barrel that searches the horizon.
      const still = 1 - smooth(0.1, 0.5, effort),
        breath = Math.sin(t * 2.2 + m.from);
      pose = { ...pose, head: [pose.head[0], pose.head[1] + 0.5 * still * breath, 0], gun: [pose.gun[0], pose.gun[1] + 0.4 * still * breath, pose.gun[2] + still * (m.search ?? 0) * Math.sin(t * 1.15 + m.from)] };
      const turned = m.turn && t > m.turn[0] && t < m.turn[1];
      // Turning around: a short dip in the knees hides the switch.
      if (m.turn) {
        const dip = Math.max(...m.turn.map((s) => Math.max(0, 1 - Math.abs(t - s) / 0.16)));
        pose = { ...pose, hip: [pose.hip[0], pose.hip[1] + 2.4 * dip] };
      }
      const recoil = Math.max(0, ...(m.shots ?? []).map((s) => jolt(t, s))) * (m.kick ?? 1);
      return { ...at, stride, pose, phase, side: turned ? -1 : 1, recoil, y: env.ground + m.depth };
    };
    const seen = (s, env) => s.x > -70 && s.x < env.w + 70;
    // A point given from the feet of a man, in the scene.
    const place = (s, [u, v]) => [Math.round(s.x) + s.side * u, s.y + v];
    const muzzle = (m, s) => {
      const lean = s.pose.lean - 0.09 * s.recoil,
        c = Math.cos(lean),
        d = Math.sin(lean),
        a = s.pose.gun[2] - 0.13 * s.recoil,
        [gx, gy] = [s.pose.hip[0] + (s.pose.gun[0] - 4.2 * s.recoil) * c - s.pose.gun[1] * d, s.pose.hip[1] + (s.pose.gun[0] - 4.2 * s.recoil) * d + s.pose.gun[1] * c],
        [u, v] = m.man.gun.muzzle;
      const [x, y] = place(s, [gx + u * Math.cos(a) - v * Math.sin(a), gy + u * Math.sin(a) + v * Math.cos(a)]);
      return { x, y, angle: s.side > 0 ? a : Math.PI - a };
    };
    const face = (m, s, u, v) => {
      const [hx, hy] = headOf(m.man, s.pose);
      return place(s, [hx + u, hy + v]);
    };
    function dust(ctx, m, s) {
      if (s.speed < 20) return;
      const count = (s.x / s.stride + m.man.start) * 2,
        strong = clamp(s.speed / 110, 0.35, 1);
      ctx.save();
      for (let k = Math.floor(count); k > count - 3; k--) {
        const age = ((count - k) * s.stride) / 2 / s.speed;
        if (age > 0.6) continue;
        const x = (k / 2 - m.man.start) * s.stride + s.stride * 0.17;
        for (let j = 0; j < 4; j++) {
          ctx.globalAlpha = 0.42 * strong * (1 - age / 0.6);
          ctx.fillStyle = j % 2 ? "#c9a08c" : "#8a6c6c";
          blob(ctx, x - 4 + j * 3 - 12 * age * hash(k, j, 2), s.y - 1 - 15 * strong * age * hash(k, j, 1), 0.8 + 4 * strong * age * (0.6 + hash(k, j, 3)));
        }
      }
      ctx.restore();
    }
    function smoke(ctx, m, t, env) {
      for (const [n, at] of (m.shots ?? []).entries()) {
        const age = t - at;
        if (age < 0.03 || age > 1.2 || (m.shots.length > 4 && n % 3)) continue;
        const from = muzzle(m, state(m, at, env)),
          big = m.flame ?? 1;
        ctx.save();
        for (let k = 0; k < 8; k++) {
          const f = age / (0.65 + 0.55 * hash(k, n, 8));
          if (f >= 1) continue;
          ctx.globalAlpha = 0.46 * (1 - f) ** 1.2;
          ctx.fillStyle = k % 3 ? "#e9d3c4" : "#b9a6ab";
          const push = 1 - Math.exp(-age * 7);
          blob(ctx, from.x + (4 + push * k * 3.2 * big) * Math.cos(from.angle), from.y - age * 9 + (hash(k, n, 9) - 0.5) * 9 * push, (1 + 3.2 * f) * big);
        }
        ctx.restore();
      }
    }
    function brass(ctx, m, t, env) {
      for (const [n, at] of (m.shots ?? []).entries()) {
        const age = t - at - (m.eject ?? 0.02);
        if (age < 0 || age > 0.65) continue;
        const s = state(m, at, env),
          x = s.x + s.side * (6 - (26 + 20 * hash(n, 1, 4)) * age),
          y = s.y + s.pose.hip[1] + s.pose.gun[1] - (44 + 20 * hash(n, 2, 4)) * age + 190 * age * age;
        if (y > s.y) continue;
        const flat = Math.floor(age * 22 + n) % 2;
        ctx.fillStyle = m.shell ?? (flat ? "#ffd98a" : "#b87a35");
        ctx.fillRect(Math.round(x), Math.round(y), flat ? 2 : 1, flat ? 1 : 2);
      }
    }
    const flashOf = (t, env) => {
      for (const m of members)
        for (const at of m.shots ?? []) {
          const age = t - at;
          if (age < 0 || age > 0.06) continue;
          return { ...muzzle(m, state(m, t, env)), power: 1 - age / 0.09, wide: m.flame ?? 1, radius: 70 + 80 * (m.flame ?? 1) };
        }
      return null;
    };
    const lead = members[members.length - 1];
    const tools = { state, place, face, muzzle, seen, members };
    return {
      id, name, duration, talk, cues,
      pose(t, env) {
        const list = members.map((m) => state(m, t, env));
        return { x: list.reduce((sum, s) => sum + s.x, 0) / list.length, y: env.ground, speed: state(lead, t, env).speed };
      },
      feet: (t, env) =>
        members.map((m) => {
          const s = state(m, t, env);
          return { x: s.x, beat: (s.x / s.stride + m.man.start) * 2, vol: (walk ? 0.17 : 0.23) * (m.heavy ?? 1) };
        }),
      draw(ctx, t, env) {
        for (const m of members) {
          const s = state(m, t, env);
          if (seen(s, env)) {
            dust(ctx, m, s);
            ctx.save();
            ctx.translate(Math.round(s.x), Math.round(s.y));
            ctx.scale(s.side, 1);
            person(ctx, m.man, s.pose, t, { speed: s.speed, high: Math.max(0, -s.pose.hip[1] - 26), recoil: s.recoil, ...m.act?.(t, ctx) });
            ctx.restore();
          }
          smoke(ctx, m, t, env);
          brass(ctx, m, t, env);
        }
        more.props?.(ctx, t, env, tools);
        ctx.globalAlpha = 1;
      },
      glow(ctx, t, env) {
        const shot = flashOf(t, env);
        if (shot)
          for (const [color, r] of [["#ff7a32", 1], ["#ffc266", 0.66], ["#fff6d2", 0.36]]) {
            ctx.fillStyle = color;
            for (let k = 0; k < 24 * r * shot.wide; k++) {
              const span = 4.6 * r * shot.wide * shot.power * Math.sin(Math.PI * (k / (24 * r * shot.wide)) ** 0.6);
              ctx.fillRect(Math.round(shot.x + k * Math.cos(shot.angle)), Math.round(shot.y + k * Math.sin(shot.angle) - span), 1, Math.max(1, Math.round(span * 2)));
            }
          }
        more.shine?.(ctx, t, env, tools);
        ctx.globalAlpha = 1;
      },
      flash: flashOf,
      lights: (t, env) => more.lamps?.(t, env, tools) ?? [],
      events: more.events && ((env) => more.events(env, tools)),
      men: members.map((m) => m.man.name),
      // One of them on the spot, for a close look.
      close(ctx, t, n, still = false) {
        const m = members[n],
          { man } = m,
          speed = walk ? 60 : 118;
        const phase = loop((t * speed) / man.stride + man.start, 1);
        return person(ctx, man, still ? (m.stance ?? READY) : walk ? walking(phase, man.stride) : running(phase, man.stride), t, { speed: still ? 0 : speed });
      },
    };
  }

  // ---- Marines: secure the road, throw a grenade, move on ----
  const HECU = 12.5,
    BURSTS = [[4.7, 4], [5.45, 3], [7.05, 5]],
    MP5 = 1 / 12.5,
    TOSS = 5.35,
    FUSE = 1.75,
    REAR = 5.9;
  const tossed = (env, tools) => {
    const m = tools.members.find((one) => one.id === "sergeant"),
      s = tools.state(m, TOSS, env);
    return { from: [s.x + 12, s.y - 58], to: [env.w * 0.87, env.ground - 3] };
  };
  // One long throw, then two short hops.
  function grenadeAt(age, { from, to }) {
    const [fly, hop, roll] = [0.95, 0.36, 0.2];
    const near = to[0] - 46;
    if (age < fly) {
      const f = age / fly;
      return [mix(from[0], near, f), mix(from[1], to[1], f) - 4 * 62 * f * (1 - f)];
    }
    if (age < fly + hop) {
      const f = (age - fly) / hop;
      return [mix(near, near + 32, f), to[1] - 4 * 13 * f * (1 - f)];
    }
    const f = clamp((age - fly - hop) / roll, 0, 1);
    return [near + 32 + 14 * (1 - (1 - f) ** 2), to[1] - 4 * 3 * f * (1 - f)];
  }
  const hecu = squad({
    id: "hecu", name: "HECU", duration: HECU,
    talk: [{ at: 0.9, who: "hecu" }, { at: 4.1, who: "hecu", topic: "granat" }, { at: 7.6, who: "hecu" }],
    cues: [
      ...BURSTS.map(([at, n]) => ({ at, name: "smg", vol: 0.35, rate: 0.94, cut: 8000, span: n * MP5 })),
      { at: REAR, name: "shotgun", vol: 0.4, rate: 1, cut: 9000 },
      { at: REAR + 0.42, name: "pump", vol: 0.3, rate: 1, cut: 9000 },
      // Only heard with the user's own recordings; the built-in set has no bounce.
      { at: TOSS + 0.95, name: "bounce", vol: 0.3 },
    ],
    members: [
      {
        id: "shotgun", from: -222, to: 74, depth: -3, run: stopping(3.2, 8.05, HECU), hold: [3.9, 7.9], stance: AIM, turn: [4.4, 7.8], shots: [REAR], kick: 1.25, flame: 1.15, eject: 0.45, shell: "#c8453c",
        act: (t) => ({ bolt: smooth(REAR + 0.32, REAR + 0.46, t) * (1 - smooth(REAR + 0.62, REAR + 0.8, t)) }),
        man: marine({ name: "HECU ze strzelbą", start: 0.05, face: HEADS.balaclava, gun: weapons.shotgun, seed: 101 }),
      },
      {
        id: "sergeant", from: -158, to: 138, depth: 1, run: stopping(3.3, 7.9, HECU), hold: [4.1, 7.6], stance: THROW,
        act(t, ctx) {
          const wind = smooth(4.5, 5.1, t) * (1 - smooth(TOSS - 0.06, TOSS + 0.02, t)),
            loose = smooth(TOSS - 0.1, TOSS + 0.04, t) * (1 - smooth(TOSS + 0.3, TOSS + 0.75, t)),
            f = Math.max(wind, loose);
          if (f <= 0) return {};
          // The arm goes back over the shoulder and whips forward.
          return { reach: { f, arm: t < TOSS - 0.05 ? [-13, -13] : [mix(4, 18, loose), mix(-19, 2, smooth(TOSS, TOSS + 0.25, t))], item: t < TOSS - 0.02 && t > 4.4 ? (x, y) => pineapple(ctx, x, y - 3) : null } };
        },
        man: marine({ name: "Sierżant z cygarem", start: 0.7, face: HEADS.flattop, gun: weapons.mp5, skin: DARK_SKIN, seed: 111, wear: cigar }),
      },
      {
        id: "leader", from: -94, to: 202, depth: -1, run: stopping(3.4, 7.75, HECU), hold: [3.8, 7.6], stance: READY, search: 0.05,
        act: (t) => {
          const call = during([4, 6], t);
          if (call > 0) return { reach: { f: call, face: [9, 5 + 0.4 * Math.sin(t * 9)] } };
          return { signal: during([6.6, 7.9], t) };
        },
        man: marine({ name: "Dowódca w berecie", start: 0.42, face: HEADS.beret, gun: weapons.mp5, seed: 121, antenna: [-9, -16, 27] }),
      },
      {
        id: "point", from: -30, to: 266, depth: 2, run: stopping(3.5, 7.5, HECU), hold: [3.6, 7.75], stance: KNEEL, search: 0.02, shots: BURSTS.flatMap(([at, n]) => volley(at, n, MP5)), kick: 0.36, flame: 0.6,
        man: marine({ name: "HECU w masce gazowej", start: 0.2, face: HEADS.mask, gun: weapons.mp5, seed: 131 }),
      },
    ],
    events: (env, tools) => [{ ...point(tossed(env, tools).to), at: TOSS + FUSE, size: 15 }],
    props(ctx, t, env, tools) {
      const age = t - TOSS;
      if (age >= 0 && age < FUSE) {
        const way = tossed(env, tools);
        for (let k = 5; k > 0; k--) {
          if (age - k * 0.02 < 0 || age > 0.95) continue;
          const [x, y] = grenadeAt(age - k * 0.02, way);
          ctx.globalAlpha = 0.3 * (1 - k / 6);
          ctx.fillStyle = "#f3d9cd";
          ctx.fillRect(Math.round(x), Math.round(y), 2, 1);
        }
        ctx.globalAlpha = 1;
        pineapple(ctx, ...grenadeAt(age, way));
      }
      // Smoke of the cigar.
      const m = tools.members[1];
      trail(ctx, t, {
        life: 1.3, every: 0.09, alpha: 0.34, size: [0.5, 2.4], tones: ["#fff0da", "#e2cabf", "#b9a3a8"], rise: 12, spread: 4, seed: 12,
        at: (born) => {
          const [x, y] = tools.face(m, tools.state(m, born, env), 12, -5);
          return { x, y };
        },
      });
    },
    // After dark the lenses of the gas mask glow, and so does the cigar.
    shine(ctx, t, env, tools) {
      const cigarMan = tools.members[1],
        [cx, cy] = tools.face(cigarMan, tools.state(cigarMan, t, env), 11, -4);
      ctx.fillStyle = Math.sin(t * 6) > -0.4 ? "#ff9a4a" : "#c8553a";
      ctx.fillRect(cx, cy, 1, 2);
      if (!(env.night > 0.05)) return;
      const m = tools.members[3],
        s = tools.state(m, t, env);
      ctx.globalAlpha = env.night;
      for (const [u, wide] of [[-4, 4], [2, 3]]) {
        const [x, y] = tools.face(m, s, u, -8);
        ctx.fillStyle = "#39d98a";
        ctx.fillRect(x, y, wide, 2);
        ctx.fillStyle = "#c8ffe0";
        ctx.fillRect(x + wide - 2, y, 1, 1);
      }
    },
    lamps(t, env, tools) {
      if (!(env.night > 0.05)) return [];
      const m = tools.members[3],
        [x, y] = tools.face(m, tools.state(m, t, env), 3, -7);
      return [{ x, y, radius: 20, power: 0.4 * env.night, tint: [0.3, 1, 0.55] }];
    },
  });
  function point([x, y]) {
    return { x, y };
  }
  function pineapple(ctx, x, y) {
    const [X, Y] = [Math.round(x), Math.round(y)];
    ctx.fillStyle = INK;
    ctx.fillRect(X - 2, Y - 3, 5, 6);
    ctx.fillStyle = "#5b6348";
    ctx.fillRect(X - 1, Y - 1, 3, 3);
    ctx.fillStyle = "#a8a46b";
    ctx.fillRect(X, Y - 2, 1, 2);
  }

  // ---- The boss walks the forest road. Nobody gets close ----
  const BOSS = 18,
    SHOTS = [7.5, 9],
    LAMP_OFF = 5.5,
    LAMP_ON = 10.9;
  const torch = (t, env) => (env.night ?? 0) * (1 - smooth(LAMP_OFF, LAMP_OFF + 0.05, t) + smooth(LAMP_ON, LAMP_ON + 0.05, t));
  const szturman = squad({
    id: "szturman", name: "Szturman", duration: BOSS, walk: true,
    // He asks, a guard reports; two shots, a remark, and somebody from the back has to add something.
    talk: [
      { at: 1.2, who: "szturman", topic: "pytanie" },
      { at: 4.6, who: "swita", topic: "odpowiedz" },
      { at: 9.7, who: "szturman" },
      { at: 13.6, who: "swita" },
    ],
    cues: [
      ...SHOTS.map((at) => ({ at, name: "sniper", vol: 0.5, rate: 0.95, cut: 9000 })),
      { at: LAMP_OFF, name: "torch", vol: 0.3, rate: 1, cut: 9000 },
      { at: LAMP_ON, name: "torch", vol: 0.3, rate: 1.06, cut: 9000 },
    ],
    members: [
      { id: "third", man: guards.third, from: -262, to: 40, depth: -1, run: stopping(5.5, 10.9, BOSS), hold: [6, 11], stance: KNEEL, turn: [5.9, 10.8], search: 0.1 },
      { id: "second", man: guards.second, from: -194, to: 108, depth: -4, run: stopping(5.45, 10.7, BOSS), hold: [6, 10.7], stance: { ...AIM, gun: [9.6, -16, -0.3] }, search: 0.16, heavy: 1.2 },
      {
        id: "boss", man: boss, from: -106, to: 196, depth: 0, run: stopping(5.4, 10.5, BOSS), hold: [6, 10], stance: AIM, shots: SHOTS, kick: 1.1, flame: 1.1,
        act: (t) => ({ signal: during([9.7, 10.8], t) }),
      },
      { id: "first", man: guards.first, from: -20, to: 282, depth: 2, run: stopping(5.3, 10.2, BOSS), hold: [5.8, 10.5], stance: KNEEL, search: 0.07 },
    ],
    // The one in front lights the way, but never while the boss is shooting.
    shine(ctx, t, env, tools) {
      const beam = torch(t, env);
      if (beam < 0.02) return;
      const m = tools.members[3],
        lamp = tools.muzzle(m, tools.state(m, t, env)),
        aim = lamp.angle * 0.45,
        x = lamp.x - 12 * Math.cos(lamp.angle),
        y = lamp.y - 12 * Math.sin(lamp.angle) + 3;
      const shade = ctx.createRadialGradient(x, y, 1, x, y, 125);
      shade.addColorStop(0, "#fff0c890");
      shade.addColorStop(1, "#ffdf9c00");
      ctx.globalAlpha = beam;
      ctx.fillStyle = shade;
      ctx.beginPath();
      ctx.moveTo(x, y);
      for (const side of [-0.13, 0.13]) ctx.lineTo(x + 130 * Math.cos(aim + side), y + 130 * Math.sin(aim + side));
      ctx.fill();
      ctx.fillStyle = "#fff6d2";
      ctx.fillRect(Math.round(x) - 1, Math.round(y) - 1, 2, 2);
    },
    lamps(t, env, tools) {
      const beam = torch(t, env);
      if (beam < 0.02) return [];
      const m = tools.members[3],
        { x, y, angle } = tools.muzzle(m, tools.state(m, t, env));
      return [{ x: x - 14, y: y + 2, angle: angle * 0.45, radius: 165, power: 1.5 * beam }, { x: x - 12, y: y + 2, radius: 26, power: 0.7 * beam }];
    },
  });
  return { hecu, szturman };
}
