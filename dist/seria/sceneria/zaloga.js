"use strict";
// The crew of the bunker: a radio operator, a wounded soldier and Mechanic, known from Tarkov.
function createSquad(rig) {
  const { person, head, leg, torso, bone, glove, pouch, crease, CHAR, LEATHER, SKIN, SLATE, OD, KHAKI, weapons } = rig;
  const BEANIE = [
    ".......kkkkkkk......",
    ".....kkccccbcckk....",
    "....kcbccccccdbck...",
    "...kbcbcccccccdbck..",
    "...kbbcbcbcbcbcbck..",
    "...kbabababababcbk..",
    "...kabababababacbk..",
    "...kkkkkkkkkkkkkk...",
    "..kjjkqrsssttttsk...",
    ".kjgjjkrsttttttttk..",
    ".kjggjkrskkktskktk..",
    ".kjgjjkrsszktszkttk.",
    ".kjjjjkrssttttsrttk.",
    "..kjjkqrsstttttsrk..",
    "...kjkqqrrssssstk...",
    "...kqjjjjjkrrrrk....",
    "....kqqrsskkttkk....",
    ".....kkqrssssk......",
    ".......kkkkkk.......",
  ];
  const SPECS = [
    "......kkkkkkk.......",
    "....kkqlqlqqlkk.....",
    "...kqlqqlqlqqsttk...",
    "..kqqlqqlqqqsstttk..",
    "..kqlqqlqqqrsttttk..",
    ".kqqqlqqqnrssttttk..",
    ".kqqqqqqnrrssttttk..",
    ".kqqqnrkkkkkkkkkkk..",
    ".kqnsskkszktktzktk..",
    "..krssrktsstktsttk..",
    "..kkrsrrkkkkstkkkk..",
    "...krrrsssstttttsk..",
    "...kqrrsssssrttrk...",
    "....kqrrssssttttk...",
    "....kqrrrsrkkkkk....",
    "....kqqrrrsssttk....",
    ".....kqqrrrrssk.....",
    "......kkqqrrkk......",
    "........kkkkk.......",
  ];
  const BANDAGE = [
    "......kkkkkkkk......",
    "....kkhfhhhhffkk....",
    "...kfhffhhhhhhhfk...",
    "...kffhfhhfhhhhhk...",
    "..kyyzzzzzzzzzzyk...",
    "..kxyyzzzzzzzzzzk...",
    "..kwxyyzzyyzzzzyk...",
    "..kkwxxyyxxyyyykk...",
    "..kflqrsssstttttk...",
    ".kqrrkrstttttttttk..",
    ".krssrrskkttkkttk...",
    ".kqrsrrszkttzkttsk..",
    "..kkrrrsstttttsrttk.",
    "...kqrrrssttttsrrk..",
    "...kqrrrrssssssstk..",
    "....kqrrrrkkkkkk....",
    "....kqqrrrsssttk....",
    ".....kqqrrrrssk.....",
    "......kkqqrrkk......",
    "........kkkkk.......",
  ];
  const none = () => {};
  const arms = (ramp, hand, seed, paint) => ({
    upper: bone(10.6, 4.3, 3.6, { paint: paint ?? ((u, v) => [ramp, crease(u, v, seed)]) }),
    fore: bone(10.2, 3.5, 2.8, { paint: paint ?? ((u, v) => [ramp, u > 8.4 ? 1.4 : crease(u, v, seed + 1)]) }),
    upperFar: bone(10.6, 4, 3.4, { dark: 1.4, paint: paint ?? ((u, v) => [ramp, crease(u, v, seed + 2)]) }),
    foreFar: bone(10.2, 3.4, 2.7, { dark: 1.2, paint: paint ?? ((u, v) => [ramp, crease(u, v, seed + 3)]) }),
    hand: glove(hand, 1.4),
  });
  const base = { neck: [2.4, -21.5], pack: none, hair: [], fringe: [], gun: weapons.carbine };
  const WOOL = ["#c9b9a4", "#93806f", "#6f5e58", "#54464a", "#3e343d", "#2a2430"];
  const radio = {
    ...base,
    face: head(BEANIE, { lift: 3 }),
    near: leg([OD, KHAKI, OD], 51, false, CHAR),
    far: leg([OD, KHAKI, OD], 55, true, CHAR),
    torso: torso({ shirt: [WOOL, WOOL, WOOL], vest: LEATHER, belt: CHAR, extra: [pouch(-6, -9, 4.6, 6.4, KHAKI)] }),
    ...arms(WOOL, SKIN, 61),
  };
  // Mechanic: receding hair, glasses with a loupe, a checked shirt and an apron.
  const FLANNEL = ["#d8c19c", "#a48667", "#7d614e", "#5e4840", "#443438", "#2e252e"],
    FLANNEL_LINE = ["#f0dcb8", "#c9ad88", "#a58a6c", "#826a58", "#5c4a48", "#3b2f36"],
    FLANNEL_DARK = ["#8f745c", "#6b5346", "#523f3b", "#3f3033", "#30262d", "#231c26"];
  const plaid = (seed) => (u, v) => [
    Math.round(u + seed) % 5 === 0 ? FLANNEL_LINE : Math.round(v + seed + 9) % 4 === 0 ? FLANNEL_DARK : FLANNEL,
    crease(u, v, seed) * 0.6,
  ];
  const mechanic = {
    ...base,
    face: head(SPECS, { lift: 3 }),
    loupe: 0,
    near: leg([SLATE, SLATE, CHAR], 131, false, LEATHER),
    far: leg([SLATE, SLATE, CHAR], 135, true, LEATHER),
    torso: torso({
      shirt: [FLANNEL, FLANNEL, FLANNEL_DARK],
      vest: CHAR,
      belt: LEATHER,
      extra: [pouch(1.4, -9.6, 4.8, 7, LEATHER, 1.2), pouch(-6.2, -9, 4.4, 6, LEATHER)],
    }),
    ...arms(FLANNEL, SKIN, 141, plaid(3)),
    // The loupe is hinged: lowered onto the lens for work, raised for a break.
    wear(ctx, x, y) {
      const put = (dx, dy, wide, tall, tone) => ((ctx.fillStyle = tone), ctx.fillRect(x + dx, y + dy, wide, tall));
      if (mechanic.loupe > 0.5)
        (put(4, -9, 6, 5, "#17151f"),
          put(5, -8, 4, 3, "#a9d8de"),
          put(6, -8, 2, 1, "#ffffff"),
          put(5, -6, 4, 1, "#6d98a4"));
      else (put(7, -10, 6, 3, "#17151f"), put(8, -10, 4, 1, "#8fb2ba"), put(9, -10, 1, 1, "#ffffff"));
    },
  };
  // The wounded one, with a bandaged head.
  const GREY = ["#d5cdbf", "#a39c93", "#7f7a78", "#605c62", "#47444f", "#312e3b"];
  const wounded = {
    ...base,
    face: head(BANDAGE, { lift: 4 }),
    near: leg([OD, KHAKI, OD], 151, false, CHAR),
    far: leg([OD, KHAKI, OD], 155, true, CHAR),
    torso: torso({ shirt: [GREY, GREY, GREY], vest: OD, belt: LEATHER, extra: [pouch(-6.4, -9, 4.8, 6.4, KHAKI)] }),
    ...arms(GREY, SKIN, 161),
    wear(ctx, x, y) {
      ctx.fillStyle = "#b5483c";
      ctx.fillRect(x + 1, y - 13, 3, 2);
      ctx.fillStyle = "#d9826a";
      ctx.fillRect(x, y - 12, 1, 1);
      ctx.fillRect(x + 4, y - 13, 1, 1);
    },
  };
  const soft = (t, k = 0) => 0.6 * Math.sin(t * 1.9 + k);
  // Sitting on a crate `seat` pixels high.
  const sit = (t, { seat = 15, lean = 0.12, reach = 14, k = 0, nod = 0 } = {}) => ({
    hip: [-4, -seat - 1],
    lean: lean + 0.015 * Math.sin(t * 1.9 + k),
    near: [reach, -4, 0],
    far: [reach + 5, -4, 0],
    gun: [8, -10, 0.5],
    twist: 0,
    head: [1, soft(t, k) * 0.5 + nod, 0],
    sag: 0,
  });
  return { mechanic, wounded, radio, sit, person };
}
