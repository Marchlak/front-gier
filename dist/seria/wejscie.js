"use strict";
// Opening of the home screen: letters land one by one, the wings unfold and the buttons rise.
// Buttons work from the first moment. Any key or click finishes the opening at once.
let curtain = null,
  risen = false;
function raiseCurtain(view) {
  const scene = window.scena;
  if (risen) scene.settle();
  if (!scene || curtain) return;
  curtain = [];
  const withTitle = view === "start" && !scene.still;
  scene.open(withTitle);
  if (!withTitle) {
    risen = true;
    scene.settle();
    return;
  }

  const play = (element, frames, options) => {
    const animation = element.animate(frames, { fill: "backwards", ...options });
    curtain.push(animation);
    return animation;
  };
  const middle = (element) => {
    const box = element.getBoundingClientRect();
    return [box.left + box.width / 2, box.top + box.height * 0.62];
  };
  const letters = [...document.querySelectorAll("#title .letter")];
  // Measured before anything moves, because the camera keeps the title in motion later on.
  const spots = letters.map(middle);
  let fast = false;

  const FIRST = 480,
    GAP = 105,
    FALL = 170;
  letters.forEach((letter, i) => {
    const hot = letter.classList.contains("hot-letter");
    const delay = FIRST + i * GAP + (hot ? 130 : 0);
    play(
      letter,
      [
        { transform: `translateY(-7px) scale(5) rotate(${i % 2 ? 9 : -9}deg)`, opacity: 0 },
        { opacity: 1, offset: 0.35 },
        { transform: "none", opacity: 1 },
      ],
      { delay, duration: FALL, easing: "cubic-bezier(.55, 0, 1, .55)" },
    ).finished.then(() => {
      if (fast) return;
      scene.impact(...spots[i], i === letters.length - 1 ? 1.7 : hot ? 1.15 : 0.9, hot);
      play(
        letter,
        [
          { transform: "translateY(.7px) scale(1.12, .8)" },
          { transform: "translateY(-.5px) scale(.96, 1.07)", offset: 0.4 },
          { transform: "none" },
        ],
        { duration: 260, easing: "ease-out" },
      );
    });
  });

  const landed = FIRST + letters.length * GAP + 130 + FALL;
  const [left, star, right] = document.querySelectorAll(".wings > *");
  play(
    star,
    [
      { transform: "scale(0) rotate(-216deg)" },
      { transform: "scale(2.1) rotate(0)", offset: 0.55 },
      { transform: "none" },
    ],
    { delay: landed - 60, duration: 520, easing: "cubic-bezier(.2, .8, .3, 1)" },
  );
  for (const [wing, side] of [
    [left, 1],
    [right, -1],
  ])
    play(wing, [{ translate: `${side * 1.9}em 0`, opacity: 0 }, { translate: `${side * -0.25}em 0`, opacity: 1, offset: 0.7 }, {}], {
      delay: landed + 60,
      duration: 460,
      easing: "ease-out",
    });
  const buttons = [...document.querySelectorAll(".actions > :not([hidden])")];
  buttons.forEach((button, i) =>
    play(
      button,
      [
        { translate: "0 110px", opacity: 0 },
        { translate: "0 -9px", opacity: 1, offset: 0.62 },
        { translate: "0 3px", offset: 0.82 },
        { translate: "0 0" },
      ],
      { delay: landed - 90 + i * 95, duration: 480, easing: "cubic-bezier(.2, .8, .3, 1)" },
    ),
  );
  play(document.querySelector("#tools"), [{ opacity: 0 }, { opacity: 1 }], { delay: landed + 200, duration: 500 });
  // The jets cross behind the finished title.
  play(document.body, [{}, {}], { duration: landed + 120 }).finished.then(() => {
    risen = true;
    scene.settle();
    if (!fast) scene.flyby();
  });

  function finish() {
    if (fast) return;
    fast = true;
    for (const animation of curtain) animation.finish();
    scene.skipOpening();
    for (const type of ["keydown", "pointerdown"]) removeEventListener(type, finish, true);
  }
  for (const type of ["keydown", "pointerdown"]) addEventListener(type, finish, true);
  Promise.all(curtain.map((animation) => animation.finished)).then(() => {
    fast = true;
    for (const type of ["keydown", "pointerdown"]) removeEventListener(type, finish, true);
  });
}
