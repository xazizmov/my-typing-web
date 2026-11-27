
const wordList = [
    "about", "after", "again", "always", "animal",
    "another", "answer", "around", "because", "before",
    "begin", "better", "between", "black", "change",
    "children", "computer", "different", "during", "early",
    "earth", "enough", "every", "example", "family",
    "father", "follow", "found", "friend", "great",
    "green", "group", "happen", "health", "important",
    "inside", "keyboard", "language", "learn", "letter",
    "little", "machine", "making", "moment", "money",
    "morning", "mother", "music", "number", "people",
    "picture", "place", "point", "power", "problem",
    "program", "question", "quick", "really", "right",
    "school", "second", "simple", "something", "sound",
    "special", "start", "still", "story", "system",
    "technology", "together", "today", "under", "water",
    "website", "window", "without", "wonder", "world",
    "write", "young", "beautiful", "design", "development",
    "future", "internet", "javascript", "creative", "success"
];

let wordCount = 10;
let words = [];
let typedWords = [];
let currentWord = 0;
let testMode = "words";
let started = false;
let finished = false;
let startTime = 0;
let timerInterval = null;
let remainingTime = 0;
let punctuation = false;
let numbers = false;
let statsHistory = [];
let lastSampleSecond = 0;
let lastSampleStats = { correct: 0, raw: 0, errors: 0 };
let currentTypingWpm = 0;
let bestWpm = Number(localStorage.getItem("marsTypeBestWpm")) || 0;
let totalCorrectChars = Number(localStorage.getItem("marsTypeCorrectChars")) || 0;
const savedLevelPoints = localStorage.getItem("marsTypeLevelPoints");
let totalLevelPoints = savedLevelPoints === null
    ? Math.floor(totalCorrectChars / 50)
    : Math.max(0, Number(savedLevelPoints) || 0);
const planetClassNames = [
    "",
    "planet-mercury",
    "planet-venus",
    "planet-earth",
    "planet-jupiter",
    "planet-saturn",
    "planet-uranus",
    "planet-neptune",
    "planet-pluto"
];
const savedPlanetStage = localStorage.getItem("marsTypePlanetStageV2");
const legacyPlanetStage = localStorage.getItem("marsTypePlanetStage");
const legacyPlanetStageMap = [0, 3, 4, 5, 6, 7];
let planetStage;

if (savedPlanetStage !== null) {
    planetStage = Math.min(Math.max(Number(savedPlanetStage) || 0, 0), planetClassNames.length - 1);
} else if (legacyPlanetStage !== null) {
    const oldStage = Math.min(Math.max(Number(legacyPlanetStage) || 0, 0), legacyPlanetStageMap.length - 1);
    planetStage = legacyPlanetStageMap[oldStage];
} else {
    planetStage = 6;
}

localStorage.setItem("marsTypePlanetStageV2", String(planetStage));
let lastRenderedWord = -1;
let planetAdvanceTimeout = null;
let selectedPremiumPlan = "";

const ambientMusicProfiles = {
    orbs: [[110, 164.81, 220], [98, 146.83, 196], [123.47, 185, 246.94]],
    mesh: [[130.81, 164.81, 196], [146.83, 185, 220], [110, 164.81, 220]],
    grid: [[55, 82.41, 110], [65.41, 98, 130.81], [58.27, 87.31, 116.54]],
    starfield: [[73.42, 110, 146.83], [82.41, 123.47, 164.81], [65.41, 98, 130.81]],
    dots: [[174.61, 220, 261.63], [196, 246.94, 293.66], [164.81, 207.65, 246.94]],
    nature: [[146.83, 196, 246.94], [130.81, 174.61, 220], [164.81, 220, 261.63]],
    planets: [[82.41, 123.47, 164.81], [73.42, 110, 146.83], [98, 146.83, 196]],
    solid: [[130.81, 164.81, 196], [110, 146.83, 174.61], [123.47, 155.56, 185]]
};

let ambientAudioContext = null;
let ambientVoices = [];
let ambientChordTimer = null;
let ambientMusicEnabled = false;
let ambientChordIndex = 0;

const appearanceLabels = {
    orbs: "Meteor Collision",
    mesh: "Solar Radiance",
    grid: "Haunted Forest",
    starfield: "Rainfall",
    dots: "Snowfall",
    solid: "Phantom Presence",
    nature: "Nature Flight",
    planets: "Orbital Planets"
};

const themeLabels = {
    cyberpunk: "Cyberpunk",
    synthwave: "Synthwave",
    dracula: "Dracula",
    monokai: "Monokai",
    neon: "Neon Midnight",
    sunset: "Sunset Glow",
    emerald: "Emerald Forest",
    pastel: "Pastel Dream",
    retro: "Retro Arcade",
    minimal: "Minimalist Light",
    "deep-space": "Deep Space"
};

function applyAppearance() {
    const savedBackground = localStorage.getItem("speedTypeBackground") || "starfield";
    const savedTheme = localStorage.getItem("speedTypeTheme") || "deep-space";
    document.body.dataset.background = savedBackground;
    document.body.dataset.theme = savedTheme;
    document.getElementById("backgroundLabel").textContent = appearanceLabels[savedBackground] || "Starfield";
    document.getElementById("themeLabel").textContent = themeLabels[savedTheme] || "Deep Space";
    updateAmbientMusic(savedBackground);

    document.querySelectorAll(".appearance-popover [data-background]").forEach(button => {
        button.classList.toggle("selected", button.dataset.background === savedBackground);
    });
    document.querySelectorAll(".appearance-popover [data-theme]").forEach(button => {
        button.classList.toggle("selected", button.dataset.theme === savedTheme);
    });
}

function updateAmbientMusic(background) {
    if (!ambientAudioContext || !ambientMusicEnabled) return;

    const chords = ambientMusicProfiles[background] || ambientMusicProfiles.solid;
    const chord = chords[ambientChordIndex % chords.length];
    const changeAt = ambientAudioContext.currentTime;

    ambientVoices.forEach((voice, index) => {
        voice.frequency.setTargetAtTime(chord[index], changeAt, 2.2);
    });
}

applyAppearance();

const wordsElement = document.getElementById("words");
const appElement = document.getElementById("app");
const finalResultsElement = document.getElementById("finalResults");
const chartElement = document.getElementById("speedChart");
const marsElement = document.getElementById("mars");
const meteorElement = document.getElementById("meteor");
const homeButton = document.getElementById("homeButton");
const returnHomeButton = document.getElementById("returnHomeButton");
const typingBubblesElement = document.getElementById("typingBubbles");
const levelDialog = document.getElementById("levelDialog");
const levelCurrent = document.getElementById("levelCurrent");
const levelPointText = document.getElementById("levelPointText");
const levelProgress = document.getElementById("levelProgress");
const levelProgressFill = document.getElementById("levelProgressFill");
const premiumDialog = document.getElementById("premiumDialog");
const phoneInput = document.getElementById("phoneNumber");
const premiumContinueButton = document.getElementById("premiumContinue");
const premiumMessage = document.getElementById("premiumMessage");
const accountButton = document.getElementById("accountButton");
const loginDialog = document.getElementById("loginDialog");
const accountsDialog = document.getElementById("accountsDialog");
const loginForm = document.getElementById("loginForm");
const loginEmail = document.getElementById("loginEmail");
const loginPassword = document.getElementById("loginPassword");
const loginMessage = document.getElementById("loginMessage");

function updateLevelLabel() {
    const level = Math.floor(totalLevelPoints / 5) + 1;
    const pointsToNextLevel = totalLevelPoints % 5;

    homeButton.textContent = `Asosiy · LVL ${level}`;
    levelCurrent.textContent = `LVL ${level}`;
    levelPointText.textContent = `${pointsToNextLevel} / 5 ball`;
    levelProgress.setAttribute("aria-valuenow", String(pointsToNextLevel));
    levelProgressFill.style.width = `${pointsToNextLevel * 20}%`;
}

function saveTypingProgress() {
    const correctChars = getTypingStats().correct;

    if (correctChars > 0) {
        const previousTypingPoints = Math.floor(totalCorrectChars / 50);
        totalCorrectChars += correctChars;
        localStorage.setItem("marsTypeCorrectChars", String(totalCorrectChars));
        const earnedPoints = Math.floor(totalCorrectChars / 50) - previousTypingPoints;

        if (earnedPoints > 0) {
            totalLevelPoints += earnedPoints;
            localStorage.setItem("marsTypeLevelPoints", String(totalLevelPoints));
        }
    }

    updateLevelLabel();
}

function updatePremiumContinueState() {
    const phoneDigits = phoneInput.value.replace(/\D/g, "");
    premiumContinueButton.disabled = !selectedPremiumPlan || phoneDigits.length < 9;
}

function resetPremiumForm() {
    selectedPremiumPlan = "";
    phoneInput.value = "";
    document.querySelectorAll(".plan-option").forEach(option => {
        option.classList.remove("selected");
        option.setAttribute("aria-pressed", "false");
    });
    updatePremiumContinueState();
}

updateLevelLabel();
if (savedLevelPoints === null) {
    localStorage.setItem("marsTypeLevelPoints", String(totalLevelPoints));
}

function initSpaceBackground() {
    const canvas = document.getElementById("spaceBackground");
    const context = canvas.getContext("2d");
    const stars = Array.from({ length: 150 }, () => ({
        x: Math.random(),
        y: Math.random(),
        size: Math.random() * 1.5 + 0.35,
        speed: Math.random() * 0.00005 + 0.000015,
        phase: Math.random() * Math.PI * 2,
        color: Math.random() > 0.9 ? "#83baff" : "#ffffff"
    }));
    let width = 0;
    let height = 0;
    let previousFrame = 0;

    function resizeCanvas() {
        const ratio = Math.min(window.devicePixelRatio || 1, 2);
        width = window.innerWidth;
        height = window.innerHeight;
        canvas.width = Math.round(width * ratio);
        canvas.height = Math.round(height * ratio);
        context.setTransform(ratio, 0, 0, ratio, 0, 0);
    }

    function animate(timestamp) {
        const delta = previousFrame ? Math.min(timestamp - previousFrame, 50) : 16;
        previousFrame = timestamp;
        context.clearRect(0, 0, width, height);

        stars.forEach(star => {
            star.y += star.speed * delta * (1 + Math.min(currentTypingWpm, 180) / 90);
            if (star.y > 1) {
                star.y = 0;
                star.x = Math.random();
            }

            const twinkle = 0.35 + (Math.sin(timestamp * 0.0015 + star.phase) + 1) * 0.3;
            const x = star.x * width;
            const y = star.y * height;
            context.globalAlpha = twinkle;
            context.fillStyle = star.color;
            context.beginPath();
            context.arc(x, y, star.size, 0, Math.PI * 2);
            context.fill();

            if (currentTypingWpm > 80 && star.speed > 0.00005) {
                context.globalAlpha = twinkle * 0.3;
                context.fillRect(x, y - 10, 1, 10);
            }
        });

        context.globalAlpha = 1;
        window.requestAnimationFrame(animate);
    }

    resizeCanvas();
    window.addEventListener("resize", resizeCanvas);
    window.requestAnimationFrame(animate);
}

function updateMars(speed) {
    if (!marsElement || marsElement.classList.contains("exploding")) return;

    const scale = Math.min(1.55, 1 + Math.max(speed, 0) / 450);
    marsElement.style.setProperty("--mars-scale", scale.toFixed(2));
    marsElement.style.setProperty("--explosion-duration", `${Math.max(0.8, 1.8 - speed / 180)}s`);
}

function launchMeteor(speed) {
    meteorElement.classList.remove("flying");
    meteorElement.style.setProperty("--meteor-duration", `${Math.max(0.35, 1.1 - speed / 500)}s`);
    void meteorElement.offsetWidth;
    meteorElement.classList.add("flying");
}

function applyPlanetStage(stage) {
    marsElement.classList.remove(...planetClassNames.filter(Boolean));
    if (planetClassNames[stage]) marsElement.classList.add(planetClassNames[stage]);
}

function updateWpmRecord(wpm) {
    if (wpm <= bestWpm) return;

    bestWpm = wpm;
    localStorage.setItem("marsTypeBestWpm", String(bestWpm));
    document.getElementById("bestRecord").textContent = `BEST ${bestWpm}`;
    totalLevelPoints++;
    localStorage.setItem("marsTypeLevelPoints", String(totalLevelPoints));
    updateLevelLabel();
}

function advancePlanetAfterExplosion() {
    planetStage = (planetStage + 1) % planetClassNames.length;
    localStorage.setItem("marsTypePlanetStageV2", String(planetStage));

    const animationSeconds = parseFloat(getComputedStyle(marsElement).animationDuration) || 1;
    planetAdvanceTimeout = window.setTimeout(() => {
        applyPlanetStage(planetStage);
        marsElement.classList.remove("exploding");
        updateMars(currentTypingWpm);
        planetAdvanceTimeout = null;
    }, animationSeconds * 1000);
}

initSpaceBackground();
applyPlanetStage(planetStage);
document.getElementById("bestRecord").textContent = `BEST ${bestWpm}`;

function generateWords() {

    words = [];
    const initialWordCount = testMode === "time" ? Math.max(wordCount, 100) : wordCount;

    for (let i = 0; i < initialWordCount; i++) {
        let word = wordList[
            Math.floor(Math.random() * wordList.length)
        ];

        if (punctuation && Math.random() > 0.7) {
            word += [".", ",", "?", "!"][
                Math.floor(Math.random() * 4)
            ];
        }

        if (numbers && Math.random() > 0.7) {
            word += Math.floor(Math.random() * 100);
        }

        words.push(word);
    }

    typedWords = Array(words.length).fill("");
    currentWord = 0;

    renderWords();
}

function addMoreWords() {
    for (let i = 0; i < 50; i++) {
        let word = wordList[Math.floor(Math.random() * wordList.length)];

        if (punctuation && Math.random() > 0.7) {
            word += [".", ",", "?", "!"][Math.floor(Math.random() * 4)];
        }

        if (numbers && Math.random() > 0.7) {
            word += Math.floor(Math.random() * 100);
        }

        words.push(word);
        typedWords.push("");
    }
}

function renderWords() {

    wordsElement.innerHTML = "";

    words.forEach((word, index) => {

        const wordElement = document.createElement("span");
        wordElement.className = "word";

        if (index === currentWord) {
            wordElement.classList.add("current-word");
        }

        for (let i = 0; i < word.length; i++) {

            const letter = document.createElement("span");
            letter.className = "letter";
            letter.textContent = word[i];

            const typed = typedWords[index];

            if (i < typed.length) {
                letter.classList.add(
                    typed[i] === word[i] ? "correct" : "incorrect"
                );
            }

            if (
                index === currentWord &&
                i === typed.length
            ) {
                letter.classList.add("current");
            }

            wordElement.appendChild(letter);
        }

        wordsElement.appendChild(wordElement);
    });

    const activeWord = wordsElement.querySelector(".current-word");
    if (activeWord && currentWord !== lastRenderedWord) {
        const wordTop = activeWord.offsetTop - wordsElement.offsetTop;
        const wordBottom = wordTop + activeWord.offsetHeight;

        if (wordBottom > wordsElement.scrollTop + wordsElement.clientHeight) {
            wordsElement.scrollTo({ top: wordTop, behavior: "smooth" });
        } else if (wordTop < wordsElement.scrollTop) {
            wordsElement.scrollTo({ top: wordTop, behavior: "smooth" });
        }

        lastRenderedWord = currentWord;
    }
}

function spawnTypingBubbles(wordIndex, letterIndex, isCorrect) {
    const wordElement = wordsElement.children[wordIndex];
    if (!wordElement) return;

    const letterElement = wordElement.children[letterIndex];
    if (!letterElement) return;

    const letterBounds = letterElement.getBoundingClientRect();
    const layerBounds = typingBubblesElement.getBoundingClientRect();
    const colors = ["#76e5ff", "#b995ff", "#ffcb75", "#82f2c5"];

    for (let i = 0; i < 4; i++) {
        const bubble = document.createElement("span");
        bubble.className = "typing-bubble";
        bubble.style.left = `${letterBounds.left + letterBounds.width / 2 - layerBounds.left}px`;
        bubble.style.top = `${letterBounds.top - layerBounds.top}px`;
        bubble.style.setProperty(
            "--bubble-color",
            isCorrect ? colors[Math.floor(Math.random() * colors.length)] : "#ff7285"
        );
        bubble.style.setProperty("--bubble-size", `${7 + Math.random() * 8}px`);
        bubble.style.setProperty("--bubble-drift", `${Math.round((Math.random() - 0.5) * 54)}px`);
        bubble.addEventListener("animationend", () => bubble.remove(), { once: true });
        typingBubblesElement.appendChild(bubble);
    }
}

function focusTest() {

    if (finished) return;

    wordsElement.classList.add("focused");
    wordsElement.focus({ preventScroll: true });
}

function startTimer() {

    started = true;
    startTime = Date.now();
    remainingTime = wordCount;
    statsHistory = [];
    lastSampleSecond = 0;
    lastSampleStats = { correct: 0, raw: 0, errors: 0 };
    updateTimerDisplay();

    timerInterval = setInterval(() => {

        const elapsed = Math.floor((Date.now() - startTime) / 1000);

        if (testMode === "time") {
            remainingTime = Math.max(wordCount - elapsed, 0);
            updateTimerDisplay();

            if (remainingTime === 0) {
                finishTest();
                return;
            }
        } else {
            document.getElementById("timer").textContent = elapsed;
        }

        sampleStats(elapsed);
        updateStats();
    }, 200);
}

function updateTimerDisplay() {
    document.getElementById("timer").textContent =
        testMode === "time" ? remainingTime : Math.floor((Date.now() - startTime) / 1000);
    document.getElementById("timerLabel").textContent =
        testMode === "time" ? "REMAINING" : "SECONDS";
}

function updateStats() {

    const stats = getTypingStats();

    const accuracy = stats.total === 0
        ? 100
        : Math.round(stats.correct / stats.total * 100);

    const minutes = started
        ? Math.max((Date.now() - startTime) / 60000, 1 / 60)
        : 1;

    const wpm = Math.round(stats.correct / 5 / minutes);

    document.getElementById("accuracy").textContent =
        accuracy + "%";

    document.getElementById("wpm").textContent = wpm;
    currentTypingWpm = wpm;
    updateMars(wpm);
    updateRace(wpm);
}

function spawnCarSmoke(wpm) {
    const playerCar = document.getElementById("playerCar");
    const smokeLayer = document.getElementById("carSmokeLayer");
    if (!playerCar || !smokeLayer) return;

    const lane = playerCar.closest(".race-lane");
    if (!lane) return;

    const speed = Math.max(0, Math.min(wpm, 200));
    const particleCount = speed > 80 ? 3 : 2;
    const duration = Math.max(650, 1200 - speed * 2);
    const distance = Math.min(70, 28 + speed * 0.2);

    for (let i = 0; i < particleCount; i++) {
        const particle = document.createElement("span");
        particle.className = "race-smoke";
        particle.style.left = `${playerCar.offsetLeft + 14 + Math.random() * 8}px`;
        particle.style.top = `${playerCar.offsetTop + playerCar.offsetHeight * .72 + (Math.random() - .5) * 8}px`;
        particle.style.setProperty("--smoke-duration", `${duration + Math.random() * 180}ms`);
        particle.style.setProperty("--smoke-distance", `${distance + Math.random() * 12}px`);
        particle.style.setProperty("--smoke-size", `${12 + Math.random() * 10}px`);
        particle.addEventListener("animationend", () => particle.remove(), { once: true });
        smokeLayer.appendChild(particle);
    }
}

function updateRace(wpm = 0, resetPositions = false) {
    const playerCar = document.getElementById("playerCar");
    const rivalOneCar = document.getElementById("rivalOneCar");
    const rivalTwoCar = document.getElementById("rivalTwoCar");
    const raceResult = document.getElementById("raceResult");
    if (!playerCar || !rivalOneCar || !rivalTwoCar) return;

    const raceTrack = document.getElementById("raceTrack");
    const speed = Math.max(0, Math.min(wpm, 200));
    playerCar.style.setProperty("--race-motion-duration", `${Math.max(75, 380 - speed * 1.5)}ms`);
    playerCar.style.setProperty("--race-vibration-duration", `${Math.max(55, 160 - speed * 0.45)}ms`);
    playerCar.style.setProperty("--race-bounce-height", `${Math.min(4, 1 + speed / 50)}px`);

    const targetChars = words.join(" ").length || 1;
    const stats = getTypingStats();
    const playerProgress = finished
        ? 100
        : Math.min(100, (stats.correct / targetChars) * 100);

    const elapsedSeconds = started
        ? Math.max(0, (Date.now() - startTime) / 1000)
        : 0;
    const rivalOneProgress = Math.min(
        100,
        ((17 * 5 * elapsedSeconds) / 60 / targetChars) * 100
    );
    const rivalTwoProgress = Math.min(
        100,
        ((17 * 5 * elapsedSeconds) / 60 / targetChars) * 100
    );

    playerCar.style.left = `${2 + playerProgress * .84}%`;
    rivalOneCar.style.left = `${2 + rivalOneProgress * .84}%`;
    rivalTwoCar.style.left = `${2 + rivalTwoProgress * .84}%`;
    if (resetPositions) {
        raceTrack.classList.add("race-reset");
        requestAnimationFrame(() => raceTrack.classList.remove("race-reset"));
    }

    if (raceResult) {
        if (finished) {
            const finalWpm = wpm || currentTypingWpm;
            const rank = finalWpm > 17 ? 1 : 3;
            raceResult.textContent = `${rank}-o'rin`;
        } else if (started) {
            const playerPosition = playerProgress;
            const positions = [playerPosition, rivalOneProgress, rivalTwoProgress];
            const rank = positions
                .filter(position => position > playerPosition)
                .length + 1;
            raceResult.textContent = `${rank}-o'rinda`;
        } else {
            raceResult.textContent = "Yugurish!";
        }
    }
}

function getTypingStats() {
    let correct = 0;
    let incorrect = 0;
    let total = 0;

    typedWords.forEach((typed, index) => {
    for (let i = 0; i < typed.length; i++) {
        total++;
        if (typed[i] === words[index][i]) {
            correct++;
        } else {
            incorrect++;
        }
    }
    });

    return { correct, incorrect, total };
}

function sampleStats(elapsedSeconds) {
    if (elapsedSeconds <= lastSampleSecond) return;

    const current = getTypingStats();
    const intervalSeconds = elapsedSeconds - lastSampleSecond;
    const scale = 12 / intervalSeconds;
    const correctDelta = current.correct - lastSampleStats.correct;
    const rawDelta = current.total - lastSampleStats.raw;
    const errorDelta = current.incorrect - lastSampleStats.errors;

    statsHistory.push({
    second: elapsedSeconds,
    wpm: Math.round(correctDelta * scale),
    raw: Math.round(rawDelta * scale),
    burst: Math.round(correctDelta * scale),
    errors: errorDelta
    });

    lastSampleSecond = elapsedSeconds;
    lastSampleStats = {
    correct: current.correct,
    raw: current.total,
    errors: current.incorrect
    };
}

document.addEventListener("keydown", (e) => {

    const activeElement = document.activeElement;
    const isInputFocused = activeElement &&
        (activeElement.tagName === "INPUT" ||
         activeElement.tagName === "TEXTAREA" ||
         activeElement.isContentEditable);

    if (isInputFocused) return;

    if (e.key === "Tab") {
        e.preventDefault();

        if (e.shiftKey) return;

        return;
    }

    if (e.key === "Enter") {
        e.preventDefault();
        restartTest();
        return;
    }

    if (finished) return;

    if (e.ctrlKey || e.altKey || e.metaKey) return;

    if (e.key.length !== 1 && e.key !== "Backspace") return;

    e.preventDefault();

    focusTest();

    if (!started && e.key !== "Backspace" && e.key !== " ") {
        startTimer();
    }

    if (e.key === "Backspace") {

        if (typedWords[currentWord].length > 0) {
            typedWords[currentWord] =
                typedWords[currentWord].slice(0, -1);
        } else if (currentWord > 0) {
            currentWord--;
            typedWords[currentWord] = typedWords[currentWord].slice(0, -1);
        }

        renderWords();
        updateStats();
        return;
    }

    if (e.key === " ") {

        if (typedWords[currentWord].length === 0) return;

        if (testMode === "words" && currentWord === wordCount - 1) {
            finishTest();
        } else {
            currentWord++;
            if (testMode === "time" && currentWord >= words.length - 1) {
                addMoreWords();
            }
        }

        renderWords();
        updateStats();
        return;
    }

    let typedLetterIndex = -1;
    let typedLetterCorrect = true;

    if (typedWords[currentWord].length < words[currentWord].length) {
        typedLetterIndex = typedWords[currentWord].length;
        typedLetterCorrect = e.key === words[currentWord][typedLetterIndex];
        typedWords[currentWord] += e.key;
    }

    if (
        testMode === "words" &&
        currentWord === wordCount - 1 &&
        typedWords[currentWord].length === words[currentWord].length
    ) {
        finishTest();
    }

    renderWords();
    if (typedLetterIndex >= 0) {
        spawnTypingBubbles(currentWord, typedLetterIndex, typedLetterCorrect);
    }
    updateStats();
    if (typedLetterIndex >= 0) {
        spawnCarSmoke(currentTypingWpm);
    }
});

function finishTest() {

    if (finished) return;

    finished = true;

    clearInterval(timerInterval);
    saveTypingProgress();
    const elapsedSeconds = Math.max(1, Math.floor((Date.now() - startTime) / 1000));
    sampleStats(elapsedSeconds);

    if (testMode === "words") {
        document.getElementById("timer").textContent = elapsedSeconds;
    } else {
        document.getElementById("timer").textContent = "0";
    }

    updateStats();
    showFinalResults(elapsedSeconds);
    currentTypingWpm = Number(document.getElementById("finalWpm").textContent) || currentTypingWpm;
    updateRace(currentTypingWpm);
    marsElement.classList.add("exploding");
    launchMeteor(Number(document.getElementById("finalWpm").textContent));
    advancePlanetAfterExplosion();
}

function showFinalResults(elapsedSeconds) {
    const stats = getTypingStats();
    const minutes = Math.max((Date.now() - startTime) / 60000, 1 / 60);
    const wpm = Math.round(stats.correct / 5 / minutes);
    const raw = Math.round(stats.total / 5 / minutes);
    const accuracy = stats.total === 0 ? 100 : Math.round(stats.correct / stats.total * 100);
    const wordLimit = testMode === "words" ? wordCount : Math.max(currentWord + 1, 1);
    let missed = 0;

    for (let i = 0; i < wordLimit; i++) {
        missed += Math.max(words[i].length - typedWords[i].length, 0);
    }

    const sampleSpeeds = statsHistory.map(sample => sample.wpm).filter(speed => speed > 0);
    const averageSpeed = sampleSpeeds.length
        ? sampleSpeeds.reduce((sum, speed) => sum + speed, 0) / sampleSpeeds.length
        : 0;
    const variance = sampleSpeeds.length
        ? sampleSpeeds.reduce((sum, speed) => sum + Math.pow(speed - averageSpeed, 2), 0) / sampleSpeeds.length
        : 0;
    const consistency = averageSpeed
        ? Math.max(0, Math.round(100 - Math.sqrt(variance) / averageSpeed * 100))
        : 100;

    document.getElementById("finalWpm").textContent = wpm;
    document.getElementById("finalAccuracy").textContent = accuracy + "%";
    document.getElementById("finalRaw").textContent = raw;
    document.getElementById("finalCharacters").textContent =
        `${stats.correct}/${stats.incorrect}/0/${missed}`;
    document.getElementById("finalConsistency").textContent = consistency + "%";
    document.getElementById("finalTime").textContent = elapsedSeconds + "s";
    document.getElementById("finalTestType").textContent =
        `${testMode} ${wordCount}\nenglish`;
    updateWpmRecord(wpm);

    appElement.classList.add("test-complete");
    finalResultsElement.hidden = false;
    drawSpeedChart();
}

function drawSpeedChart() {
    const context = chartElement.getContext("2d");
    const bounds = chartElement.getBoundingClientRect();
    if (!context || bounds.width === 0) return;

    const ratio = window.devicePixelRatio || 1;
    chartElement.width = Math.round(bounds.width * ratio);
    chartElement.height = Math.round(bounds.height * ratio);
    context.setTransform(ratio, 0, 0, ratio, 0, 0);

    const width = bounds.width;
    const height = bounds.height;
    const padding = { top: 12, right: 34, bottom: 24, left: 36 };
    const plotWidth = width - padding.left - padding.right;
    const plotHeight = height - padding.top - padding.bottom;
    const maxSpeed = Math.max(40, Math.ceil(Math.max(...statsHistory.map(point => Math.max(point.wpm, point.raw, point.burst)), 0) / 20) * 20);
    const maxErrors = Math.max(4, ...statsHistory.map(point => point.errors));
    const points = statsHistory.length ? statsHistory : [{ second: 0, wpm: 0, raw: 0, burst: 0, errors: 0 }];
    const lastSecond = Math.max(points[points.length - 1].second, 1);
    const x = second => padding.left + (second - 1) / Math.max(lastSecond - 1, 1) * plotWidth;
    const y = speed => padding.top + plotHeight - speed / maxSpeed * plotHeight;

    context.clearRect(0, 0, width, height);
    context.font = "11px 'Roboto Mono', monospace";
    context.textBaseline = "middle";
    context.lineWidth = 1;

    for (let i = 0; i <= 4; i++) {
        const gridY = padding.top + plotHeight * i / 4;
        const label = Math.round(maxSpeed * (4 - i) / 4);
        context.strokeStyle = "rgba(25, 27, 29, .45)";
        context.beginPath();
        context.moveTo(padding.left, gridY);
        context.lineTo(width - padding.right, gridY);
        context.stroke();
        context.fillStyle = "#8994b6";
        context.textAlign = "right";
        context.fillText(label, padding.left - 8, gridY);
        context.textAlign = "left";
        context.fillText(Math.round(maxErrors * (4 - i) / 4), width - padding.right + 8, gridY);
    }

    for (let i = 0; i < points.length; i++) {
        const positionX = x(points[i].second);
        context.strokeStyle = "rgba(25, 27, 29, .25)";
        context.beginPath();
        context.moveTo(positionX, padding.top);
        context.lineTo(positionX, height - padding.bottom);
        context.stroke();
        context.fillStyle = "#646669";
        context.textAlign = "center";
        context.textBaseline = "top";
        context.fillText(points[i].second, positionX, height - padding.bottom + 5);
    }

    drawChartLine(context, points, "wpm", x, y, "#e2b714", false);
    drawChartLine(context, points, "raw", x, y, "#7be7ff", true);
    drawChartLine(context, points, "burst", x, y, "#c7a2ff", false);

    points.forEach(point => {
        if (point.errors === 0) return;
        const errorY = padding.top + plotHeight - point.errors / maxErrors * plotHeight;
        const errorX = x(point.second);
        context.strokeStyle = "#ca4754";
        context.lineWidth = 2;
        context.beginPath();
        context.moveTo(errorX - 3, errorY - 3);
        context.lineTo(errorX + 3, errorY + 3);
        context.moveTo(errorX + 3, errorY - 3);
        context.lineTo(errorX - 3, errorY + 3);
        context.stroke();
    });
}

function drawChartLine(context, points, key, x, y, color, dashed) {
    context.strokeStyle = color;
    context.lineWidth = key === "wpm" ? 2.5 : 2;
    context.setLineDash(dashed ? [7, 7] : []);
    context.beginPath();

    points.forEach((point, index) => {
        const pointX = x(point.second);
        const pointY = y(point[key]);
        if (index === 0) {
            context.moveTo(pointX, pointY);
        } else {
            const previous = points[index - 1];
            const previousX = x(previous.second);
            const previousY = y(previous[key]);
            const middleX = (previousX + pointX) / 2;
            context.quadraticCurveTo(middleX, previousY, pointX, pointY);
        }
    });

    context.stroke();
    context.setLineDash([]);
}

function restartTest() {

    clearInterval(timerInterval);
    if (planetAdvanceTimeout !== null) {
        clearTimeout(planetAdvanceTimeout);
        planetAdvanceTimeout = null;
        applyPlanetStage(planetStage);
    }

    started = false;
    finished = false;
    currentWord = 0;
    remainingTime = wordCount;
    updateLevelLabel();

    document.getElementById("wpm").textContent = "0";
    document.getElementById("accuracy").textContent = "100%";
    document.getElementById("timer").textContent =
        testMode === "time" ? wordCount : "0";
    document.getElementById("timerLabel").textContent =
        testMode === "time" ? "REMAINING" : "SECONDS";

    wordsElement.classList.remove("focused");
    wordsElement.scrollTop = 0;
    appElement.classList.remove("test-complete");
    finalResultsElement.hidden = true;
    marsElement.classList.remove("exploding");
    currentTypingWpm = 0;
    updateMars(0);

    generateWords();
    document.getElementById("carSmokeLayer").textContent = "";
    updateRace(0, true);
}

// WORD COUNT

document.querySelectorAll(".mode").forEach(button => {

    button.addEventListener("click", () => {

        document.querySelectorAll(".mode").forEach(b => {
            b.classList.remove("active");
        });

        button.classList.add("active");

        wordCount = Number(button.dataset.count);

        restartTest();
    });
});

document.getElementById("wordsMode").onclick = function() {
    testMode = "words";
    document.getElementById("wordsMode").classList.add("active");
    document.getElementById("timeMode").classList.remove("active");
    restartTest();
};


document.getElementById("timeMode").onclick = function() {
    testMode = "time";
    document.getElementById("timeMode").classList.add("active");
    document.getElementById("wordsMode").classList.remove("active");
    restartTest();
};

// PUNCTUATION

document.getElementById("punctuation").onclick = function() {

    punctuation = !punctuation;

    this.classList.toggle("active");

    restartTest();
};

// NUMBERS

document.getElementById("numbers").onclick = function() {

    numbers = !numbers;

    this.classList.toggle("active");

    restartTest();
};

// RESTART BUTTON

document.getElementById("restartBtn").onclick = restartTest;
document.getElementById("resultRestartBtn").onclick = restartTest;
homeButton.onclick = function() {
    restartTest();
    updateLevelLabel();
    levelDialog.showModal();
};
document.getElementById("levelClose").onclick = function() {
    levelDialog.close();
};
function returnToTyping() {
    restartTest();
    wordsElement.scrollIntoView({ behavior: "smooth", block: "center" });
    focusTest();
}
returnHomeButton.onclick = returnToTyping;
document.getElementById("levelUpButton").onclick = function() {
    levelDialog.close();
    returnToTyping();
};
levelDialog.addEventListener("click", event => {
    if (event.target === levelDialog) levelDialog.close();
});
document.getElementById("premiumButton").onclick = function() {
    resetPremiumForm();
    premiumMessage.textContent = "Tarifni tanlab, telefon raqamingizni kiriting.";
    premiumDialog.showModal();
    phoneInput.focus();
};
document.getElementById("premiumClose").onclick = function() {
    premiumDialog.close();
};
document.querySelectorAll(".plan-option").forEach(button => {
    button.addEventListener("click", () => {
        selectedPremiumPlan = button.dataset.plan;
        document.querySelectorAll(".plan-option").forEach(option => {
            const selected = option === button;
            option.classList.toggle("selected", selected);
            option.setAttribute("aria-pressed", String(selected));
        });
        updatePremiumContinueState();
    });
});
phoneInput.addEventListener("input", updatePremiumContinueState);
premiumContinueButton.onclick = function() {
    if (premiumContinueButton.disabled) return;

    const selectedName = selectedPremiumPlan === "yearly" ? "1 yillik" : "1 oylik";
    premiumMessage.textContent =
        `${selectedName} tarif tanlandi. To'lov tizimi ulanmagan, raqam yuborilmadi va xarid amalga oshmadi.`;
};
premiumDialog.addEventListener("click", event => {
    if (event.target === premiumDialog) premiumDialog.close();
});
premiumDialog.addEventListener("close", resetPremiumForm);
window.addEventListener("resize", () => {
    if (finished) drawSpeedChart();
});

const ADMIN_EMAIL = "admin@speedtype.uz";
const ADMIN_PASSWORD = "SpeedType2026";

function getLoginHistory() {
    try {
        return JSON.parse(localStorage.getItem("speedTypeLoginHistory") || "[]");
    } catch {
        return [];
    }
}

function saveLoginHistory(email) {
    const history = getLoginHistory();
    history.unshift({
        email,
        time: new Date().toLocaleString("uz-UZ")
    });
    localStorage.setItem(
        "speedTypeLoginHistory",
        JSON.stringify(history.slice(0, 10))
    );
}

function renderLoginHistory() {
    const historyElement = document.getElementById("loginHistory");
    const history = getLoginHistory();
    historyElement.innerHTML = history.length
        ? history.map(item =>
            `<div class="login-history-row">${item.email}<br>${item.time}</div>`
        ).join("")
        : `<div class="login-history-row">Hali kirishlar yo'q</div>`;
}

function openAccountsPanel() {
    if (localStorage.getItem("speedTypeAdminSession") === "active") {
        renderLoginHistory();
        accountsDialog.showModal();
    } else {
        loginMessage.textContent = "";
        loginDialog.showModal();
        loginEmail.focus();
    }
}

accountButton.onclick = openAccountsPanel;
document.getElementById("loginClose").onclick = () => loginDialog.close();
document.getElementById("accountsClose").onclick = () => accountsDialog.close();

loginForm.onsubmit = function(event) {
    event.preventDefault();
    loginMessage.textContent = "Tekshirilmoqda...";

    if (
        loginEmail.value.trim().toLowerCase() === ADMIN_EMAIL &&
        loginPassword.value === ADMIN_PASSWORD
    ) {
        localStorage.setItem("speedTypeAdminSession", "active");
        saveLoginHistory(ADMIN_EMAIL);
        loginDialog.close();
        loginForm.reset();
        renderLoginHistory();
        accountsDialog.showModal();
    } else {
        loginMessage.textContent = "Email yoki parol noto'g'ri.";
    }
};

document.getElementById("logoutButton").onclick = function() {
    localStorage.removeItem("speedTypeAdminSession");
    accountsDialog.close();
};

// APPEARANCE

document.querySelectorAll(".appearance-popover [data-background]").forEach(button => {
    button.addEventListener("click", async () => {
        const background = button.dataset.background;
        localStorage.setItem("speedTypeBackground", background);
        applyAppearance();
        document.getElementById("backgroundMenu").open = false;

        if (background === "solid") {
            try {
                await playPhantomScream();
                musicStatus.textContent = "Phantom Presence ovozi ijro etildi.";
            } catch (error) {
                musicStatus.textContent = `Ovoz ijro etilmadi: ${error.message}`;
            }
        } else {
            musicStatus.textContent = "";
        }

        updateMusicButton();
    });
});

document.querySelectorAll(".appearance-popover [data-theme]").forEach(button => {
    button.addEventListener("click", () => {
        const theme = button.dataset.theme;
        localStorage.setItem("speedTypeTheme", theme);
        applyAppearance();
        document.getElementById("themeMenu").open = false;
    });
});

document.querySelectorAll(".appearance-menu").forEach(menu => {
    menu.addEventListener("toggle", () => {
        if (!menu.open) return;
        document.querySelectorAll(".appearance-menu").forEach(other => {
            if (other !== menu) other.open = false;
        });
    });
});

const musicToggle = document.getElementById("musicToggle");
const musicStatus = document.getElementById("musicStatus");

function createAmbientMusic() {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
        throw new Error("Brauzeringiz audio sintezini qo'llab-quvvatlamaydi.");
    }

    ambientAudioContext = new AudioContextConstructor();
    const masterGain = ambientAudioContext.createGain();
    masterGain.gain.value = 0.12;
    masterGain.connect(ambientAudioContext.destination);

    const initialChord = ambientMusicProfiles[document.body.dataset.background] || ambientMusicProfiles.solid;
    ambientVoices = initialChord[0].map((frequency, index) => {
        const oscillator = ambientAudioContext.createOscillator();
        const voiceGain = ambientAudioContext.createGain();
        oscillator.type = "sine";
        oscillator.frequency.value = frequency;
        voiceGain.gain.value = index === 0 ? 0.24 : 0.16;
        oscillator.connect(voiceGain);
        voiceGain.connect(masterGain);
        oscillator.start();
        return {
            oscillator,
            frequency: oscillator.frequency
        };
    });
}

async function playPhantomScream() {
    const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
        throw new Error("Brauzeringiz audio sintezini qo'llab-quvvatlamaydi.");
    }

    const audioContext = new AudioContextConstructor();
    await audioContext.resume();

    const startAt = audioContext.currentTime;
    const shaper = audioContext.createWaveShaper();
    const formantMix = audioContext.createGain();
    const envelope = audioContext.createGain();
    const master = audioContext.createGain();
    const mainOscillator = audioContext.createOscillator();
    const overtoneOscillator = audioContext.createOscillator();
    const undertoneOscillator = audioContext.createOscillator();
    const mainVoice = audioContext.createGain();
    const overtoneVoice = audioContext.createGain();
    const undertoneVoice = audioContext.createGain();
    const undertoneFilter = audioContext.createBiquadFilter();
    const noiseSource = audioContext.createBufferSource();
    const noiseFilter = audioContext.createBiquadFilter();
    const noiseEnvelope = audioContext.createGain();
    const vibrato = audioContext.createOscillator();
    const vibratoDepth = audioContext.createGain();
    const tremolo = audioContext.createOscillator();
    const tremoloDepth = audioContext.createGain();
    const formants = [
        { frequency: 820, endFrequency: 960, gain: 0.48, q: 4.2 },
        { frequency: 1260, endFrequency: 1420, gain: 0.31, q: 3.2 },
        { frequency: 2580, endFrequency: 2820, gain: 0.12, q: 2.4 }
    ];
    const distortionCurve = new Float32Array(512);
    const noiseBuffer = audioContext.createBuffer(
        1,
        Math.ceil(audioContext.sampleRate * 2.4),
        audioContext.sampleRate
    );
    const noiseSamples = noiseBuffer.getChannelData(0);

    for (let index = 0; index < distortionCurve.length; index++) {
        const value = index / (distortionCurve.length - 1) * 2 - 1;
        distortionCurve[index] = Math.tanh(value * 2.8);
    }
    for (let index = 0; index < noiseSamples.length; index++) {
        noiseSamples[index] = Math.random() * 2 - 1;
    }

    shaper.curve = distortionCurve;
    shaper.oversample = "4x";
    master.gain.value = 0.42;
    formantMix.gain.value = 0.8;
    envelope.gain.setValueAtTime(0.001, startAt);
    envelope.gain.exponentialRampToValueAtTime(0.3, startAt + 0.1);
    envelope.gain.setValueAtTime(0.24, startAt + 0.45);
    envelope.gain.exponentialRampToValueAtTime(0.16, startAt + 1.55);
    envelope.gain.exponentialRampToValueAtTime(0.001, startAt + 2.35);

    mainOscillator.type = "sawtooth";
    mainOscillator.frequency.setValueAtTime(390, startAt);
    mainOscillator.frequency.exponentialRampToValueAtTime(760, startAt + 0.32);
    mainOscillator.frequency.exponentialRampToValueAtTime(245, startAt + 2.2);
    overtoneOscillator.type = "triangle";
    overtoneOscillator.frequency.setValueAtTime(580, startAt);
    overtoneOscillator.frequency.exponentialRampToValueAtTime(1120, startAt + 0.3);
    overtoneOscillator.frequency.exponentialRampToValueAtTime(390, startAt + 2.2);
    undertoneOscillator.type = "sine";
    undertoneOscillator.frequency.setValueAtTime(92, startAt);
    undertoneOscillator.frequency.exponentialRampToValueAtTime(48, startAt + 2.2);
    mainVoice.gain.value = 0.72;
    overtoneVoice.gain.value = 0.28;
    undertoneVoice.gain.setValueAtTime(0.001, startAt);
    undertoneVoice.gain.exponentialRampToValueAtTime(0.12, startAt + 0.16);
    undertoneVoice.gain.exponentialRampToValueAtTime(0.001, startAt + 2.2);
    undertoneFilter.type = "lowpass";
    undertoneFilter.frequency.value = 180;
    noiseSource.buffer = noiseBuffer;
    noiseFilter.type = "highpass";
    noiseFilter.frequency.setValueAtTime(950, startAt);
    noiseFilter.frequency.exponentialRampToValueAtTime(2100, startAt + 0.4);
    noiseFilter.frequency.exponentialRampToValueAtTime(780, startAt + 2.1);
    noiseEnvelope.gain.setValueAtTime(0.001, startAt);
    noiseEnvelope.gain.exponentialRampToValueAtTime(0.045, startAt + 0.14);
    noiseEnvelope.gain.exponentialRampToValueAtTime(0.001, startAt + 2.2);
    vibrato.frequency.value = 6.2;
    vibratoDepth.gain.value = 28;
    tremolo.frequency.value = 7.5;
    tremoloDepth.gain.value = 0.035;

    mainOscillator.connect(mainVoice);
    overtoneOscillator.connect(overtoneVoice);
    mainVoice.connect(shaper);
    overtoneVoice.connect(shaper);
    formants.forEach(formant => {
        const filter = audioContext.createBiquadFilter();
        const formantGain = audioContext.createGain();
        filter.type = "bandpass";
        filter.frequency.setValueAtTime(formant.frequency, startAt);
        filter.frequency.linearRampToValueAtTime(formant.endFrequency, startAt + 2.15);
        filter.Q.value = formant.q;
        formantGain.gain.value = formant.gain;
        shaper.connect(filter);
        filter.connect(formantGain);
        formantGain.connect(formantMix);
    });

    formantMix.connect(envelope);
    envelope.connect(master);
    master.connect(audioContext.destination);
    undertoneOscillator.connect(undertoneVoice);
    undertoneVoice.connect(undertoneFilter);
    undertoneFilter.connect(master);
    noiseSource.connect(noiseFilter);
    noiseFilter.connect(noiseEnvelope);
    noiseEnvelope.connect(master);

    const echo = audioContext.createDelay(0.5);
    const echoLevel = audioContext.createGain();
    const echoFeedback = audioContext.createGain();
    echo.delayTime.value = 0.24;
    echoLevel.gain.value = 0.16;
    echoFeedback.gain.value = 0.18;
    master.connect(echo);
    echo.connect(echoLevel);
    echoLevel.connect(audioContext.destination);
    echo.connect(echoFeedback);
    echoFeedback.connect(echo);

    vibrato.connect(vibratoDepth);
    vibratoDepth.connect(mainOscillator.detune);
    tremolo.connect(tremoloDepth);
    tremoloDepth.connect(envelope.gain);

    mainOscillator.start(startAt);
    overtoneOscillator.start(startAt);
    undertoneOscillator.start(startAt);
    noiseSource.start(startAt);
    vibrato.start(startAt);
    tremolo.start(startAt);
    mainOscillator.stop(startAt + 2.4);
    overtoneOscillator.stop(startAt + 2.4);
    undertoneOscillator.stop(startAt + 2.4);
    noiseSource.stop(startAt + 2.4);
    vibrato.stop(startAt + 2.4);
    tremolo.stop(startAt + 2.4);
    window.setTimeout(() => audioContext.close(), 3000);
}

function updateMusicButton() {
    musicToggle.setAttribute("aria-pressed", String(ambientMusicEnabled));
    musicToggle.textContent = ambientMusicEnabled ? "♫ Musiqa: yoqilgan" : "♫ Musiqa: o'chirilgan";
}

async function stopAmbientMusic() {
    ambientMusicEnabled = false;
    window.clearInterval(ambientChordTimer);
    if (ambientAudioContext && ambientAudioContext.state === "running") {
        await ambientAudioContext.suspend();
    }
}

async function startAmbientMusic() {
    if (!ambientAudioContext) createAmbientMusic();
    await ambientAudioContext.resume();
    ambientMusicEnabled = true;
    ambientChordIndex = 0;
    updateAmbientMusic(document.body.dataset.background);
    window.clearInterval(ambientChordTimer);
    ambientChordTimer = window.setInterval(() => {
        const chords = ambientMusicProfiles[document.body.dataset.background] || ambientMusicProfiles.solid;
        ambientChordIndex = (ambientChordIndex + 1) % chords.length;
        updateAmbientMusic(document.body.dataset.background);
    }, 8000);
}

musicToggle.addEventListener("click", async () => {
    try {
        if (ambientMusicEnabled) {
            await stopAmbientMusic();
            musicStatus.textContent = "";
        } else if (document.body.dataset.background === "solid") {
            await playPhantomScream();
            musicStatus.textContent = "Phantom Presence ovozi ijro etildi.";
        } else {
            await startAmbientMusic();
            musicStatus.textContent = "Fon musiqasi yoqildi.";
        }

        updateMusicButton();
    } catch (error) {
        musicStatus.textContent = `Ovoz ijro etilmadi: ${error.message}`;
    }
});

updateMusicButton();

// FOCUS

wordsElement.addEventListener("click", focusTest);

// START

generateWords();
