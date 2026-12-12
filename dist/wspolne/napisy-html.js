"use strict";

for (const element of document.querySelectorAll("[data-tekst]")) {
  element.textContent = tekst(element.dataset.tekst, element.dataset);
}
for (const element of document.querySelectorAll("[data-aria-tekst]")) {
  element.setAttribute("aria-label", tekst(element.dataset.ariaTekst));
}
