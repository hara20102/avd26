const restartOptions = document.querySelector(".restart-options");

if (!restartOptions) {
    throw new Error("Restart options are missing from the final page.");
}

function activateRestartOptions() {
    restartOptions.classList.add("is-active");
    restartOptions.querySelectorAll("a").forEach(function (option) {
        option.removeAttribute("tabindex");
    });
}

restartOptions.addEventListener("animationend", function (event) {
    if (event.target === restartOptions && event.animationName === "restart-prompt-fade-in") {
        activateRestartOptions();
    }
});
