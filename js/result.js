const resultScreen = document.querySelector(".result-screen");

if (!resultScreen) {
    throw new Error("Result screen is missing from the result page.");
}

const revealPrompt = resultScreen.querySelector(".reveal-prompt");
if (!revealPrompt) {
    throw new Error("Reveal prompt is missing from the result page.");
}

const availableImageFileNames = Array.from({ length: 42 }, function (_, index) {
    return `img-${String(index + 5).padStart(2, "0")}.svg`;
});
for (let index = availableImageFileNames.length - 1; index > 0; index--) {
    const randomIndex = Math.floor(Math.random() * (index + 1));
    const currentFileName = availableImageFileNames[index];
    availableImageFileNames[index] = availableImageFileNames[randomIndex];
    availableImageFileNames[randomIndex] = currentFileName;
}

const imageFileNames = availableImageFileNames.slice(0, Math.max(0, availableImageFileNames.length - 10));
const resultImages = imageFileNames.map(function (fileName, index) {
    const image = document.createElement("img");
    image.className = "result-image";
    image.style.zIndex = String(index + 1);
    image.src = `./img/${fileName}`;
    image.alt = `王橙組成圖片 ${fileName.slice(4, 6)}`;
    image.addEventListener("load", positionImages);
    image.addEventListener("error", function () {
        throw new Error(`Unable to load image: ${fileName}`);
    });
    resultScreen.append(image);
    return image;
});

const revealBatchSizes = [6, 6, 6, 7, 7];
const removalBatchSizes = [10, 11, 11];
let layoutReady = false;
let queuedRevealClick = false;
let revealedImageCount = 0;
let revealStep = 0;
let batchRevealInProgress = false;
let removedImageCount = 0;
let removalStep = 0;
let postRevealStage = "revealing";

function revealNextBatch() {
    if (!layoutReady) {
        queuedRevealClick = true;
        return;
    }

    if (batchRevealInProgress) {
        return;
    }

    if (revealStep < revealBatchSizes.length) {
        const batchEndIndex = Math.min(
            revealedImageCount + revealBatchSizes[revealStep],
            resultImages.length
        );
        revealPrompt.hidden = true;
        batchRevealInProgress = true;
        resultScreen.setAttribute("aria-label", `正在顯示第 ${revealStep + 1} 批圖片`);

        function revealImageAtIndex(index) {
            resultImages[index].classList.add("is-visible");
            revealedImageCount = index + 1;

            if (revealedImageCount < batchEndIndex) {
                window.setTimeout(function () {
                    revealImageAtIndex(index + 1);
                }, 500);
                return;
            }

            revealStep++;

            if (revealedImageCount === resultImages.length) {
                batchRevealInProgress = false;
                postRevealStage = "waiting-for-prompt";
                resultScreen.setAttribute("aria-label", "所有圖片已顯示");
                window.setTimeout(function () {
                    if (postRevealStage !== "waiting-for-prompt") {
                        return;
                    }

                    revealPrompt.hidden = false;
                    postRevealStage = "ready-to-drop";
                    resultScreen.setAttribute("aria-label", "所有圖片已顯示，請點擊");
                }, 3000);
                return;
            }

            resultScreen.setAttribute("aria-label", `已顯示 ${revealedImageCount} 張圖片，稍候顯示點擊提示`);
            window.setTimeout(function () {
                batchRevealInProgress = false;
                revealPrompt.hidden = false;
                resultScreen.setAttribute(
                    "aria-label",
                    `已顯示 ${revealedImageCount} 張圖片，點擊或按 Enter 顯示下一批`
                );
            }, 1000);
        }

        revealImageAtIndex(revealedImageCount);
        return;
    }

    if (postRevealStage === "ready-to-drop") {
        beginImageDrop();
    } else if (postRevealStage === "ready-to-remove") {
        removeNextImageBatch();
    }
}

function beginImageDrop() {
    postRevealStage = "dropping";
    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    revealPrompt.hidden = true;
    resultScreen.setAttribute("aria-label", "圖片每次兩張落下中");

    resultImages.forEach(function (image) {
        image.classList.add("is-falling");
        const fallAngle = prefersReducedMotion || Math.random() >= 0.5
            ? 0
            : Math.random() * 40 - 20;
        image.dataset.fallAngle = `${fallAngle}deg`;
    });

    window.requestAnimationFrame(function () {
        moveImagesToBottom(prefersReducedMotion);
    });
}

function moveImagesToBottom(prefersReducedMotion) {
    const screenTop = resultScreen.getBoundingClientRect().top;
    const bottomEdge = window.innerHeight - screenTop;
    const lowerThirdTop = window.innerHeight * 2 / 3 - screenTop;
    const dropInterval = prefersReducedMotion ? 0 : 50;
    const dropDuration = prefersReducedMotion ? 0 : 350;
    const dropOrder = resultImages.slice();
    let dropIndex = 0;

    function finishDrop() {
        if (postRevealStage !== "dropping") {
            return;
        }

        postRevealStage = "ready-to-remove";
        revealPrompt.hidden = false;
        resultScreen.setAttribute("aria-label", "圖片已隨機散佈於畫面下方三分之一，點擊以移除圖片");
    }

    function dropNextPair() {
        const pairEndIndex = Math.min(dropIndex + 2, dropOrder.length);

        while (dropIndex < pairEndIndex) {
            const image = dropOrder[dropIndex];
            const currentTop = parseFloat(image.style.top);
            const imageHeight = image.offsetHeight;
            const bottomAlignedTop = Math.max(0, bottomEdge - imageHeight);
            const lowestRandomTop = Math.max(currentTop, lowerThirdTop - imageHeight / 2);
            const highestRandomTop = Math.max(lowestRandomTop, bottomAlignedTop);
            const targetTop = lowestRandomTop + Math.random() * (highestRandomTop - lowestRandomTop);

            image.style.top = `${targetTop}px`;
            image.style.transform = `rotate(${image.dataset.fallAngle})`;

            dropIndex++;
        }

        if (dropIndex < dropOrder.length) {
            window.setTimeout(dropNextPair, dropInterval);
            return;
        }

        window.setTimeout(finishDrop, dropDuration);
    }

    dropNextPair();
}

function removeNextImageBatch() {
    const nextRemovedImageCount = Math.min(
        removedImageCount + removalBatchSizes[removalStep],
        resultImages.length
    );
    const removalCount = nextRemovedImageCount - removedImageCount;
    const imagesToRemove = resultImages
        .filter(function (image) {
            return image.classList.contains("is-visible");
        })
        .map(function (image) {
            return {
                image: image,
                bounds: image.getBoundingClientRect(),
                zIndex: Number(image.style.zIndex)
            };
        })
        .sort(function (first, second) {
            return first.bounds.top - second.bounds.top
                || second.zIndex - first.zIndex
                || first.bounds.left - second.bounds.left;
        })
        .slice(0, removalCount)
        .map(function (entry) {
            return entry.image;
        });

    if (imagesToRemove.length !== removalCount) {
        throw new Error("Unable to find enough visible images to remove.");
    }

    postRevealStage = "removing";
    revealPrompt.hidden = true;
    resultScreen.setAttribute("aria-label", "圖片正由上方至下方、上層優先依序消失");

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const removalDuration = prefersReducedMotion ? 0 : 250;
    let imageIndex = 0;

    function removeNextImage() {
        const image = imagesToRemove[imageIndex];
        image.classList.add("is-removing");

        window.setTimeout(function () {
            image.classList.remove("is-visible", "is-removing");
            imageIndex++;

            if (imageIndex < imagesToRemove.length) {
                removeNextImage();
                return;
            }

            removedImageCount = nextRemovedImageCount;
            removalStep++;

            if (removedImageCount === resultImages.length) {
                postRevealStage = "finished";
                resultScreen.setAttribute("aria-label", "所有圖片已移除");
                window.setTimeout(function () {
                    window.location.href = "./final.html";
                }, 1500);
                return;
            }

            postRevealStage = "ready-to-remove";
            revealPrompt.hidden = false;
            resultScreen.setAttribute(
                "aria-label",
                `已移除 ${removedImageCount} 張圖片，點擊繼續移除`
            );
        }, removalDuration);
    }

    removeNextImage();
}

resultScreen.addEventListener("click", revealNextBatch);
resultScreen.addEventListener("keydown", function (event) {
    if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        revealNextBatch();
    }
});

function positionImages() {
    if (resultImages.some(function (image) { return !image.naturalWidth; })) {
        return;
    }

    const screenWidth = resultScreen.clientWidth;
    const screenHeight = resultScreen.clientHeight;
    const screenTop = resultScreen.getBoundingClientRect().top;
    const visibleTop = -screenTop;
    const visibleBottom = window.innerHeight - screenTop;
    const placementOrder = resultImages.slice();

    for (let index = placementOrder.length - 1; index > 0; index--) {
        const randomIndex = Math.floor(Math.random() * (index + 1));
        const currentImage = placementOrder[index];
        placementOrder[index] = placementOrder[randomIndex];
        placementOrder[randomIndex] = currentImage;
    }

    const imageLayouts = placementOrder.map(function (image) {
        const aspectRatio = image.naturalWidth / image.naturalHeight;
        const maximumHeight = Math.min(
            420 / aspectRatio,
            screenWidth * 0.75 / aspectRatio,
            screenHeight
        );
        return {
            image: image,
            aspectRatio: aspectRatio,
            maximumHeight: maximumHeight
        };
    });
    const globalMaximumHeight = Math.min.apply(null, imageLayouts.map(function (layout) {
        return layout.maximumHeight;
    }));
    const minimumHeight = globalMaximumHeight * 0.75;
    const viewportWidth = window.innerWidth;
    const deviceScale = viewportWidth <= 767 ? 0.7 : viewportWidth <= 1024 ? 0.8 : 1;
    const imageScale = 0.8 * Math.min(3, Math.max(2, 2 + (screenWidth - 320) / 960)) * deviceScale;
    const placedBounds = [];

    imageLayouts.forEach(function (layout) {
        const image = layout.image;
        const aspectRatio = layout.aspectRatio;
        const imageHeight = minimumHeight + Math.random() * (globalMaximumHeight - minimumHeight);
        const displayedHeight = imageHeight * imageScale;
        const imageWidth = displayedHeight * aspectRatio;
        const minimumCenterX = imageWidth > screenWidth ? screenWidth / 2 : imageWidth / 2;
        const maximumCenterX = imageWidth > screenWidth ? screenWidth / 2 : screenWidth - imageWidth / 2;
        const visibleCenterY = (visibleTop + visibleBottom) / 2;
        const minimumCenterY = displayedHeight > window.innerHeight
            ? visibleCenterY
            : visibleTop + displayedHeight / 2;
        const maximumCenterY = displayedHeight > window.innerHeight
            ? visibleCenterY
            : visibleBottom - displayedHeight / 2;
        let bestPlacement;
        let bestOverlapRatio = Infinity;
        let bestDistance = -1;

        for (let attempt = 0; attempt < 240; attempt++) {
            const candidateCenter = {
                x: minimumCenterX + Math.random() * (maximumCenterX - minimumCenterX),
                y: minimumCenterY + Math.random() * (maximumCenterY - minimumCenterY)
            };
            const candidateBounds = {
                left: Math.max(0, candidateCenter.x - imageWidth / 2),
                right: Math.min(screenWidth, candidateCenter.x + imageWidth / 2),
                top: Math.max(visibleTop, candidateCenter.y - displayedHeight / 2),
                bottom: Math.min(visibleBottom, candidateCenter.y + displayedHeight / 2)
            };
            const visibleArea = (candidateBounds.right - candidateBounds.left) * (candidateBounds.bottom - candidateBounds.top);
            let totalOverlap = 0;
            let nearestDistance = Infinity;

            placedBounds.forEach(function (otherBounds) {
                const overlapWidth = Math.max(0, Math.min(candidateBounds.right, otherBounds.right) - Math.max(candidateBounds.left, otherBounds.left));
                const overlapHeight = Math.max(0, Math.min(candidateBounds.bottom, otherBounds.bottom) - Math.max(candidateBounds.top, otherBounds.top));
                totalOverlap += overlapWidth * overlapHeight;
                const distanceX = candidateCenter.x - otherBounds.centerX;
                const distanceY = candidateCenter.y - otherBounds.centerY;
                nearestDistance = Math.min(nearestDistance, distanceX * distanceX + distanceY * distanceY);
            });

            const overlapRatio = totalOverlap / visibleArea;

            if (overlapRatio < bestOverlapRatio || (overlapRatio === bestOverlapRatio && nearestDistance > bestDistance)) {
                bestPlacement = {
                    center: candidateCenter,
                    bounds: {
                        left: candidateBounds.left,
                        right: candidateBounds.right,
                        top: candidateBounds.top,
                        bottom: candidateBounds.bottom,
                        centerX: candidateCenter.x,
                        centerY: candidateCenter.y
                    }
                };
                bestOverlapRatio = overlapRatio;
                bestDistance = nearestDistance;
            }
        }

        placedBounds.push(bestPlacement.bounds);

        image.style.width = `${imageWidth}px`;
        image.style.left = `${bestPlacement.center.x - imageWidth / 2}px`;
        image.style.top = `${bestPlacement.center.y - displayedHeight / 2}px`;
        image.style.transform = "rotate(0deg)";
    });

    layoutReady = true;
    if (queuedRevealClick) {
        queuedRevealClick = false;
        revealNextBatch();
    }
}

let resizeTimeout;

window.addEventListener("resize", function () {
    window.clearTimeout(resizeTimeout);
    resizeTimeout = window.setTimeout(function () {
        if (postRevealStage === "dropping" || postRevealStage === "ready-to-remove") {
            return;
        }

        if (postRevealStage !== "finished") {
            positionImages();
        }
    }, 150);
});
