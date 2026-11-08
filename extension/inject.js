(function () {
  'use strict';

  const PREF_KEY = 'ytMusicCodecPreference';

  // Tier mapping: option -> itag (null for Auto).
  const ITAG_MAP = {
    'auto': null,
    'aac-std': 140,
    'aac-high': 141,
    'opus-std': 251,
    'opus-high': 774
  };

  const FAMILY_BY_ITAG = {
    140: 'aac',
    141: 'aac',
    251: 'opus',
    774: 'opus'
  };

  let preference = 'auto';
  try {
    const stored = localStorage.getItem(PREF_KEY);
    if (stored && Object.prototype.hasOwnProperty.call(ITAG_MAP, stored)) {
      preference = stored;
    }
  } catch (e) {
    // ignore
  }

  // Tracks codec families observed in the most recent player response.
  const availableFamilies = new Set();

  function getTargetItag(pref) {
    const p = pref || preference;
    if (!Object.prototype.hasOwnProperty.call(ITAG_MAP, p)) return null;
    return ITAG_MAP[p];
  }

  function getTargetFamily(pref) {
    const itag = getTargetItag(pref);
    if (itag == null) return null;
    return FAMILY_BY_ITAG[itag] || null;
  }

  function familyFromFormat(format) {
    if (!format) return null;
    const mime = String(format.mimeType || '').toLowerCase();
    if (mime.indexOf('mp4a') !== -1) return 'aac';
    if (mime.indexOf('audio/mp4') !== -1) return 'aac';
    if (mime.indexOf('opus') !== -1) return 'opus';
    if (mime.indexOf('audio/webm') !== -1) return 'opus';
    if (FAMILY_BY_ITAG[format.itag]) return FAMILY_BY_ITAG[format.itag];
    return null;
  }

  function isAudioFormat(format) {
    if (!format) return false;
    const mime = String(format.mimeType || '').toLowerCase();
    if (mime.indexOf('audio/') === 0) return true;
    if (format.audioQuality) return true;
    if (format.audioBitrate && !format.width && !format.height) return true;
    if (format.audioChannels) return true;
    return false;
  }

  function typeFamily(type) {
    const t = String(type || '').toLowerCase();
    if (t.indexOf('mp4a') !== -1) return 'aac';
    if (t.indexOf('audio/mp4') !== -1) return 'aac';
    if (t.indexOf('opus') !== -1) return 'opus';
    if (t.indexOf('audio/webm') !== -1) return 'opus';
    return null;
  }

  function filterResponse(obj, prefOverride) {
    const pref = (prefOverride && Object.prototype.hasOwnProperty.call(ITAG_MAP, prefOverride))
      ? prefOverride
      : preference;

    if (!obj || typeof obj !== 'object') return obj;
    if (pref === 'auto') return obj;

    const targetItag = getTargetItag(pref);
    const targetFamily = getTargetFamily(pref);

    const sd = obj.streamingData;
    if (!sd || typeof sd !== 'object') return obj;

    const keys = ['adaptiveFormats', 'formats'];
    for (let k = 0; k < keys.length; k++) {
      const key = keys[k];
      const arr = sd[key];
      if (!Array.isArray(arr)) continue;

      // Compute available families from this response (audio formats only).
      const families = new Set();
      for (let i = 0; i < arr.length; i++) {
        if (isAudioFormat(arr[i])) {
          const fam = familyFromFormat(arr[i]);
          if (fam) families.add(fam);
        }
      }
      // Update global availability (merge with observed; reset to latest observed set for safety).
      availableFamilies.clear();
      families.forEach(function (f) { availableFamilies.add(f); });

      const hasTargetItag = arr.some(function (f) {
        return isAudioFormat(f) && f.itag === targetItag;
      });

      let keepAll = false;
      let mode = 'exact'; // 'exact' | 'family' | 'all'
      if (hasTargetItag) {
        mode = 'exact';
      } else {
        const hasFamily = arr.some(function (f) {
          return isAudioFormat(f) && familyFromFormat(f) === targetFamily;
        });
        if (hasFamily && targetFamily) {
          mode = 'family';
        } else {
          mode = 'all';
          keepAll = true;
        }
      }

      sd[key] = arr.filter(function (format) {
        if (!isAudioFormat(format)) return true; // leave non-audio untouched
        if (keepAll) return true;
        if (mode === 'exact') return format.itag === targetItag;
        if (mode === 'family') return familyFromFormat(format) === targetFamily;
        return true;
      });
    }

    return obj;
  }

  function setPreference(pref) {
    if (!Object.prototype.hasOwnProperty.call(ITAG_MAP, pref)) pref = 'auto';
    preference = pref;
  }

  function shouldBlockType(type) {
    if (preference === 'auto') return false;
    const tf = typeFamily(type);
    if (!tf) return false;
    const selectedFamily = getTargetFamily(preference);
    if (!selectedFamily) return false;
    if (tf === selectedFamily) return false;
    // Fallback safety: never block when only one family is available,
    // or when the selected family isn't present, or the candidate isn't present.
    if (availableFamilies.size <= 1) return false;
    if (!availableFamilies.has(selectedFamily)) return false;
    if (!availableFamilies.has(tf)) return false;
    return true;
  }

  // ---- fetch hook ----
  if (typeof window.fetch === 'function') {
    const originalFetch = window.fetch.bind(window);
    window.fetch = async function (...args) {
      const response = await originalFetch(...args);
      try {
        let url = '';
        if (typeof args[0] === 'string') url = args[0];
        else if (args[0] && typeof args[0].url === 'string') url = args[0].url;
        if (url && url.indexOf('/youtubei/v1/player') !== -1) {
          const clone = response.clone();
          let data;
          try { data = await clone.json(); } catch (e) { data = null; }
          if (data) {
            filterResponse(data, preference);
            const body = JSON.stringify(data);
            const headers = new Headers(response.headers);
            if (!headers.has('content-type')) headers.set('content-type', 'application/json');
            return new Response(body, {
              status: response.status,
              statusText: response.statusText,
              headers: headers
            });
          }
        }
      } catch (e) {
        // eslint-disable-next-line no-console
        console.debug('YTMC: fetch filter error', e);
      }
      return response;
    };
  }

  // ---- XHR hook ----
  if (typeof XMLHttpRequest !== 'undefined') {
    const originalOpen = XMLHttpRequest.prototype.open;
    const originalSend = XMLHttpRequest.prototype.send;
    XMLHttpRequest.prototype.open = function (method, url, ...rest) {
      this.__ytmc_url = url;
      return originalOpen.call(this, method, url, ...rest);
    };
    XMLHttpRequest.prototype.send = function (body) {
      const xhr = this;
      const url = xhr.__ytmc_url;
      if (url && String(url).indexOf('/youtubei/v1/player') !== -1) {
        const handler = function () {
          if (xhr.readyState !== 4) return;
          try {
            if (xhr.responseText) {
              const data = JSON.parse(xhr.responseText);
              filterResponse(data, preference);
              const text = JSON.stringify(data);
              try {
                Object.defineProperty(xhr, 'responseText', {
                  value: text,
                  writable: false,
                  configurable: true
                });
              } catch (e) { /* ignore */ }
              try {
                Object.defineProperty(xhr, 'response', {
                  value: text,
                  writable: false,
                  configurable: true
                });
              } catch (e) { /* ignore */ }
            }
          } catch (e) {
            // eslint-disable-next-line no-console
            console.debug('YTMC: XHR filter error', e);
          }
        };
        xhr.addEventListener('readystatechange', handler);
      }
      return originalSend.call(this, body);
    };
  }

  // ---- ytInitialPlayerResponse patch ----
  function installInitialPatch() {
    let backing = null;
    let hadOwn = false;
    try {
      if (Object.prototype.hasOwnProperty.call(window, 'ytInitialPlayerResponse')) {
        backing = window.ytInitialPlayerResponse;
        hadOwn = true;
        try { delete window.ytInitialPlayerResponse; } catch (e) { /* ignore */ }
      }
    } catch (e) {
      // ignore
    }
    try {
      Object.defineProperty(window, 'ytInitialPlayerResponse', {
        configurable: true,
        enumerable: true,
        get: function () { return backing; },
        set: function (value) {
          try { filterResponse(value, preference); } catch (e) { /* ignore */ }
          backing = value;
        }
      });
    } catch (e) {
      // If defineProperty fails, leave as-is.
      return;
    }
    if (hadOwn && backing) {
      try { filterResponse(backing, preference); } catch (e) { /* ignore */ }
    }
  }
  try { installInitialPatch(); } catch (e) { /* ignore */ }

  // ---- capability override ----
  if (typeof HTMLMediaElement !== 'undefined' && HTMLMediaElement.prototype && HTMLMediaElement.prototype.canPlayType) {
    const originalCanPlayType = HTMLMediaElement.prototype.canPlayType;
    HTMLMediaElement.prototype.canPlayType = function (type) {
      if (shouldBlockType(type)) return '';
      return originalCanPlayType.call(this, type);
    };
  }
  if (typeof MediaSource !== 'undefined' && typeof MediaSource.isTypeSupported === 'function') {
    const originalIsTypeSupported = MediaSource.isTypeSupported.bind(MediaSource);
    MediaSource.isTypeSupported = function (type) {
      if (shouldBlockType(type)) return false;
      return originalIsTypeSupported(type);
    };
  }

  // ---- preference updates from content bridge ----
  try {
    if (window && typeof window.addEventListener === 'function') {
      window.addEventListener('message', function (e) {
        if (e && e.data && e.data.type === 'YTMC_PREF') {
          setPreference(e.data.preference);
        }
      });
      window.addEventListener('storage', function (e) {
        if (e && e.key === PREF_KEY) {
          setPreference(e.newValue || 'auto');
        }
      });
    }
  } catch (e) {
    // ignore
  }

  // Expose for testing / debugging.
  const YTMC = {
    ITAG_MAP: ITAG_MAP,
    FAMILY_BY_ITAG: FAMILY_BY_ITAG,
    preference: function () { return preference; },
    setPreference: setPreference,
    filterResponse: filterResponse,
    familyFromFormat: familyFromFormat,
    isAudioFormat: isAudioFormat,
    typeFamily: typeFamily,
    shouldBlockType: shouldBlockType,
    get availableFamilies() { return availableFamilies; }
  };
  try { window.YTMC = YTMC; } catch (e) { /* ignore */ }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = YTMC;
  }
})();