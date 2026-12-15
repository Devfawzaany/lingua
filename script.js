
// Lingua — application interactions and translation logic
const API_URL = "https://api.mymemory.translated.net/get";
const HISTORY_KEY = "lingua_translation_history";
const MAX_HISTORY_ITEMS = 20;

const sourceLanguage = document.getElementById("sourceLanguage");
const targetLanguage = document.getElementById("targetLanguage");
const sourceText = document.getElementById("sourceText");
const translationOutput = document.getElementById("translationOutput");
const translateButton = document.getElementById("translateButton");
const statusMessage = document.getElementById("statusMessage");
const resultStatus = document.getElementById("resultStatus");
const characterCount = document.getElementById("characterCount");
const detectedLabel = document.getElementById("detectedLabel");
const copyTranslationButton = document.getElementById("copyTranslation");
const speakTranslationButton = document.getElementById("speakTranslation");
const historySection = document.getElementById("historySection");
const historyList = document.getElementById("historyList");
const historyCount = document.getElementById("historyCount");
const toast = document.getElementById("toast");

let currentTranslation = "";
let isListening = false;
let recognition = null;

const languageNames = {
  autodetect: "Detected language",
  en: "English",
  ar: "Arabic",
  fr: "French",
  es: "Spanish",
  de: "German",
  it: "Italian",
  pt: "Portuguese",
  yo: "Yoruba",
  ha: "Hausa",
  ig: "Igbo",
  zh: "Chinese",
  ja: "Japanese",
  ko: "Korean",
  ru: "Russian",
  hi: "Hindi",
  tr: "Turkish",
  nl: "Dutch",
  sw: "Swahili"
};

function showStatus(message, type = "") {
  statusMessage.textContent = message;
  statusMessage.className = `status-message${type ? ` ${type}` : ""}`;
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");

  window.clearTimeout(showToast.timeoutId);

  showToast.timeoutId = window.setTimeout(() => {
    toast.classList.remove("show");
  }, 2200);
}

function updateCharacterCount() {
  characterCount.textContent =
    `${sourceText.value.length.toLocaleString()} / 5,000`;
}

function setTranslation(text, languageCode = targetLanguage.value) {
  currentTranslation = text;
  translationOutput.textContent = text || "";
  translationOutput.classList.toggle("empty", !text);

  translationOutput.dir = languageCode === "ar" ? "rtl" : "ltr";

  if (!text) {
    translationOutput.innerHTML =
      '<span class="output-placeholder">Your translation will appear here.</span>';
  }

  copyTranslationButton.disabled = !text;
  speakTranslationButton.disabled = !text;
}

function setLoading(isLoading) {
  translateButton.disabled = isLoading;

  translateButton.innerHTML = isLoading
    ? '<span class="spinner" aria-hidden="true"></span><span>Translating</span>'
    : '<span>Translate</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-6-6 6 6-6 6"/></svg>';

  resultStatus.textContent = isLoading
    ? "Working..."
    : currentTranslation
      ? "Complete"
      : "Ready";
}

function getHistory() {
  try {
    const savedHistory = JSON.parse(
      localStorage.getItem(HISTORY_KEY) || "[]"
    );

    return Array.isArray(savedHistory) ? savedHistory : [];
  } catch (error) {
    console.error("Could not read translation history:", error);
    return [];
  }
}

function saveToHistory(item) {
  const history = getHistory();

  history.unshift(item);

  localStorage.setItem(
    HISTORY_KEY,
    JSON.stringify(history.slice(0, MAX_HISTORY_ITEMS))
  );

  renderHistory();
}

function renderHistory() {
  const history = getHistory();

  historyCount.textContent = history.length;
  historyList.innerHTML = "";

  if (history.length === 0) {
    historyList.innerHTML =
      '<div class="empty-history">No translations yet. Your translated text will appear here.</div>';

    return;
  }

  history.forEach((item) => {
    const card = document.createElement("article");
    card.className = "history-card";

    const sourceColumn = document.createElement("div");

    const sourceLabel = document.createElement("div");
    sourceLabel.className = "history-language";

    sourceLabel.textContent =
      `${languageNames[item.source] || item.source} → ${languageNames[item.target] || item.target}`;

    const sourceValue = document.createElement("div");
    sourceValue.className = "history-text";
    sourceValue.textContent = item.sourceText;

    sourceColumn.append(sourceLabel, sourceValue);

    const resultColumn = document.createElement("div");
    resultColumn.className = "history-result";

    const resultValue = document.createElement("div");
    resultValue.className = "history-text";
    resultValue.textContent = item.translation;

    resultColumn.append(resultValue);

    const useButton = document.createElement("button");
    useButton.className = "history-use";
    useButton.type = "button";
    useButton.textContent = "Use translation";

    useButton.addEventListener("click", () => {
      sourceLanguage.value = item.source;
      targetLanguage.value = item.target;
      sourceText.value = item.sourceText;

      updateCharacterCount();
      setTranslation(item.translation, item.target);

      showStatus("Previous translation restored.", "success");

      document
        .getElementById("translator")
        .scrollIntoView({ behavior: "smooth" });
    });

    card.append(sourceColumn, resultColumn, useButton);
    historyList.append(card);
  });
}

async function translateText() {
  const text = sourceText.value.trim();

  if (!text) {
    showStatus("Please enter some text to translate.", "error");
    sourceText.focus();
    return;
  }

  if (text.length > 5000) {
    showStatus("Please keep your text under 5,000 characters.", "error");
    return;
  }

  if (
    sourceLanguage.value !== "autodetect" &&
    sourceLanguage.value === targetLanguage.value
  ) {
    showStatus("Choose two different languages to translate.", "error");
    return;
  }

  const sourceCode =
    sourceLanguage.value === "autodetect"
      ? "autodetect"
      : sourceLanguage.value;

  const languagePair =
    `${sourceCode}|${targetLanguage.value}`;

  const requestUrl =
    `${API_URL}?q=${encodeURIComponent(text)}&langpair=${encodeURIComponent(languagePair)}`;

  setLoading(true);
  setTranslation("");

  resultStatus.textContent = "Working...";
  showStatus("Connecting to translation service...");

  try {
    const response = await fetch(requestUrl);

    if (!response.ok) {
      throw new Error(
        `The translation service returned an error (${response.status}).`
      );
    }

    const data = await response.json();

    if (
      data.responseStatus !== 200 ||
      !data.responseData ||
      !data.responseData.translatedText
    ) {
      throw new Error(
        data.responseDetails ||
        "The service could not translate this text."
      );
    }

    const translatedText = decodeHtmlEntities(
      data.responseData.translatedText
    );

    setTranslation(translatedText, targetLanguage.value);

    detectedLabel.hidden =
      sourceLanguage.value !== "autodetect";

    resultStatus.textContent = "Complete";

    showStatus(
      "Translation completed successfully.",
      "success"
    );

    saveToHistory({
      source: sourceLanguage.value,
      target: targetLanguage.value,
      sourceText: text,
      translation: translatedText,
      createdAt: new Date().toISOString()
    });

  } catch (error) {
    console.error("Translation failed:", error);

    setTranslation("");

    resultStatus.textContent = "Unavailable";

    showStatus(
      error.message ||
      "Something went wrong. Please try again.",
      "error"
    );

  } finally {
    setLoading(false);
  }
}

// Decode HTML entities returned by the MyMemory API.
function decodeHtmlEntities(value) {
  const parser = document.createElement("textarea");

  parser.innerHTML = value;

  return parser.value;
}

function swapLanguages() {
  if (sourceLanguage.value === "autodetect") {
    showStatus(
      "Select a source language before swapping.",
      "error"
    );

    return;
  }

  const oldSource = sourceLanguage.value;

  sourceLanguage.value = targetLanguage.value;
  targetLanguage.value = oldSource;

  if (currentTranslation) {
    const oldText = sourceText.value;

    sourceText.value = currentTranslation;

    setTranslation(oldText, targetLanguage.value);

    updateCharacterCount();

    showStatus("Languages and text swapped.", "success");

  } else {
    showStatus("Languages swapped.", "success");
  }

  detectedLabel.hidden = true;
}

async function copyTranslation() {
  if (!currentTranslation) return;

  try {
    await navigator.clipboard.writeText(currentTranslation);

    showToast("Translation copied.");

  } catch (error) {
    const temporaryInput = document.createElement("textarea");

    temporaryInput.value = currentTranslation;

    document.body.append(temporaryInput);

    temporaryInput.select();

    const copied = document.execCommand("copy");

    temporaryInput.remove();

    showToast(
      copied
        ? "Translation copied."
        : "Could not copy translation."
    );
  }
}

function speakTranslation() {
  if (
    !currentTranslation ||
    !("speechSynthesis" in window)
  ) {
    showToast(
      "Speech playback is not supported in this browser."
    );

    return;
  }

  window.speechSynthesis.cancel();

  const utterance =
    new SpeechSynthesisUtterance(currentTranslation);

  const speechLanguages = {
    en: "en-US",
    ar: "ar",
    fr: "fr-FR",
    es: "es-ES",
    de: "de-DE",
    it: "it-IT",
    pt: "pt-PT",
    yo: "yo-NG",
    ha: "ha",
    ig: "ig",
    zh: "zh-CN",
    ja: "ja-JP",
    ko: "ko-KR",
    ru: "ru-RU",
    hi: "hi-IN",
    tr: "tr-TR",
    nl: "nl-NL",
    sw: "sw"
  };

  utterance.lang =
    speechLanguages[targetLanguage.value] ||
    targetLanguage.value;

  utterance.rate = 0.95;

  window.speechSynthesis.speak(utterance);
}

function setupVoiceInput() {
  const SpeechRecognition =
    window.SpeechRecognition ||
    window.webkitSpeechRecognition;

  if (!SpeechRecognition) {
    showToast(
      "Voice input is not supported in this browser. Try Chrome."
    );

    return;
  }

  if (isListening && recognition) {
    recognition.stop();
    return;
  }

  recognition = new SpeechRecognition();

  recognition.lang =
    sourceLanguage.value === "autodetect"
      ? "en-US"
      : ({
          en: "en-US",
          ar: "ar-SA",
          fr: "fr-FR",
          es: "es-ES",
          de: "de-DE",
          yo: "yo-NG"
        }[sourceLanguage.value] || sourceLanguage.value);

  recognition.interimResults = true;
  recognition.continuous = false;

  recognition.onstart = () => {
    isListening = true;

    document
      .getElementById("voiceInput")
      .classList.add("listening");

    showStatus("Listening... speak now.");
  };

  recognition.onresult = (event) => {
    let spokenText = "";

    for (
      let i = event.resultIndex;
      i < event.results.length;
      i += 1
    ) {
      spokenText += event.results[i][0].transcript;
    }

    sourceText.value = spokenText;

    updateCharacterCount();
  };

  recognition.onerror = (event) => {
    showStatus(
      `Voice input error: ${event.error}.`,
      "error"
    );
  };

  recognition.onend = () => {
    isListening = false;

    document
      .getElementById("voiceInput")
      .classList.remove("listening");

    if (sourceText.value.trim()) {
      showStatus(
        "Voice input captured. Ready to translate.",
        "success"
      );
    }
  };

  recognition.start();
}

function showHistory() {
  historySection.hidden = false;

  renderHistory();

  historySection.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });
}

function clearAllText() {
  sourceText.value = "";

  setTranslation("");

  detectedLabel.hidden = true;

  updateCharacterCount();

  showStatus("Text cleared.");

  resultStatus.textContent = "Ready";

  sourceText.focus();
}

// Event listeners
document
  .getElementById("swapLanguages")
  .addEventListener("click", swapLanguages);

document
  .getElementById("clearText")
  .addEventListener("click", clearAllText);

document
  .getElementById("voiceInput")
  .addEventListener("click", setupVoiceInput);

document
  .getElementById("copyTranslation")
  .addEventListener("click", copyTranslation);

document
  .getElementById("speakTranslation")
  .addEventListener("click", speakTranslation);

document
  .getElementById("historyNav")
  .addEventListener("click", showHistory);

document
  .getElementById("translateButton")
  .addEventListener("click", translateText);

document
  .getElementById("clearHistory")
  .addEventListener("click", () => {
    localStorage.removeItem(HISTORY_KEY);

    renderHistory();

    showToast("Translation history cleared.");
  });

sourceText.addEventListener("input", updateCharacterCount);

sourceText.addEventListener("keydown", (event) => {
  if (
    (event.ctrlKey || event.metaKey) &&
    event.key === "Enter"
  ) {
    translateText();
  }
});

sourceLanguage.addEventListener("change", () => {
  detectedLabel.hidden = true;
});

targetLanguage.addEventListener("change", () => {
  if (currentTranslation) {
    setTranslation(currentTranslation, targetLanguage.value);
  }
});

// Initial setup
updateCharacterCount();
renderHistory();
