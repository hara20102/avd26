const loadingEllipsis = document.querySelector(".loading-ellipsis");
const progressTrack = document.querySelector(".progress-track");
const progressFill = document.querySelector(".progress-fill");
const progressValue = document.querySelector(".progress-value");

if (!loadingEllipsis || !progressTrack || !progressFill || !progressValue) {
    throw new Error("Progress elements are missing from the loading page.");
}

const progressDuration = 8750;
let elapsedProgress = 0;
let previousFrameTime = performance.now();
let pauseUntil = 0;
let nextPauseAt = 1750 + Math.random() * 1250;
let slowUntil = 0;
let nextSlowAt = 3500 + Math.random() * 2500;
let previousEllipsisUpdate = previousFrameTime;
let ellipsisCount = 1;
let displayedPercent = 0;

function updateLoadingScreen(frameTime) {
    const frameDuration = Math.min(frameTime - previousFrameTime, 100);
    previousFrameTime = frameTime;

    if (frameTime >= pauseUntil) {
        if (frameTime >= slowUntil && elapsedProgress >= nextSlowAt && elapsedProgress < progressDuration) {
            slowUntil = frameTime + 800 + Math.random() * 800;
            nextSlowAt = elapsedProgress + 3000 + Math.random() * 2000;
        }

        const progressSpeed = frameTime < slowUntil ? 0.45 : 1;
        elapsedProgress = Math.min(elapsedProgress + frameDuration * progressSpeed, progressDuration);

        if (frameTime >= slowUntil && elapsedProgress >= nextPauseAt && elapsedProgress < progressDuration) {
            pauseUntil = frameTime + 800 + Math.random() * 800;
            nextPauseAt = elapsedProgress + 1750 + Math.random() * 1500;
        }
    }

    if (frameTime - previousEllipsisUpdate >= 450) {
        ellipsisCount = ellipsisCount % 3 + 1;
        loadingEllipsis.textContent = ".".repeat(ellipsisCount);
        previousEllipsisUpdate = frameTime;
    }

    const progressPercent = elapsedProgress / progressDuration * 100;
    const currentPercent = Math.floor(progressPercent);

    if (currentPercent !== displayedPercent) {
        displayedPercent = currentPercent;
        progressValue.textContent = `${currentPercent}%`;
        progressTrack.setAttribute("aria-valuenow", String(currentPercent));
    }

    progressFill.style.clipPath = `inset(0 ${100 - progressPercent}% 0 0 round 999px)`;

    if (elapsedProgress < progressDuration) {
        requestAnimationFrame(updateLoadingScreen);
        return;
    }

    window.setTimeout(function () {
        window.location.href = "./result.html";
    }, 500);
}

requestAnimationFrame(updateLoadingScreen);