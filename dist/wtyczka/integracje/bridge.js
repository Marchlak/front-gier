"use strict";
const startButton = document.querySelector("#start");
if (startButton) {
  document.documentElement.setAttribute("data-front-gier", "");
  chrome.runtime.sendMessage({type:"progress"}).then(status => {
    if (status?.inProgress) {
      const label = startButton.querySelector("#start-label") || startButton.firstChild;
      if (label) label.textContent = tekst("przycisk_kontynuuj") + (label.nodeType === Node.TEXT_NODE ? " " : "");
    }
  });
  startButton.addEventListener("click", async event => {
    if (!event.isTrusted) return;
    // The page's own fullscreen would end on the way to the first game. Hand it over to the window.
    const fullscreen = Boolean(document.fullscreenElement);
    if (fullscreen) await document.exitFullscreen();
    chrome.runtime.sendMessage({type:"start",fullscreen});
  });
}

document.querySelector("#archive-link")?.addEventListener("click", event => {
  if (event.isTrusted) {
    event.preventDefault();
    chrome.runtime.sendMessage({type:"openArchive"});
  }
});
