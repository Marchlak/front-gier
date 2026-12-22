"use strict";
// Everything that flies: bodies as solid models, flight as real manoeuvres.
function createAircraft() {
  const { RAMPS, clamp, mix, hash, blotch } = pixelArt;
  const { model, render, locate, disc, stencil } = solidArt;
  const { smooth, course, blob, trail } = motionArt;
  const GLASS = ["#f4f0d2", "#a9ccc6", "#6f9ca8", "#4b7088", "#35506a", "#25384f"],
    AIR = ["#f3e6cd", "#c3c3c2", "#98a0ab", "#717c91", "#525d76", "#39425a"],
    SEA = ["#dcd3bd", "#a3abb0", "#7a8797", "#5b687e", "#434e66", "#2f374d"],
    WHITE = ["#fff6df", "#e6dfcf", "#c6c3bf", "#9b9ba4", "#73768a", "#51546b"],
    RED = ["#ff9a72", "#d9553f", "#b03c38", "#852f38", "#602a37", "#452436"],
    DRAB = ["#c9c08a", "#8f9166", "#6b7352", "#4f5a47", "#3b463f", "#2a3237"];
  const near = (v, at, wide = 0.5) => Math.abs(v - at) < wide;
  const between = (v, a, b) => v > a && v < b;
  const plain = (ramp, add = 0) => (x, y, z, mark) => ((mark.add = add), ramp);
  const flat = (color) => () => color;
  const checker = (x, y, x0, y0, cell) => {
    const i = Math.floor((x - x0) / cell),
      j = Math.floor((y0 - y) / cell);
    return i < 0 || j < 0 || i > 1 || j > 1 ? null : (i + j) % 2 ? "#c8453c" : "#f4e8d2";
  };

  // ---- Transport helicopter ----
  function helicopterModel() {
    const m = model();
    const hull = (x, y, z, mark) => {
      const side = Math.abs(z);
      if (between(x, 27, 54) && y > -1.5 + Math.max(0, x - 44) * 0.2) {
        // Windscreen with a centre post, then the two crew doors.
        if (side < 0.8 && x > 34) return "#1a1b27";
        const top = 9.6 - Math.max(0, x - 31) * 0.62;
        if (y < top && x > 41.5 && x < 50) return GLASS;
        if (y < top && y > 0 && between(x, 30, 40)) return near(x, 34.6, 0.6) && y > 6 ? "#1a1b27" : GLASS;
        if (near(x, 41, 0.9) && y < top) return "#1a1b27";
      }
      if (between(x, 46, 52.5) && between(y, -9, -5) && side > 2.5) return GLASS;
      // Gunner's window stays open, the cabin door behind it has two panes.
      if (between(x, 14, 24) && between(y, 0, 7.5)) return between(x, 16.5, 21) && y < 5.8 ? (y > 2.6 ? "#7e8156" : y > 0.8 && x > 18 ? "#f0a873" : "#33353f") : "#12131f";
      if (y > 0 && y < 7.5 && (between(x, -15, -5) || between(x, -2, 8))) {
        mark.add = -0.2;
        return GLASS;
      }
      if (side > 6 && (near(x, 11.5) || near(x, -18.5) || near(x, 27.5) || (near(y, 9) && between(x, -18, 11)) || (near(x, 3) && y < 9))) mark.add = 1.5;
      if (side > 6 && between(x, -14, -10) && near(y, -3)) mark.add = -1.4;
      if (between(x, -66, -60) && side > 2) return "#c9803f";
      if (x < -28 && stencil("724", -56, 6.4, 1, x, y) && side > 2) return "#efe3c4";
      if (x > -30 && y < -7.5) mark.add += 0.6;
      if (hash(Math.round(x), Math.round(y), 9) > 0.94) mark.add += 0.5;
      return DRAB;
    };
    m.body(
      [
        [57, -4, 1.5, 2, 3, 2.2], [55, -4, 4, 4, 6.5, 2.4], [51, -4, 6.4, 6, 9, 2.6], [46, -4, 8, 7, 10.5, 2.8], [40, -3, 10.4, 8, 11.4, 3],
        [34, -2, 12.4, 9, 12, 3.2], [28, 0, 12, 11, 12.4, 3.4], [10, 0, 12, 11, 12.6, 3.8], [-18, 0, 12, 11, 12.2, 3.6], [-28, 1, 10.5, 9.5, 10, 3],
        [-40, 2, 7.6, 7.2, 7, 2.6], [-60, 3, 5.4, 5.4, 5, 2.4], [-84, 4, 4.2, 4, 3.4, 2.2], [-94, 5, 3.2, 3, 2.4, 2],
      ],
      hull,
      { segs: 24 },
    );
    m.body([[16, 13, 1, 2, 4], [11, 13, 5, 3, 6], [2, 14, 6.4, 4, 6.4], [-14, 14, 5.6, 4, 6], [-34, 10, 2, 3, 3.4]], (x, y, z, mark) => {
      if (near(x, 4) || near(x, -10)) mark.add = 1.3;
      return DRAB;
    });
    m.pair((side) => {
      m.body([[12, 14, 3.4, 3.4, 3.4], [8, 14, 4.8, 4.8, 4.8], [-16, 14, 4.6, 4.6, 4.6], [-25, 14.5, 3.6, 3.6, 3.6]], (x, y, z, mark) => {
        if (x > 11.5) return "#12131f";
        if (x < -20) return RAMPS.rust;
        if (near(x, 0) || near(x, -12)) mark.add = 1.4;
        if (between(x, -9, -3) && between(y, 13, 16)) return Math.floor(x) % 2 ? "#1a1b27" : "#6d6b78";
        return DRAB;
      }, { z: side * 9.5, segs: 12, cap: flat("#12131f") });
      // Landing gear.
      m.bar([25, -6, side * 10], [27, -16, side * 14], 1.5, plain(RAMPS.steel));
      m.bar([14, -8, side * 11], [27, -16, side * 14], 1.1, plain(RAMPS.steel));
      m.bar([27, -18, side * 13], [27, -18, side * 17], 4.6, (x, y) => (Math.hypot(x - 27, y + 18) < 1.9 ? "#99949a" : RAMPS.rubber), 4.6, 14);
      m.wing([-85, 4, side * 2, 13, 1.8], [-88, 4, side * 22, 9, 1.2], plain(DRAB));
      m.bar([19, -1, side * 12], [21, -2, side * 21], 1, flat("#1d1e2a"));
      m.block(16, -3, side > 0 ? 12 : -16, 5, 4, 4, plain(RAMPS.black));
    });
    m.bar([-76, 2, 0], [-78, -7, 0], 1.2, plain(RAMPS.steel));
    m.bar([-78, -9, -1.5], [-78, -9, 1.5], 3.2, (x, y) => (Math.hypot(x + 78, y + 9) < 1.2 ? "#99949a" : RAMPS.rubber), 3.2, 12);
    m.wing([-74, 5, 0, 22, 4], [-91, 28, 0, 11, 2.6], (x, y, z, mark) => {
      if (between(y, 23, 26)) return "#c9803f";
      if (near(y, 14)) mark.add = 1.4;
      return DRAB;
    }, true);
    m.bar([-97, 23, 0], [-97, 23, 4.5], 1.7, plain(RAMPS.steel));
    m.bar([0, 18, 0], [0, 26, 0], 2, plain(RAMPS.steel));
    m.block(-5, 23.5, -5, 10, 3, 10, plain(RAMPS.steel, 0.4));
    return m;
  }
  function helicopterRotors(ctx, view, t, lean = 0) {
    disc(ctx, view, [0, 27, 0], 82, [0.05 + lean, 1, 0], t * 27.3, { blades: 4, tip: "#e6a04f", haze: 0.1, strong: 0.7, trail: 0.55 });
    disc(ctx, view, [-97, 23, 5], 16.5, [0.05, 0.32, 1], -t * 61, { blades: 4, haze: 0.14, strong: 0.6, tip: "#e6a04f", trail: 0.7 });
  }

  // ---- Fighter ----
  function fighterModel() {
    const m = model();
    const skin = (x, y, z, mark) => {
      const side = Math.abs(z);
      if (x > 62) return RAMPS.dark;
      const camo = blotch(x / 26 + 5, z / 17 + 3, 12) > 0.52 && y > -2.5;
      if (near(x, 44) || near(x, 4) || near(x, -24) || near(x, -46) || (near(y, 1.2) && between(x, -44, 0))) mark.add = 1.1;
      if (side > 4 && between(x, 50, 53) && between(y, 1, 3)) return "#c8453c";
      if (side > 4 && between(x, -14, -6) && between(y, 3, 5)) mark.add = 1.5;
      if (between(x, 55, 57) && side > 1) mark.add = -1;
      if (hash(Math.round(x), Math.round(y), 5) > 0.95) mark.add += 0.5;
      return camo ? SEA : AIR;
    };
    m.body([[80, 0, 0.5, 0.5, 0.5], [71, 0, 0.9, 0.9, 0.9], [62, 0, 3, 3, 3.4], [50, 0.5, 5.6, 5, 6], [40, 1, 6.4, 6, 7], [28, 1, 6.8, 6.8, 8.5, 2.4], [8, 0, 7.4, 8, 10, 2.8], [-20, 0, 7.4, 8, 10.4, 2.8], [-45, 0, 6.8, 7, 8.6, 2.4], [-62, 0, 5.8, 6, 6.4]], skin, { segs: 22 });
    // Nozzle with petals and the hollow behind it.
    m.body([[-61, 0, 5.8, 5.8, 5.8], [-68, 0, 5.4, 5.4, 5.4], [-75, 0, 4.2, 4.2, 4.2]], (x, y, z, mark) => ((mark.add = Math.floor(Math.atan2(y, z) * 3) % 2 ? 0.8 : 0), RAMPS.steel), { cap: flat("#12131f") });
    m.body([[29, -8.5, 4.4, 4.8, 6.2, 2.8], [22, -9, 4.6, 5.2, 6.6, 2.8], [4, -7, 4, 5.4, 7, 2.6], [-16, -5, 3, 4, 7]], (x, y, z, mark) => {
      if (near(x, 20) || near(x, 4)) mark.add = 1.2;
      return AIR;
    }, { cap: flat("#12131f") });
    m.body([[12, 7, 3.4, 2, 3.8], [-10, 7, 2.8, 2, 3.4], [-48, 6, 2.2, 2, 2.6]], plain(SEA));
    // Bubble canopy, pilot and seat inside.
    m.body([[54, 5.2, 0.6, 1, 1.4], [49, 5.4, 4.2, 1, 3.8], [42, 5.6, 7.4, 1, 4.8], [33, 5.8, 8.6, 1, 5.2], [23, 6, 7.4, 1, 4.8], [12, 6.6, 4, 1, 4]], (x, y, z, mark) => {
      if (near(x, 21.5, 0.9) || y < 6.6) return "#20283c";
      if (between(x, 30.5, 37.5) && between(y, 8, 12.6) && Math.abs(z) < 5) {
        if (y > 9.4 && y < 11 && x > 34) return "#2c3346";
        return y > 9.2 ? "#d9d3c4" : "#5b6348";
      }
      if (between(x, 25, 31) && y < 11.6) return "#2b3145";
      mark.add = -0.5 + (between(x + y * 0.8, 50, 53) ? -1.4 : 0);
      return GLASS;
    }, { segs: 16 });
    const plate = (x, y, z, mark) => {
      const side = Math.abs(z);
      if (near(side, 22) || near(side, 34) || (side < 40 && near(x + side * 0.12, -20))) mark.add = 1;
      const sign = y > 0.3 && checker(x, side, -20, 34, 4);
      if (sign) return sign;
      return blotch(x / 26 + 5, z / 17 + 3, 12) > 0.52 ? SEA : AIR;
    };
    m.pair((side) => {
      m.wing([18, 0, side * 8, 46, 3.4], [-14, 0, side * 46, 13, 1.2], plate);
      m.wing([42, 1.5, side * 5.5, 20, 1.6], [16, 0.5, side * 14, 20, 1.6], plain(AIR));
      m.wing([-48, -1, side * 6, 24, 2.4], [-68, -3, side * 27, 9, 1], plain(SEA));
      m.wing([-38, -5, side * 5, 14, 1.2], [-46, -14, side * 8, 9, 0.8], plain(AIR), true);
      // Wingtip and underwing missiles, drop tank.
      m.body([[10, 0, 0.3, 0.3, 0.3], [6, 0, 1.4, 1.4, 1.4], [-22, 0, 1.4, 1.4, 1.4]], (x) => (between(x, -2, 0) ? "#d9a441" : WHITE), { z: side * 47.5, segs: 8 });
      m.wing([-15, 0, side * 46, 6, 0.8], [-18, 4, side * 47.5, 4, 0.8], plain(WHITE), true);
      m.wing([-2, -1, side * 35, 18, 1.6], [-4, -4.5, side * 35, 14, 1.4], plain(AIR), true);
      m.body([[16, -6, 0.3, 0.3, 0.3], [11, -6, 1.6, 1.6, 1.6], [-20, -6, 1.6, 1.6, 1.6]], (x) => (between(x, 5, 7) || between(x, -8, -6) ? "#d9a441" : WHITE), { z: side * 35, segs: 8 });
      m.wing([-14, -6, side * 35, 6, 0.7], [-18, -10, side * 35, 3, 0.7], plain(WHITE), true);
      m.wing([4, -1, side * 21, 24, 1.8], [2, -5, side * 21, 20, 1.6], plain(AIR), true);
      m.body([[30, -8, 0.4, 0.4, 0.4], [22, -8, 3, 3, 3], [10, -8, 4, 4, 4], [-12, -8, 3.8, 3.8, 3.8], [-28, -8, 0.8, 0.8, 0.8]], (x, y, z, mark) => ((mark.add = near(x, 8) || near(x, -8) ? 1.2 : 0), AIR), { z: side * 21, segs: 12 });
    });
    m.wing([-26, 7, 0, 38, 3], [-62, 42, 0, 15, 1.6], (x, y, z, mark) => {
      const mark2 = checker(x, y, -64, 34, 3.4);
      if (mark2) return mark2;
      if (y > 39) return "#c8453c";
      if (stencil("4052", -61, 22, 1, x, y)) return "#39425a";
      if (near(x, -58 - (y - 7) * 0.32, 0.6)) mark.add = 1.2;
      return AIR;
    }, true);
    m.body([[-46, 9, 2.6, 2, 2.2], [-64, 9, 2.6, 2, 2.2], [-70, 9, 1.4, 1.4, 1.4]], plain(SEA), { segs: 8 });
    return m;
  }

  // ---- Light attack aircraft with a propeller ----
  function turbopropModel() {
    const m = model();
    const paint = (x, y, z) => (blotch(x / 17 + 2, (y + Math.abs(z)) / 11 + 4, 19) > 0.56 ? RAMPS.brown : RAMPS.sand);
    m.body([[43, 0, 4, 4.8, 4.2], [38, 0, 5, 6, 4.8], [28, 0, 5.8, 6.8, 5.2], [10, 0, 6, 7, 5.6], [-10, 0, 5.6, 6, 5], [-30, 1, 4, 3.6, 3], [-48, 2, 2.4, 2, 1.2]], (x, y, z, mark) => {
      const side = Math.abs(z);
      // Shark mouth and eye.
      if (between(x, 27, 43) && side > 1.4) {
        const lip = -1.2 - (43 - x) * 0.07,
          jaw = -5.4 + (43 - x) * 0.05;
        if (y < lip && y > jaw) {
          const tooth = (x + 100) % 3.2;
          if (y > lip - 1.6 + Math.abs(tooth - 1.6) * 0.8 || y < jaw + 1.4 - Math.abs(tooth - 1.6) * 0.7) return "#f7eedb";
          return "#a8332f";
        }
        if (near(y, lip, 0.5) || near(y, jaw, 0.45)) return "#1b1c2b";
        if (Math.hypot(x - 35.5, y - 1.6) < 1.9) return Math.hypot(x - 36.2, y - 1.6) < 1 ? "#1b1c2b" : "#f7eedb";
      }
      if (near(x, 25) || near(x, -20) || (near(y, 1.5) && between(x, -40, 8))) mark.add = 1.2;
      if (stencil("16", -20, 0.4, 1, x, y) && side > 1.5) return "#40302f";
      if (between(x, -34, -31)) return "#c8453c";
      return y < -4 ? RAMPS.khaki : paint(x, y, z);
    }, { segs: 18 });
    m.body([[50, 0, 0.3, 0.3, 0.3], [47, 0, 2.4, 2.4, 2.4], [42.5, 0, 4, 4, 4]], (x) => (x > 47.4 ? "#e8574a" : RED), { segs: 12 });
    m.body([[23, 5, 0.6, 1, 1.4], [17, 5, 5, 1, 3.6], [8, 5, 8, 1, 4.2], [-4, 5, 8.6, 1, 4.2], [-13, 5, 5, 1, 3.4], [-21, 5, 0.8, 1, 1.4]], (x, y, z, mark) => {
      if (near(x, 14, 0.6) || near(x, 2.6, 0.7) || near(x, -9, 0.6) || y < 5.9) return "#27324a";
      for (const seat of [8, -4]) if (between(x, seat - 2.2, seat + 2.2) && between(y, 6, 10.6)) return y > 8.2 && y < 9.4 && x > seat ? "#20283c" : y > 7.4 ? "#c9c4b6" : "#5b6348";
      mark.add = -0.4;
      return GLASS;
    }, { segs: 14 });
    m.pair((side) => {
      m.wing([14, -5, side * 4, 21, 3], [6, -1.5, side * 46, 10, 1.4], (x, y, z, mark) => {
        if (near(Math.abs(z), 24) || (near(x, -3) && Math.abs(z) < 42)) mark.add = 1;
        if (Math.abs(z) > 42) return "#c8453c";
        return paint(x, z, 3);
      });
      m.wing([-34, 2, side, 13, 1.8], [-38, 2.5, side * 18, 7, 1], plain(RAMPS.sand));
      for (const at of [14, 24]) {
        m.block(-4, -7, side * at - 0.6, 9, 3, 1.2, plain(RAMPS.khaki));
        m.body([[11, -9, 0.6, 0.6, 0.6], [8, -9, 2.4, 2.4, 2.4], [-10, -9, 2.4, 2.4, 2.4], [-13, -9, 1.4, 1.4, 1.4]], (x) => (x > 8.5 ? "#33353f" : between(x, 3, 4.6) ? "#d9a441" : RAMPS.olive), { z: side * at, segs: 10 });
      }
      m.bar([36, 1, side * 4.4], [30, 0, side * 6.6], 1.2, flat("#4a3a38"));
    });
    m.wing([-27, 3, 0, 21, 2.6], [-41, 23, 0, 9, 1.4], (x, y, z, mark) => {
      const sign = checker(x, y, -45, 17, 2.4);
      if (sign) return sign;
      if (y > 20) return "#c8453c";
      if (near(x, -40 - (y - 3) * 0.2, 0.6)) mark.add = 1.2;
      return paint(x, y, z);
    }, true);
    return m;
  }

  // ---- Four-engined transport ----
  function transportModel() {
    const m = model();
    const olive = ["#d9d0a4", "#a0a383", "#7a8370", "#5d6961", "#465252", "#323c45"];
    const skin = (x, y, z, mark) => {
      const side = Math.abs(z);
      if (x > 89) return RAMPS.dark;
      if (y > 2.6 - (x - 72) * 0.1 && between(x, 72, 86) && y < 9) {
        if (near((x + 100) % 4.6, 0.6, 0.7) || near(y, 2.9 - (x - 72) * 0.1, 0.5)) return "#20283c";
        return GLASS;
      }
      if (between(x, 73, 81) && between(y, -4.4, -1.8) && side > 4) return GLASS;
      if (near(x, 66) || near(x, 40) || near(x, -28) || near(x, -52) || (near(y, 5.6) && between(x, -60, 60))) mark.add = 1;
      // Crew door, portholes, paratroop door, ramp line.
      if (side > 5 && between(x, 55, 63) && between(y, -11, 2) && (near(x, 55.6, 0.6) || near(x, 62.4, 0.6) || near(y, 1.5, 0.6))) mark.add = 2;
      for (const at of [46, 12, -20]) if (side > 5 && Math.hypot(x - at, y - 2.4) < 2.3) return Math.hypot(x - at, y - 2.4) < 1.5 ? "#4b7088" : "#1f2738";
      if (side > 5 && between(x, -45, -36) && between(y, -8, 6) && (near(x, -44.5, 0.6) || near(x, -36.5, 0.6) || near(y, 5.4, 0.6))) mark.add = 2;
      if (x < -40 && near(y, -9 + (-40 - x) * 0.25, 0.6)) mark.add = 1.8;
      if (hash(Math.round(x), Math.round(y), 3) > 0.955) mark.add += 0.5;
      return blotch(x / 34 + 1, (y + z * 0.4) / 15 + 8, 27) > 0.58 ? DRAB : olive;
    };
    m.body([[96, -5, 1, 1, 1], [94, -5, 4, 3.6, 4.4], [90, -4, 6.6, 6, 7.4], [84, -3, 9, 8.4, 10.4], [76, -1, 12.6, 11, 12.6], [68, 0, 14.4, 12.8, 13.8], [56, 0, 14.6, 13.6, 14.4, 2.3], [-26, 0, 14.6, 13.6, 14.4, 2.3], [-46, 1.6, 13, 11, 12.6], [-70, 5, 9.6, 7.4, 8.4], [-92, 9, 5.6, 3.6, 4], [-106, 11, 2.6, 1.6, 1.4]], skin, { segs: 24 });
    m.pair((side) => {
      m.body([[24, -11, 1.4, 1, 1.6], [18, -11, 4.4, 4, 4], [-16, -11, 4.4, 4, 4], [-26, -10, 1.4, 1, 1.4]], (x, y, z, mark) => ((mark.add = near(x, 4) || near(x, -10) ? 1.4 : 0.2), olive), { z: side * 13, segs: 12 });
      m.wing([28, 14, side * 4, 34, 6], [18, 16, side * 132, 14, 2], (x, y, z, mark) => {
        const s = Math.abs(z);
        if (near(x, 4 - s * 0.02) || near(s, 50, 0.8) || near(s, 90, 0.8)) mark.add = 1.1;
        if (s > 126) return "#c9803f";
        return blotch(x / 22 + 9, z / 26 + 1, 8) > 0.58 ? DRAB : olive;
      });
      for (const at of [36, 71]) {
        m.body([[45, 11, 3, 3, 3], [42, 11, 3.8, 4.6, 3.8], [30, 11, 4, 5.4, 4], [10, 12, 3.4, 4, 3.6], [-2, 13, 1.4, 1.4, 1.4]], (x, y, z, mark) => {
          if (near(x, 34) || near(x, 22)) mark.add = 1.3;
          if (between(x, 38, 42.5) && y < 8.6) return "#12131f";
          return olive;
        }, { z: side * at, segs: 12 });
        m.body([[50, 11, 0.4, 0.4, 0.4], [45, 11, 2.4, 2.4, 2.4]], plain(WHITE), { z: side * at, segs: 8 });
      }
      m.body([[26, 7, 0.4, 0.4, 0.4], [18, 7, 3.4, 3.4, 3.4], [-12, 7, 3.4, 3.4, 3.4], [-22, 7, 0.6, 0.6, 0.6]], plain(olive), { z: side * 53, segs: 10 });
      m.wing([-78, 11, side * 2, 24, 3], [-88, 11.5, side * 50, 11, 1.4], (x, y, z, mark) => ((mark.add = near(x, -96) ? 1.2 : 0), olive));
    });
    m.wing([-50, 12, 0, 56, 3], [-80, 24, 0, 27, 3.4], plain(olive), true);
    m.wing([-74, 18, 0, 33, 4], [-93, 56, 0, 15, 2], (x, y, z, mark) => {
      const sign = checker(x, y, -101, 47, 4);
      if (sign) return sign;
      if (stencil("1501", -102, 33, 1, x, y)) return "#efe3c4";
      if (near(x, -98 - (y - 18) * 0.12, 0.7)) mark.add = 1.3;
      if (y > 53) return "#c9803f";
      return olive;
    }, true);
    return m;
  }
  const propellers = [-71, -36, 36, 71];

  // ---- Cruise missile ----
  function missileModel() {
    const m = model();
    m.body([[44, 0, 0.4, 0.4, 0.4], [41, 0, 2.2, 2.2, 2.2], [36, 0, 4, 4, 4], [30, 0, 4.8, 4.8, 4.8], [-34, 0, 4.8, 4.8, 4.8], [-40, 0, 3.6, 3.6, 3.6]], (x, y, z, mark) => {
      if (x > 38) return RAMPS.dark;
      if (between(x, 24, 27)) return "#d9a441";
      if (between(x, 18, 19.4)) return "#c8453c";
      if (near(x, 30) || near(x, 10) || near(x, -14) || near(x, -28)) mark.add = 1.4;
      if (Math.abs(z) > 2 && stencil("308", -8, 2.2, 1, x, y)) return "#40475c";
      if (y > 1.8 && between(x, -26, 20)) return SEA;
      return WHITE;
    }, { segs: 16, cap: flat("#ffcf86") });
    m.body([[2, -5, 0.6, 0.6, 1.4], [-3, -6, 2.4, 1.6, 2.6, 2.8], [-20, -5, 1.4, 1.4, 2.4]], plain(SEA), { segs: 10, cap: flat("#12131f") });
    m.pair((side) => {
      m.wing([6, 1.6, side * 3, 11, 1.8], [-6, 1.6, side * 31, 6.5, 1], (x, y, z, mark) => (Math.abs(z) > 27 ? "#c8453c" : ((mark.add = 0.1), WHITE)));
      m.wing([-28, 1.6, side * 3, 10, 1.4], [-34, 7, side * 12, 6, 0.8], plain(WHITE));
      m.wing([-28, -1.6, side * 3, 10, 1.4], [-34, -7, side * 12, 6, 0.8], plain(SEA));
    });
    return m;
  }

  // ---- Tank buster: straight wings, two engines on its back and a cannon with an aircraft around it ----
  function warthogModel() {
    const m = model();
    const PALE = ["#e4e4d6", "#adb4b1", "#858f92", "#657079", "#495460", "#333b4b"],
      DEEP = ["#bcc3ba", "#87928f", "#64706f", "#4b565c", "#384149", "#28303b"];
    const two = (x, z) => (blotch(x / 25 + 3, z / 17 + 6, 41) > 0.53 ? DEEP : PALE);
    const hull = (x, y, z, mark) => {
      const side = Math.abs(z);
      // A grinning hog: yellow eye, dark red mouth, tusks.
      if (x > 44 && side > 1.2) {
        const lip = -1.4 + (72 - x) * 0.05,
          jaw = -5.2 - (72 - x) * 0.015;
        if (x > 50 && y < lip && y > jaw) {
          for (const tusk of [66, 57]) if (Math.abs(x - tusk) < 1.9 - (y - jaw) * 0.32) return "#fff3d6";
          return y > lip - 0.8 ? "#1b1c2b" : "#8f2c30";
        }
        if (x > 49 && (near(y, lip + 0.3, 0.5) || near(y, jaw - 0.3, 0.5))) return "#1b1c2b";
        const eye = Math.hypot(x - 62, (y - 1.9) * 1.1);
        if (eye < 2.1) return Math.hypot(x - 62.8, y - 1.7) < 1 ? "#1b1c2b" : "#ffd074";
        if (eye < 2.9) return "#1b1c2b";
      }
      if (near(x, 42) || near(x, 14) || near(x, -12) || near(x, -38) || (near(y, 0.8) && between(x, -50, 36))) mark.add = 1.1;
      if (side > 4 && stencil("410", 22, 4.6, 1, x, y)) return "#28303b";
      if (hash(Math.round(x), Math.round(y), 9) > 0.955) mark.add += 0.5;
      return y < -4.4 ? PALE : two(x, y * 1.4 + z);
    };
    m.body([[75, -1.4, 2, 2, 2.2], [71, -1.2, 3.8, 4, 4], [63, -0.6, 5.4, 5.8, 5.6], [52, 0, 6.6, 6.8, 6.4], [38, 0.4, 7.2, 7.2, 6.9], [12, 0.4, 7.4, 7.2, 7, 2.3], [-12, 0.6, 7, 6.6, 6.8, 2.3], [-36, 1.2, 5.8, 5, 5.4], [-58, 2.2, 3.8, 3, 3.6], [-70, 3, 1.6, 1.4, 1.6]], hull, { segs: 22 });
    // Seven barrels under the nose.
    m.body([[85, -4.6, 2, 2, 2], [70, -4.6, 2.3, 2.3, 2.3]], (x, y, z, mark) => ((mark.add = Math.floor(Math.atan2(y + 4.6, z) * 3.2) % 2 ? 1.6 : 0), near(x, 80, 0.8) ? RAMPS.dark : RAMPS.steel), { segs: 10, cap: flat("#12131f") });
    m.body([[58, 5.4, 0.6, 1, 1.4], [54, 5.6, 4.6, 1, 3.8], [47, 6, 8.2, 1, 4.8], [38, 6.4, 8.8, 1, 5], [29, 6.8, 6.4, 1, 4.4], [20, 7, 1.6, 1, 2.8]], (x, y, z, mark) => {
      if (near(x, 51.5, 0.7) || near(x, 31, 0.8) || y < 6.7) return "#28303b";
      if (between(x, 38.5, 45) && between(y, 8, 13) && Math.abs(z) < 5) return y > 9.6 && y < 11.2 && x > 42 ? "#20283c" : y > 9.2 ? "#d9d3c4" : "#5b6348";
      if (between(x, 33, 38) && y < 12) return "#2b3145";
      mark.add = -0.5 + (between(x + y * 0.8, 57, 60) ? -1.4 : 0);
      return GLASS;
    }, { segs: 16 });
    m.body([[24, 7, 1.6, 2, 3], [-4, 7, 2, 2, 3], [-44, 5.6, 1.4, 2, 2]], plain(DEEP), { segs: 10 });
    const plate = (x, y, z, mark) => {
      const side = Math.abs(z);
      if (near(side, 31, 0.6) || (side < 74 && near(x, -5 - (side - 31) * 0.04)) || (side > 40 && near(side, 56, 0.6) && x < -5)) mark.add = 1.1;
      const sign = checker(x, side, -2, 68, 4);
      return sign && y > -4 ? sign : two(x, z);
    };
    m.pair((side) => {
      m.wing([17, -4, side * 5, 29, 5], [17, -4, side * 31, 28, 4.4], plate);
      m.wing([17, -4, side * 31, 28, 4.4], [9, 1.6, side * 79, 18, 2], plate);
      m.wing([9, 1.6, side * 79, 18, 2], [5, -1.6, side * 84, 13, 1], plain(DEEP));
      // Wheel fairings reach in front of the wing.
      m.body([[25, -7, 0.6, 0.6, 0.6], [20, -7, 3.2, 3.2, 3.2], [-10, -7, 3.4, 3.4, 3.4], [-17, -7, 1, 1, 1]], (x, y, z, mark) => ((mark.add = near(x, 12) ? 1.2 : 0), PALE), { z: side * 23, segs: 12 });
      // Engines sit high behind the wing.
      m.block(-38, 5, side * 4 - 1.4, 22, 9, 2.8, plain(DEEP));
      m.body([[-10, 14, 7, 7, 7], [-13, 14, 8.4, 8.4, 8.4], [-28, 14, 8.4, 8.4, 8.4], [-41, 14.4, 6.8, 6.8, 6.8], [-48, 14.8, 5, 5, 5]], (x, y, z, mark) => {
        if (x > -11.4) return RAMPS.steel;
        if (near(x, -18) || near(x, -31) || near(x, -41)) mark.add = 1.3;
        return two(x, y * 2 + z);
      }, { z: side * 11.5, segs: 18, cap: flat("#151623") });
      m.body([[-47, 14.8, 3.6, 3.6, 3.6], [-54, 15, 2.4, 2.4, 2.4]], plain(RAMPS.steel), { z: side * 11.5, segs: 10, cap: flat("#12131f") });
      // Stores under the wing: rockets, a bomb and a missile.
      for (const [at, long, wide, tip] of [[13, 15, 2.6, "#d9a441"], [38, 14, 3.4, "#33353f"], [51, 13, 2.4, "#c8453c"]]) {
        m.block(-6, -7, side * at - 0.6, 14, 4, 1.2, plain(DEEP));
        m.body([[long, -9.4, 0.6, 0.6, 0.6], [long - 4, -9.4, wide, wide, wide], [-long + 3, -9.4, wide, wide, wide], [-long, -9.4, wide * 0.5, wide * 0.5, wide * 0.5]], (x) => (x > long - 4.4 ? tip : between(x, 4, 5.6) ? "#d9a441" : at === 13 ? RAMPS.olive : WHITE), { z: side * at, segs: 10 });
      }
      m.wing([-57, 3, side * 2, 17, 2.6], [-58, 3.4, side * 32, 15, 2], (x, y, z, mark) => ((mark.add = near(x, -69) ? 1.2 : 0), two(x, z)));
      m.wing([-53, -3, side * 32, 21, 2.2], [-61, 22, side * 32, 12, 1.4], (x, y, z, mark) => {
        if (y > 18.6) return "#c8453c";
        if (stencil("FG", -70, 14.6, 1, x, y)) return "#f7eedb";
        if (near(x, -68.5)) mark.add = 1.2;
        return two(x, y);
      }, true);
    });
    return m;
  }

  // Bodies are repainted only when the attitude changes noticeably.
  function painter(source, size = 1) {
    const kept = new Map(),
      step = Math.PI / 150;
    return (pose, scale = size) => {
      const q = [pose.yaw ?? 0, pose.pitch ?? 0, pose.roll ?? 0].map((a) => Math.round(a / step));
      const view = pose.view ?? 0.2,
        key = `${q}|${scale}|${view}`;
      if (!kept.has(key)) {
        if (kept.size > 48) kept.delete(kept.keys().next().value);
        kept.set(key, render(source, { yaw: q[0] * step, pitch: q[1] * step, roll: q[2] * step, view }, scale));
      }
      return kept.get(key);
    };
  }
  const bodies = {
    smiglowiec: painter(helicopterModel()),
    mysliwiec: painter(fighterModel()),
    samolot: painter(turbopropModel()),
    transportowy: painter(transportModel()),
    rakieta: painter(missileModel()),
    a10: painter(warthogModel()),
  };
  const place = (ctx, view) => ctx.drawImage(view.canvas, view.x, view.y);
  const paintBody = {
    smiglowiec(ctx, t, pose, scale) {
      const view = bodies.smiglowiec(pose, scale);
      place(ctx, view);
      helicopterRotors(ctx, view, t, pose.lean);
      return view;
    },
    mysliwiec(ctx, t, pose, scale) {
      const view = bodies.mysliwiec(pose, scale);
      place(ctx, view);
      return view;
    },
    samolot(ctx, t, pose, scale) {
      const view = bodies.samolot(pose, scale);
      place(ctx, view);
      disc(ctx, view, [46, 0, 0], 12.5, [1, 0, 0], t * 47, { blades: 5, haze: 0.16, strong: 0.55, tip: "#ffd074" });
      return view;
    },
    transportowy(ctx, t, pose, scale) {
      const view = bodies.transportowy(pose, scale);
      place(ctx, view);
      propellers.forEach((z, i) => disc(ctx, view, [47, 11, z], 14, [1, 0, 0], t * 41 + i * 0.7, { blades: 6, haze: 0.18, strong: 0.5, tip: scale === 1 || !scale ? "#ffd074" : null }));
      return view;
    },
    rakieta(ctx, t, pose, scale) {
      const view = bodies.rakieta(pose, scale);
      place(ctx, view);
      return view;
    },
    a10(ctx, t, pose, scale) {
      const view = bodies.a10(pose, scale);
      place(ctx, view);
      return view;
    },
  };

  // ---- Flight ----
  // The title fills the middle of the sky, so everybody crosses it low over the roofs and climbs at the sides.
  // env: w, h of the scene, night 0..1, seed of the pass.
  const wobble = (t, seed = 0) => Math.sin(t * 1.1 + seed) * 0.5 + Math.sin(t * 2.3 + seed * 2) * 0.3 + Math.sin(t * 0.47 + seed * 3) * 0.6;
  // Nose follows the path: slope of the flown line at this moment.
  const climb = (at, t, d = 0.06) => {
    const a = at(t - d),
      b = at(t + d);
    return Math.atan2(a.y - b.y, Math.max(1, b.x - a.x));
  };
  function lampAt(ctx, view, point, color, r = 1) {
    const [x, y] = view.project(point);
    ctx.fillStyle = color;
    ctx.fillRect(Math.round(x) - (r > 1 ? 1 : 0), Math.round(y) - (r > 1 ? 1 : 0), r, r);
  }
  const at = (ctx, pose, paint) => {
    ctx.save();
    ctx.translate(Math.round(pose.x), Math.round(pose.y));
    const result = paint();
    ctx.restore();
    return result;
  };
  function flame(ctx, view, from, long, wide, t, colors = ["#ff6a2c", "#ffb04a", "#fff2c4"]) {
    const [x0, y0] = view.project(from),
      [x1, y1] = view.project([from[0] - long, from[1], from[2]]);
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
    colors.forEach((color, layer) => {
      ctx.fillStyle = color;
      const reach = n * [1, 0.72, 0.42][layer];
      for (let k = 0; k <= reach; k++) {
        const f = k / reach,
          pulse = 1 + 0.18 * Math.sin(k * 1.1 - t * 90);
        const r = wide * [1, 0.62, 0.34][layer] * (1 - f) ** 0.7 * pulse * view.size;
        ctx.fillRect(Math.round(x0 + ((x1 - x0) * k) / n), Math.round(y0 + ((y1 - y0) * k) / n - r), 1, Math.max(1, Math.round(r * 2)));
      }
    });
  }

  // Helicopter: arrives fast and low, flares, hangs and looks around, then dips its nose and leaves.
  const helicopterCourse = course((t) => 1.5 * (1 - smooth(1.2, 5.2, t)) + 3.6 * smooth(8.6, 12, t) + 0.02, 13.5);
  function helicopterPose(t, { w, h, seed = 1 }) {
    const { x, speed, push } = helicopterCourse(t, -120, w + 130);
    const level = h * 0.43;
    const hang = smooth(4.6, 6, t) * (1 - smooth(8.8, 10, t));
    const y = level - h * 0.1 * (1 - smooth(0, 4.2, t)) + 5 * hang * Math.sin(t * 1.35 + seed) + 2.2 * wobble(t * 1.4, seed) - h * 0.2 * smooth(11, 13.5, t) + 6 * smooth(8.7, 9.8, t) * (1 - smooth(9.8, 11.5, t));
    return {
      x: x + 5 * hang * Math.sin(t * 0.9 + seed * 2),
      y,
      speed,
      pitch: -0.00075 * speed - 0.0042 * push + 0.012 * wobble(t * 1.7, seed + 4),
      yaw: 0.72 * smooth(5.4, 7, t) * (1 - smooth(8.1, 9.6, t)) - 0.05,
      roll: 0.045 * wobble(t, seed) + 0.1 * Math.sin(smooth(5.2, 7.2, t) * Math.PI) - 0.12 * Math.sin(smooth(8, 9.8, t) * Math.PI),
      lean: 0.05 + 0.00035 * speed,
      view: 0.2,
    };
  }
  const smiglowiec = {
    id: "smiglowiec",
    name: "Śmigłowiec",
    duration: 13.5,
    pose: helicopterPose,
    draw(ctx, t, env) {
      const pose = helicopterPose(t, env);
      at(ctx, pose, () => paintBody.smiglowiec(ctx, t, pose));
    },
    glow(ctx, t, env) {
      const pose = helicopterPose(t, env),
        view = bodies.smiglowiec(pose);
      at(ctx, pose, () => {
        if ((t * 1.2) % 1 < 0.12) lampAt(ctx, view, [-99, 27, 0], "#ff5a48", 3);
        lampAt(ctx, view, [-88, 4, 22], "#7dffb0", 2);
        if ((t * 1.2 + 0.5) % 1 < 0.08) lampAt(ctx, view, [10, -11, 6], "#ffffff", 2);
        // The searchlight sweeps the ground while the machine hangs in the air.
        const beam = (env.night ?? 0) * smooth(3.5, 5, t) * (1 - smooth(10, 11.5, t));
        if (beam > 0.02) {
          const [x, y] = view.project([48, -10, 2]),
            aim = 1.25 + 0.42 * Math.sin(t * 0.8);
          const shade = ctx.createRadialGradient(x, y, 2, x, y, 230);
          shade.addColorStop(0, "#fff0c8b0");
          shade.addColorStop(1, "#ffdf9c00");
          ctx.globalAlpha = beam;
          ctx.fillStyle = shade;
          ctx.beginPath();
          ctx.moveTo(x, y);
          for (const side of [-0.09, 0.09]) ctx.lineTo(x + Math.cos(aim + side) * 240, y + Math.sin(aim + side) * 240);
          ctx.fill();
          ctx.globalAlpha = 1;
        }
      });
    },
  };

  // Fighters: a pair comes in level, rolls onto a wing and pulls up and away.
  const PAIR = [{ late: 0, up: 0 }, { late: 0.62, up: 0.055 }];
  function fighterPose(t, { w, h }, n = 0) {
    const s = t - PAIR[n].late,
      cross = 2.7;
    const f = s / cross,
      pull = smooth(0.46, 1.05, f);
    const line = (u) => ({
      x: -110 + (w + 330) * (0.94 * u + 0.06 * u * u),
      y: h * (0.42 + PAIR[n].up) - h * 1.5 * Math.max(0, u - 0.46) ** 2 + Math.sin(u * 9 + n) * 1.5,
    });
    const { x, y } = line(f);
    return {
      x,
      y,
      out: s < -0.2 || x > w + 260,
      pitch: climb((u) => line(u), f, 0.02) * 1.2 + 0.06 * pull,
      roll: 1.12 * smooth(0.27, 0.46, f) + 0.05 * Math.sin(t * 5 + n),
      yaw: -0.34 * pull,
      scale: Math.round((1 - 0.24 * pull) * 40) / 40,
      pull,
      view: 0.2,
    };
  }
  const mysliwiec = {
    id: "mysliwiec",
    name: "F-16",
    duration: 4.6,
    pose: fighterPose,
    lights: (t, env) =>
      [0, 1].map((n) => fighterPose(t, env, n)).filter(({ out }) => !out).map(({ x, y, pitch, scale }) => ({ x: x - 86 * scale * Math.cos(pitch), y: y + 86 * scale * Math.sin(pitch), radius: 84, power: mix(0.12, 0.9, env.night) })),
    draw(ctx, t, env) {
      for (const n of [1, 0]) {
        const pose = fighterPose(t, env, n);
        // Vapour is torn off the wingtips only while the aircraft is pulling.
        for (const side of [-1, 1])
          trail(ctx, t, {
            life: 0.85, every: 0.012, alpha: 0.6, size: [0, 1.6], tones: ["#fff4e2", "#f3d9cd", "#d9b9bd"], seed: n * 2 + side, spread: 3,
            at: (born) => {
              const old = fighterPose(born, env, n);
              if (old.pull < 0.03 || old.out) return null;
              const [x, y] = locate(old, old.scale, [-16, 0, side * 47]);
              return { x: old.x + x, y: old.y + y, power: Math.min(1, old.pull * 3) };
            },
          });
        if (pose.out) continue;
        at(ctx, pose, () => {
          const view = paintBody.mysliwiec(ctx, t, pose, pose.scale);
          const mist = Math.sin(clamp(pose.pull * 1.15, 0, 1) * Math.PI);
          if (mist > 0.1)
            for (let k = 0; k < 26; k++) {
              const side = k % 2 ? 1 : -1,
                span = 9 + 30 * hash(k, 1, 3);
              const [x, y] = view.project([mix(16, -18, span / 46) - 16 * hash(k, Math.floor(t * 30), 2), 3, side * span]);
              ctx.globalAlpha = 0.34 * mist * (1 - span / 52);
              ctx.fillStyle = "#fff4e2";
              blob(ctx, x, y, 1.5 + 2.5 * hash(k, Math.floor(t * 30), 5));
            }
          ctx.globalAlpha = 1;
        });
      }
    },
    glow(ctx, t, env) {
      for (const n of [1, 0]) {
        const pose = fighterPose(t, env, n);
        if (pose.out) continue;
        const view = bodies.mysliwiec(pose, pose.scale);
        at(ctx, pose, () => flame(ctx, view, [-75, 0, 0], 30 + 8 * hash(Math.floor(t * 40), n), 4.2, t));
      }
    },
  };

  // Light attack aircraft: bounces on the wind, then rolls around its axis or rocks its wings.
  const SAMOLOT = 8.5;
  function turbopropPose(t, { w, h, seed = 0 }) {
    const line = (s) => {
      const f = s / SAMOLOT,
        trick = smooth(4.9, 6.8, s);
      return {
        x: -62 + (w + 124) * (f + 0.012 * Math.sin(f * 12)),
        y: h * 0.42 - h * 0.06 * Math.cos(f * 5.2) + 3 * wobble(s * 1.5, 2) - 13 * Math.sin(trick * Math.PI),
      };
    };
    const { x, y } = line(t);
    const roll = seed % 2
      ? 0.85 * Math.sin((t - 1.1) * 5.2) * smooth(0.9, 1.4, t) * (1 - smooth(3.1, 3.8, t))
      : smooth(4.9, 6.65, t) * Math.PI * 2;
    return { x, y, pitch: climb(line, t) * 1.5 + 0.02, roll: roll + 0.09 * wobble(t * 1.3, 5), yaw: 0.05 * Math.sin(t), view: 0.2 };
  }
  const samolot = {
    id: "samolot",
    name: "Samolot szturmowy",
    duration: SAMOLOT,
    pose: turbopropPose,
    draw(ctx, t, env) {
      trail(ctx, t, {
        life: 1.1, every: 0.045, alpha: 0.3, size: [0.6, 2.6], tones: ["#6d6068", "#8d7a7c", "#b39c96"], spread: 5, seed: 4,
        at: (born) => {
          const old = turbopropPose(born, env);
          return { x: old.x + 24, y: old.y + 2 };
        },
      });
      const pose = turbopropPose(t, env);
      at(ctx, pose, () => paintBody.samolot(ctx, t, pose));
    },
    glow(ctx, t, env) {
      const pose = turbopropPose(t, env),
        view = bodies.samolot(pose);
      at(ctx, pose, () => {
        lampAt(ctx, view, [4, -1, 46], "#7dffb0", 2);
        if ((t * 1.1) % 1 < 0.1) lampAt(ctx, view, [-46, 24, 0], "#ff5a48", 2);
      });
    },
  };

  // Transport: heavy and slow. Halfway through it throws out a salvo of flares.
  const HERKULES = 12.5,
    SALVO = 4.4;
  function transportPose(t, { w, h }) {
    const line = (s) => {
      const f = s / HERKULES;
      return { x: -125 + (w + 250) * f, y: h * 0.465 - h * 0.05 * Math.sin(f * 4.4 - 0.6) + 1.6 * wobble(s * 0.9, 1) };
    };
    const { x, y } = line(t);
    return {
      x,
      y,
      pitch: climb(line, t, 0.2) * 1.3 + 0.025,
      roll: 0.05 * wobble(t * 0.6, 3) + 0.17 * smooth(SALVO - 0.8, SALVO + 0.8, t) * (1 - smooth(SALVO + 2, SALVO + 4, t)),
      yaw: 0.06 * Math.sin(t * 0.4),
      view: 0.16,
    };
  }
  // Decoy flares, thrown out in pairs and left behind. Each one burns bright, sinks ever slower,
  // cools down to an ember and leaves smoke that takes its time to thin out.
  function salvo(count, start, step, pose, back, speedIn) {
    const SMOKE = 3.6;
    const list = Array.from({ length: count }, (_, i) => ({
      born: start + Math.floor(i / 2) * step,
      side: i % 2 ? 1 : -1,
      vx: 4 + 44 * hash(i, 1, 6),
      vy: -14 + 40 * hash(i, 2, 6),
      life: 5.4 + 2.2 * hash(i, 3, 6),
      sink: 15 + 9 * hash(i, 4, 6),
    }));
    const heat = (flare, age) => smooth(0, 0.12, age) * (1 - smooth(0.34, 1, age / flare.life)) ** 1.3;
    const spot = (flare, age, env) => {
      const from = pose(flare.born, env),
        drag = (1 - Math.exp(-age * 1.5)) / 1.5;
      return {
        x: from.x - back + (speedIn(env) - flare.vx * 2.2) * drag + 2.6 * age + 1.5 * Math.sin(age * 1.7 + flare.vx),
        y: from.y + 6 + (flare.side > 0 ? 34 : -26) * drag * 1.2 + flare.vy * drag + flare.sink * (age - (1 - Math.exp(-age * 0.9)) / 0.9),
      };
    };
    const burning = (t, env) =>
      list
        .map((flare, i) => ({ flare, i, age: t - flare.born }))
        .filter(({ flare, age }) => age >= 0 && age < flare.life)
        .map(({ flare, i, age }) => {
          const power = heat(flare, age);
          return { i, ...spot(flare, age, env), left: 1 - age / flare.life, power: power * (0.84 + 0.16 * hash(Math.floor(t * 24), i)) };
        });
    return {
      end: Math.max(...list.map(({ born, life }) => born + life)) + SMOKE,
      smoke(ctx, t, env, side) {
        list.forEach((flare, i) => {
          const age = t - flare.born;
          if (flare.side !== side || age < 0 || age > flare.life + SMOKE) return;
          trail(ctx, age, {
            life: SMOKE, every: 0.055, alpha: 0.4, size: [0.8, 5.4], tones: ["#fff0d2", "#e9cfc0", "#c9b0ae", "#a18c98"], rise: 1.5, wind: 2.2, spread: 9, seed: i, until: flare.life,
            at: (born) => ({ ...spot(flare, born, env), power: 0.25 + 0.75 * heat(flare, born) }),
          });
        });
      },
      glow(ctx, t, env) {
        for (const { x, y, left, power } of burning(t, env)) {
          ctx.globalAlpha = Math.min(1, left * 5) * (0.4 + 0.6 * power);
          ctx.fillStyle = power > 0.55 ? "#ffc56a" : power > 0.2 ? "#ff9a48" : "#d9573a";
          blob(ctx, x, y, 0.6 + 2 * power);
          if (power < 0.12) continue;
          ctx.fillStyle = power > 0.4 ? "#fffbe6" : "#ffd38a";
          blob(ctx, x, y, 1.2 * power);
        }
        ctx.globalAlpha = 1;
      },
      // Every pair pops and hisses on its own.
      cues: Array.from({ length: count / 2 }, (_, i) => ({ at: start + i * step, name: "flare", vol: 0.2, rate: 0.9 + 0.22 * hash(i, 5, 6), cut: 11000 })),
      // Neighbouring flares share a light.
      lights: (t, env) => burning(t, env).filter(({ i }) => i % 3 === 0).map(({ x, y, power }) => ({ x, y, radius: 60 + 45 * power, power: mix(0.2, 0.42, env.night) * power })),
    };
  }
  const decoys = salvo(14, SALVO, 0.17, transportPose, 52, ({ w }) => (w + 250) / HERKULES);
  const transportowy = {
    id: "transportowy",
    name: "Transportowy",
    duration: HERKULES,
    pose: transportPose,
    draw(ctx, t, env) {
      const pose = transportPose(t, env);
      for (const z of [-36, 36])
        trail(ctx, t, {
          life: 1.6, every: 0.06, alpha: 0.2, size: [1, 3.4], tones: ["#57505c", "#75696f", "#9a8984"], spread: 6, seed: z,
          at: (born) => {
            const old = transportPose(born, env);
            return { x: old.x - 4, y: old.y - 12 + z * 0.16 };
          },
        });
      decoys.smoke(ctx, t, env, -1);
      at(ctx, pose, () => paintBody.transportowy(ctx, t, pose));
      decoys.smoke(ctx, t, env, 1);
    },
    flares: decoys,
    lights: (t, env) => decoys.lights(t, env),
    cues: decoys.cues,
    glow(ctx, t, env) {
      decoys.glow(ctx, t, env);
      const pose = transportPose(t, env),
        view = bodies.transportowy(pose);
      at(ctx, pose, () => {
        lampAt(ctx, view, [8, 16, 132], "#7dffb0", 2);
        if ((t * 0.9) % 1 < 0.1) lampAt(ctx, view, [-100, 57, 0], "#ff5a48", 3);
      });
    },
  };
  // Cruise missile: hugs the terrain, climbs, then drops onto its target.
  const HIT = 4.3;
  function missilePose(t, { w, h }) {
    const line = (s) => {
      const f = s / HIT;
      const cruise = h * 0.3 + 5 * Math.sin(s * 3.1) + 2.5 * Math.sin(s * 5.3 + 1);
      const up = cruise - h * 0.2 * smooth(0.28, 0.74, f);
      return { x: -60 + (w * 0.9 + 60) * (0.9 * f + 0.1 * f * f), y: up + h * 0.62 * Math.max(0, f - 0.7) ** 2 * 11.2 };
    };
    const { x, y } = line(t);
    return { x, y, pitch: climb(line, t, 0.03), roll: 0.35 * Math.sin(t * 2.6) + 0.5 * smooth(2.6, 3.4, t), yaw: -0.06, out: t > HIT, view: 0.2 };
  }
  const rakieta = {
    id: "rakieta",
    name: "Rakieta",
    duration: HIT + 2.2,
    events(env) {
      const { x, y } = missilePose(HIT, env);
      return [{ at: HIT, x, y, size: 26 }];
    },
    pose: missilePose,
    lights(t, env) {
      const { x, y, pitch, out } = missilePose(t, env);
      return out ? [] : [{ x: x - 50 * Math.cos(pitch), y: y + 50 * Math.sin(pitch), radius: 80, power: mix(0.12, 0.8, env.night) }];
    },
    draw(ctx, t, env) {
      trail(ctx, t, {
        life: 2.1, every: 0.016, alpha: 0.62, size: [1.4, 6.5], tones: ["#ffe0b0", "#f1d3c0", "#cdb4b4", "#a3909c", "#7d7088"], rise: 2, wind: 5, spread: 9, seed: 8, until: HIT,
        at: (born) => {
          const old = missilePose(born, env);
          return { x: old.x - 44 * Math.cos(old.pitch), y: old.y + 44 * Math.sin(old.pitch) };
        },
      });
      const pose = missilePose(t, env);
      if (!pose.out) at(ctx, pose, () => paintBody.rakieta(ctx, t, pose));
    },
    glow(ctx, t, env) {
      const pose = missilePose(t, env);
      if (pose.out) return;
      const view = bodies.rakieta(pose);
      at(ctx, pose, () => flame(ctx, view, [-40, 0, 0], 20 + 7 * hash(Math.floor(t * 40), 3), 3.4, t));
    },
  };

  // Tank buster: noses over, empties the cannon along the front line, then pulls up behind a curtain of flares.
  const WARTHOG = 7.6,
    GUN = [2.2, 3.35],
    ROUNDS = 26,
    FLIGHT = 0.13;
  function warthogPose(t, { w, h }) {
    const line = (s) => {
      const f = s / WARTHOG;
      return {
        x: -100 + (w + 235) * (0.93 * f + 0.07 * f * f),
        y: h * 0.21 + h * 0.21 * smooth(0.7, 2.9, s) - h * 0.36 * smooth(4.2, 7.1, s) + 1.5 * wobble(s * 1.2, 7) * (1 - smooth(1.6, 2.2, s)),
      };
    };
    const { x, y } = line(t),
      firing = t > GUN[0] && t < GUN[1];
    return {
      x: x - (firing ? 1.5 * hash(Math.floor(t * 40), 1, 3) : 0),
      y: y + (firing ? hash(Math.floor(t * 40), 2, 3) : 0),
      pitch: climb(line, t, 0.1) * 1.05 - 0.05 * smooth(1.4, 2.2, t) * (1 - smooth(3.3, 3.8, t)),
      roll: 0.3 * Math.sin(smooth(0.3, 2, t) * Math.PI) + 0.95 * smooth(4.1, 5.3, t) + 0.04 * wobble(t * 1.4, 2),
      yaw: -0.16 * smooth(4.1, 5.8, t),
      view: 0.2,
    };
  }
  // Where round k lands and when.
  const strafe = (k, { w, ground }) => {
    const f = k / (ROUNDS - 1);
    return { at: GUN[0] + f * (GUN[1] - GUN[0]) + FLIGHT, x: w * (0.53 + 0.41 * f) + 6 * (hash(k, 1, 9) - 0.5), y: ground - 15 + 9 * hash(k, 2, 9) };
  };
  const curtain = salvo(12, 4.3, 0.2, warthogPose, 40, ({ w }) => (w + 235) / WARTHOG);
  const muzzleOf = (pose) => {
    const [x, y] = locate(pose, 1, [86, -4.6, 0]);
    return { x: pose.x + x, y: pose.y + y };
  };
  const a10 = {
    id: "a10",
    name: "A-10",
    duration: WARTHOG,
    pose: warthogPose,
    // The gun is heard as one long note. The fuel on the ground goes up a moment later.
    cues: [{ at: GUN[0] + 0.12, name: "gau8", vol: 0.5, rate: 1, cut: 8000 }, ...curtain.cues],
    events: (env) => [7, 15, ROUNDS - 1].map((k, i) => ({ ...strafe(k, env), at: strafe(k, env).at + 0.1 + i * 0.05, size: [9, 13, 21][i] })),
    flares: curtain,
    lights: (t, env) => curtain.lights(t, env),
    draw(ctx, t, env) {
      const pose = warthogPose(t, env);
      // Earth thrown up along the line of fire.
      for (let k = 0; k < ROUNDS; k++) {
        const hit = strafe(k, env),
          age = t - hit.at;
        if (age < 0 || age > 1.3) continue;
        for (let j = 0; j < 9; j++) {
          const f = age / (0.6 + 0.7 * hash(j, k, 4));
          if (f >= 1) continue;
          ctx.globalAlpha = 0.85 * (1 - f) ** 1.1;
          ctx.fillStyle = ["#d8b49a", "#a07c72", "#6f5560", "#4b3f4c"][Math.min(3, Math.floor(f * 2.4 + hash(j, k, 6) * 1.6))];
          blob(ctx, hit.x + (hash(j, k, 1) - 0.4) * 34 * age, hit.y - (64 + 118 * hash(j, k, 2)) * age + 118 * age * age, 1.2 + 4.4 * f * (0.5 + hash(j, k, 3)));
        }
      }
      ctx.globalAlpha = 1;
      for (const z of [-11, 11])
        trail(ctx, t, {
          life: 1.2, every: 0.05, alpha: 0.2, size: [1.4, 3.8], tones: ["#5f5862", "#7d7075", "#a08d8a"], spread: 5, seed: 20 + z,
          at: (born) => {
            const old = warthogPose(born, env),
              [x, y] = locate(old, 1, [-56, 15, z]);
            return { x: old.x + x, y: old.y + y };
          },
        });
      curtain.smoke(ctx, t, env, -1);
      // Cannon smoke stays in the air and rolls over the fuselage.
      trail(ctx, t - GUN[0], {
        life: 1.5, every: 0.02, alpha: 0.5, size: [2, 7.5], tones: ["#fff0da", "#e2cabf", "#b9a3a8", "#8f8090"], rise: 3, spread: 9, seed: 44, until: GUN[1] - GUN[0],
        at: (born) => muzzleOf(warthogPose(GUN[0] + born, env)),
      });
      at(ctx, pose, () => paintBody.a10(ctx, t, pose));
      curtain.smoke(ctx, t, env, 1);
    },
    glow(ctx, t, env) {
      const pose = warthogPose(t, env),
        view = bodies.a10(pose);
      curtain.glow(ctx, t, env);
      // Tracers: short bright strokes on the way to the ground.
      for (let k = 0; k < ROUNDS; k++) {
        const hit = strafe(k, env),
          f = 1 - (hit.at - t) / FLIGHT;
        if (f >= 0 && f <= 1) {
          const from = muzzleOf(warthogPose(hit.at - FLIGHT, env)),
            dx = hit.x - from.x,
            dy = hit.y - from.y,
            n = Math.hypot(dx, dy);
          for (let j = 0; j < 26; j++) {
            const g = f - j / n;
            if (g < 0) break;
            ctx.globalAlpha = 1 - j / 26;
            ctx.fillStyle = j < 9 ? "#fff6d2" : "#ffb04a";
            ctx.fillRect(Math.round(from.x + dx * g), Math.round(from.y + dy * g), 2, 1);
          }
        }
        const age = t - hit.at;
        if (age >= 0 && age < 0.09) {
          ctx.globalAlpha = 1;
          ctx.fillStyle = "#ffb04a";
          blob(ctx, hit.x, hit.y - 1, 3.4 * (1 - age / 0.12));
          ctx.fillStyle = "#fff6d2";
          blob(ctx, hit.x, hit.y - 1, 1.8 * (1 - age / 0.12));
        }
      }
      ctx.globalAlpha = 1;
      at(ctx, pose, () => {
        if (t > GUN[0] && t < GUN[1]) flame(ctx, view, [85, -4.6, 0], -(17 + 13 * hash(Math.floor(t * 45), 4)), 4.6, t);
        lampAt(ctx, view, [2, 1, 83], "#7dffb0", 2);
        if ((t * 1.1) % 1 < 0.1) lampAt(ctx, view, [-68, 23, 32], "#ff5a48", 2);
      });
    },
    flash(t, env) {
      if (t < GUN[0] || t > GUN[1]) return null;
      return { ...muzzleOf(warthogPose(t, env)), power: mix(0.3, 0.45, env.night) + 0.3 * hash(Math.floor(t * 45), 5), radius: 150 };
    },
  };

  // Turntable for a close look at a model.
  const show = {
    smiglowiec: (t) => ({ yaw: 0.6 * Math.sin(t * 0.7), pitch: 0.1 * Math.sin(t * 0.9), roll: 0.08 * Math.sin(t * 0.6), view: 0.2 }),
    mysliwiec: (t) => ({ yaw: 0.25 * Math.sin(t * 0.7), pitch: 0.08 * Math.sin(t * 0.9), roll: 0.85 * Math.sin(t * 0.55), view: 0.2 }),
    samolot: (t) => ({ yaw: 0.35 * Math.sin(t * 0.7), pitch: 0.08 * Math.sin(t * 0.9), roll: 0.9 * Math.sin(t * 0.6), view: 0.2 }),
    transportowy: (t) => ({ yaw: 0.3 * Math.sin(t * 0.6), pitch: 0.04 * Math.sin(t * 0.8), roll: 0.22 * Math.sin(t * 0.5), view: 0.16 }),
    a10: (t) => ({ yaw: 0.3 * Math.sin(t * 0.7), pitch: 0.08 * Math.sin(t * 0.9), roll: 0.8 * Math.sin(t * 0.55), view: 0.2 }),
    rakieta: (t) => ({ yaw: 0.4 * Math.sin(t * 0.7), pitch: 0.12 * Math.sin(t * 0.9), roll: 0.9 * Math.sin(t * 0.6), view: 0.2 }),
  };
  const units = { smiglowiec, mysliwiec, samolot, transportowy, rakieta, a10 };
  for (const unit of Object.values(units)) unit.flies = true;
  for (const unit of Object.values(units))
    unit.close = (ctx, t) => {
      const view = paintBody[unit.id](ctx, t, show[unit.id](t));
      if (unit.id === "mysliwiec") flame(ctx, view, [-75, 0, 0], 26 + 8 * hash(Math.floor(t * 40), 0), 4.2, t);
      if (unit.id === "rakieta") flame(ctx, view, [-40, 0, 0], 18 + 7 * hash(Math.floor(t * 40), 3), 3.4, t);
    };
  return { units, paintBody };
}
