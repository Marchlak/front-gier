"use strict";
const game=Number(new URLSearchParams(location.search).get("gra"));
if (Number.isInteger(game) && game>=1 && game<=20) {
  document.querySelector(".nav-link").href="index.html?test=1#"+game;
}
