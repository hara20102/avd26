const restartPrompt = document.querySelector(".restart-prompt");

if (!restartPrompt) {
    throw new Error("Restart prompt is missing from the final page.");
}

function activateRestartPrompt() {
    restartPrompt.classList.add("is-active");
    restartPrompt.removeAttribute("tabindex");
}

if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    activateRestartPrompt();
} else {
    restartPrompt.addEventListener("animationend", function (event) {
        if (event.target === restartPrompt && event.animationName === "restart-prompt-fade-in") {
            activateRestartPrompt();
        }
    });
}
