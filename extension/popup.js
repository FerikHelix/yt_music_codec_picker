(function () {
  'use strict';
  const STORAGE_KEY = 'preference';

  function load() {
    chrome.storage.local.get(STORAGE_KEY, function (result) {
      const value = (result && result[STORAGE_KEY]) ? result[STORAGE_KEY] : 'auto';
      const radio = document.querySelector('input[name="pref"][value="' + value + '"]');
      if (radio) radio.checked = true;
    });
  }

  document.querySelectorAll('input[name="pref"]').forEach(function (radio) {
    radio.addEventListener('change', function () {
      if (radio.checked) {
        chrome.storage.local.set({ [STORAGE_KEY]: radio.value });
      }
    });
  });

  load();
})();