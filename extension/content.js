(function () {
  'use strict';

  const PREF_KEY = 'ytMusicCodecPreference';
  const STORAGE_KEY = 'preference';

  function applyPref(pref) {
    const value = pref || 'auto';
    try {
      localStorage.setItem(PREF_KEY, value);
    } catch (e) {
      // ignore
    }
    try {
      window.postMessage({ type: 'YTMC_PREF', preference: value }, '*');
    } catch (e) {
      // ignore
    }
  }

  function init() {
    try {
      chrome.storage.local.get(STORAGE_KEY, function (result) {
        const value = (result && result[STORAGE_KEY]) ? result[STORAGE_KEY] : 'auto';
        applyPref(value);
      });
    } catch (e) {
      applyPref('auto');
    }
  }

  try {
    chrome.storage.onChanged.addListener(function (changes, areaName) {
      if (areaName !== 'local') return;
      if (!changes || !changes[STORAGE_KEY]) return;
      const change = changes[STORAGE_KEY];
      applyPref(change.newValue);
      if (change.newValue !== change.oldValue) {
        // Reload this tab so the new preference takes effect.
        try {
          window.location.reload();
        } catch (e) {
          // ignore
        }
      }
    });
  } catch (e) {
    // ignore
  }

  init();
})();