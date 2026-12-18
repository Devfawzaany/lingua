
// Lingua JavaScript

const API_URL = "https://api.mymemory.translated.net/get";

const sourceLanguage = document.getElementById("sourceLanguage");
const targetLanguage = document.getElementById("targetLanguage");
const sourceText = document.getElementById("sourceText");
const translationOutput = document.getElementById("translationOutput");
const translateButton = document.getElementById("translateButton");
const statusMessage = document.getElementById("statusMessage");

let currentTranslation = "";
let recognition;

// Show status message
function showStatus(message, type = "") {
    statusMessage.textContent = message;
    statusMessage.className = "status-message";

    if (type) {
        statusMessage.classList.add(type);
    }
}

// Display translated text
function setTranslation(text) {
    currentTranslation = text;
    translationOutput.textContent = text;
    translationOutput.classList.toggle("empty", !text);

    if (!text) {
        translationOutput.innerHTML =
            '<span class="output-placeholder">Your translation will appear here.</span>';
    }

    document.getElementById("copyTranslation").disabled = !text;
    document.getElementById("speakTranslation").disabled = !text;
}

// Loading state
function setLoading(loading) {
    translateButton.disabled = loading;
    translateButton.textContent = loading ? "Translating..." : "Translate";
}

// Translate text
async function translateText() {
    const text = sourceText.value.trim();

    if (!text) {
        showStatus("Please enter some text.", "error");
        return;
    }

    if (text.length > 5000) {
        showStatus("Text cannot exceed 5,000 characters.", "error");
        return;
    }

    if (
        sourceLanguage.value !== "autodetect" &&
        sourceLanguage.value === targetLanguage.value
    ) {
        showStatus("Choose different languages.", "error");
        return;
    }

    const pair = sourceLanguage.value + "|" + targetLanguage.value;
    const url = API_URL + "?q=" + encodeURIComponent(text) +
        "&langpair=" + encodeURIComponent(pair);

    setLoading(true);
    setTranslation("");
    showStatus("Translating...");

    try {
        const response = await fetch(url);

        if (!response.ok) {
            throw new Error("Network error. Try again.");
        }

        const data = await response.json();

        if (data.responseStatus !== 200 || !data.responseData) {
            throw new Error("Translation failed. Try again.");
        }

        const result = document.createElement("textarea");
        result.innerHTML = data.responseData.translatedText;

        setTranslation(result.value);
        showStatus("Translation successful.", "success");

    } catch (error) {
        showStatus(error.message, "error");

    } finally {
        setLoading(false);
    }
}

// Swap languages
function swapLanguages() {
    if (sourceLanguage.value === "autodetect") {
        showStatus("Select a source language first.", "error");
        return;
    }

    const oldLanguage = sourceLanguage.value;

    sourceLanguage.value = targetLanguage.value;
    targetLanguage.value = oldLanguage;

    const oldText = sourceText.value;
    sourceText.value = currentTranslation;

    setTranslation(oldText);
    showStatus("Languages swapped.", "success");
}

// Clear text
function clearText() {
    sourceText.value = "";
    setTranslation("");
    showStatus("Text cleared.");
}

// Copy translation
async function copyTranslation() {
    if (!currentTranslation) return;

    try {
        await navigator.clipboard.writeText(currentTranslation);
        showStatus("Translation copied.", "success");
    } catch (error) {
        showStatus("Could not copy translation.", "error");
    }
}

// Speech output
function speakTranslation() {
    if (!currentTranslation) return;

    const languages = {
        en: "en-US",
        ar: "ar-SA",
        fr: "fr-FR",
        es: "es-ES",
        de: "de-DE",
        yo: "yo-NG",
        ha: "ha-NG",
        ig: "ig-NG"
    };

    const speech = new SpeechSynthesisUtterance(currentTranslation);

    speech.lang = languages[targetLanguage.value] || targetLanguage.value;

    speechSynthesis.cancel();
    speechSynthesis.speak(speech);
}

// Voice input
function voiceInput() {
    const SpeechRecognition =
        window.SpeechRecognition || window.webkitSpeechRecognition;

    if (!SpeechRecognition) {
        showStatus("Voice input is not supported.", "error");
        return;
    }

    if (recognition) {
        recognition.stop();
    }

    recognition = new SpeechRecognition();

    const languages = {
        en: "en-US",
        ar: "ar-SA",
        fr: "fr-FR",
        es: "es-ES",
        de: "de-DE",
        yo: "yo-NG",
        ha: "ha-NG",
        ig: "ig-NG"
    };

    recognition.lang =
        languages[sourceLanguage.value] || "en-US";

    recognition.onresult = function (event) {
        sourceText.value = event.results[0][0].transcript;
        showStatus("Voice input captured.", "success");
    };

    recognition.onerror = function () {
        showStatus("Voice input failed. Try again.", "error");
    };

    recognition.start();
}

// Button events
translateButton.addEventListener("click", translateText);

document.getElementById("swapLanguages")
    .addEventListener("click", swapLanguages);

document.getElementById("clearText")
    .addEventListener("click", clearText);

document.getElementById("copyTranslation")
    .addEventListener("click", copyTranslation);

document.getElementById("speakTranslation")
    .addEventListener("click", speakTranslation);

document.getElementById("voiceInput")
    .addEventListener("click", voiceInput);

// Character counter
sourceText.addEventListener("input", function () {
    document.getElementById("characterCount").textContent =
        sourceText.value.length + " / 5,000";
});

if ("serviceWorker" in navigator) {
    window.addEventListener("load", function () {
        navigator.serviceWorker.register("/service-worker.js")
            .catch(function (error) {
                console.error("Service Worker registration failed:", error);
            });
    });
}
