let langData = {};
let allLanguages = null;

// load all languages once
async function loadLanguage(lang) {
  try {
    if (!allLanguages) {
      const res = await fetch("./lang/lang.json");
      allLanguages = await res.json();
    }

    langData = allLanguages[lang] || allLanguages["en"];
    applyLanguage();

  } catch (err) {
    console.error("Language load failed:", err);
  }
}

// apply text + placeholders
function applyLanguage() {
  document.querySelectorAll("[data-key]").forEach(el => {
    const key = el.dataset.key;
    if (!langData[key]) return;

    if (el.tagName === "INPUT") {
      el.placeholder = langData[key];
    } else {
      el.innerText = langData[key];
    }
  });
}
