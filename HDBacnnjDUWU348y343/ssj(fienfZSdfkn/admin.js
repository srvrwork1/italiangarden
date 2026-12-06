"use strict";

(function () {
  const $ = function (selector, scope) {
    return (scope || document).querySelector(selector);
  };
  const $$ = function (selector, scope) {
    return Array.prototype.slice.call((scope || document).querySelectorAll(selector));
  };

  const PAGE_TITLES = {
    couple: "Mempelai",
    date: "Tanggal & Lokasi",
    photos: "Foto",
    story: "Kisah Kami",
    gift: "Wedding Gift",
    music: "Musik Latar",
    rsvp: "Kolom RSVP",
    guests: "Tamu Undangan",
    client: "Kelola Client"
  };

  const DEV_PAGES = {
    couple: true,
    date: true,
    photos: true,
    story: true,
    gift: true,
    music: true,
    rsvp: true,
    client: true
  };

  const state = {
    page: "couple",
    user: null,
    client: null,
    config: null,
    album: [],
    giftAccounts: [],
    rsvps: [],
    guests: []
  };

  function api(url, options = {}) {
    return fetch(url, {
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
    }).then(async (resp) => {
      const text = await resp.text();
      let data = {};
      if (text) {
        try {
          data = JSON.parse(text);
        } catch (parseError) {
          data = {};
        }
      }
      if (!resp.ok) {
        const err = new Error((data && data.error) || ('Permintaan gagal (status ' + resp.status + ').'));
        err.status = resp.status;
        throw err;
      }
      return data;
    });
  }

  function esc(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (ch) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch];
    });
  }

  let statusTimer = null;
  function setStatus(message, type) {
    const el = $("#save-status");
    if (!el) return;
    el.textContent = message || "";
    el.className = "status" + (type ? " is-" + type : "");
    if (statusTimer) clearTimeout(statusTimer);
    if (message && type !== "loading") {
      statusTimer = setTimeout(function () {
        el.textContent = "";
        el.className = "status";
      }, 3500);
    }
  }

  function val(id) {
    const el = document.getElementById(id);
    return el ? el.value.trim() : "";
  }

  function setVal(id, value) {
    const el = document.getElementById(id);
    if (el) el.value = value == null ? "" : value;
  }

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  function parseDate(value) {
    const date = new Date(value);
    return isNaN(date.getTime()) ? null : date;
  }

  function toDateTimeLocal(value) {
    const date = parseDate(value);
    if (!date) return "";
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate()) +
      "T" + pad(date.getHours()) + ":" + pad(date.getMinutes());
  }

  function formatDateTime(value) {
    const date = parseDate(value);
    if (!date) return value || "";
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit"
    }).format(date);
  }

  function toDateInput(value) {
    const date = parseDate(value);
    if (!date) return "";
    return date.getFullYear() + "-" + pad(date.getMonth() + 1) + "-" + pad(date.getDate());
  }

  function timeToInput(value) {
    const match = String(value || "").trim().match(/^(\d{1,2})[.:](\d{2})$/);
    if (!match) return "";
    return pad(match[1]) + ":" + match[2];
  }

  function timeFromDate(value) {
    const date = parseDate(value);
    if (!date) return "";
    return pad(date.getHours()) + ":" + pad(date.getMinutes());
  }

  function parseTimeNote(note) {
    const match = String(note || "").match(/(\d{1,2})[.:](\d{2})\s*(?:[–\-]\s*(\d{1,2})[.:](\d{2}))?/);
    if (!match) return { start: "", end: "" };
    return {
      start: pad(match[1]) + ":" + match[2],
      end: match[3] ? pad(match[3]) + ":" + match[4] : ""
    };
  }

  function formatTimeLabel(start, end) {
    const format = function (value) {
      const match = String(value || "").match(/^(\d{1,2}):(\d{2})$/);
      return match ? pad(match[1]) + "." + match[2] : "";
    };
    const startLabel = format(start);
    const endLabel = format(end);
    if (startLabel && endLabel) return "Pukul " + startLabel + " – " + endLabel;
    if (startLabel) return "Pukul " + startLabel;
    return "";
  }

  function pickDefined(source, key, fallback) {
    if (source && source[key] !== undefined && source[key] !== null) return source[key];
    return fallback == null ? "" : fallback;
  }

  function buildSchedule(dateValue, startValue, endValue) {
    const parts = String(dateValue || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
    if (!parts) return null;

    const year = Number(parts[1]);
    const month = Number(parts[2]) - 1;
    const day = Number(parts[3]);
    const date = new Date(year, month, day, 0, 0, 0);

    let isoDate = date.toISOString();
    const startMatch = String(startValue || "").match(/^(\d{1,2}):(\d{2})$/);
    if (startMatch) {
      isoDate = new Date(year, month, day, Number(startMatch[1]), Number(startMatch[2]), 0).toISOString();
    }

    return {
      date: parts[1] + "-" + parts[2] + "-" + parts[3],
      timeStart: startValue || "",
      timeEnd: endValue || "",
      timeLabel: formatTimeLabel(startValue, endValue),
      isoDate: isoDate,
      dateShort: new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "long", year: "numeric" }).format(date),
      dateDisplay: pad(day) + " · " + pad(month + 1) + " · " + year,
      dateLong: new Intl.DateTimeFormat("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(date)
    };
  }

  function initial(name) {
    const text = String(name || "").trim();
    return text ? text.charAt(0).toUpperCase() : "";
  }

  function showPage(page) {
    const isDev = state.user && state.user.role === "developer";
    if (!PAGE_TITLES[page]) page = "couple";
    if (!isDev && DEV_PAGES[page]) page = "guests";
    state.page = page;
    if (page !== "music") stopMusicPreview();

    $$(".nav-item").forEach(function (btn) {
      const devOnly = btn.hasAttribute("data-developer-only");
      if (devOnly && !isDev) {
        btn.hidden = true;
      } else {
        btn.hidden = false;
        btn.classList.toggle("is-active", btn.dataset.page === page);
      }
    });
    $$(".panel").forEach(function (panel) {
      panel.hidden = panel.dataset.panel !== page;
    });
    $("#page-title").textContent = PAGE_TITLES[page];
    const saveBtn = $("#save-config");
    saveBtn.hidden = !isDev || page === "rsvp" || page === "guests";

    if (page === "rsvp") loadRsvps();
    if (page === "guests") loadGuests();
    if (page === "client" && isDev) loadClient();
  }

  function updateDateHint() {
    const hint = $("#date-hint");
    if (!hint) return;
    const akad = buildSchedule(val("akad-date"), val("akad-time-start"), val("akad-time-end"));
    const reception = buildSchedule(val("reception-date"), val("reception-time-start"), val("reception-time-end"));
    const parts = [];
    if (akad) parts.push("Akad: " + akad.dateLong + (akad.timeLabel ? " · " + akad.timeLabel : ""));
    if (reception) parts.push("Resepsi: " + reception.dateLong + (reception.timeLabel ? " · " + reception.timeLabel : ""));
    hint.textContent = parts.join("  •  ");
  }

  function populateConfig() {
    const c = state.config || {};
    const couple = c.couple || {};
    const introPhotos = (c.introduction && c.introduction.photos) || {};
    const wedding = c.wedding || {};
    const hero = c.hero || {};
    const story = c.story || {};
    const storyImages = story.images || {};
    const gift = c.gift || {};
    const info = Array.isArray(c.info) ? c.info : [];

    setVal("bride-name", couple.bride);
    setVal("bride-parents", couple.brideParents);
    setVal("bride-birth", couple.brideBirthplace);
    setVal("bride-photo-url", introPhotos.bride);
    setVal("bride-photo-alt", introPhotos.brideAlt);
    setVal("groom-name", couple.groom);
    setVal("groom-parents", couple.groomParents);
    setVal("groom-birth", couple.groomBirthplace);
    setVal("groom-photo-url", introPhotos.groom);
    setVal("groom-photo-alt", introPhotos.groomAlt);

    const akad = wedding.akad || {};
    const reception = wedding.reception || {};
    const akadNote = parseTimeNote(info[0] && info[0].note);
    const receptionNote = parseTimeNote(info[2] && info[2].note);

    setVal("akad-date", akad.date || toDateInput(wedding.isoDate));
    setVal("akad-time-start", timeToInput(akad.timeStart || akadNote.start));
    setVal("akad-time-end", timeToInput(akad.timeEnd || akadNote.end));

    setVal("reception-date", reception.date || toDateInput(wedding.isoDate));
    setVal("reception-time-start", timeToInput(reception.timeStart || receptionNote.start || timeFromDate(wedding.isoDate)));
    setVal("reception-time-end", timeToInput(reception.timeEnd || receptionNote.end));

    setVal("akad-venue-name", pickDefined(akad, "venueName", wedding.venueName));
    setVal("akad-venue-city", pickDefined(akad, "venueCity", wedding.venueCity));
    setVal("akad-venue-address", pickDefined(akad, "venueAddress", wedding.venueAddress));
    setVal("akad-venue-map", pickDefined(akad, "mapUrl", wedding.mapUrl));

    setVal("reception-venue-name", pickDefined(reception, "venueName", wedding.venueName));
    setVal("reception-venue-city", pickDefined(reception, "venueCity", wedding.venueCity));
    setVal("reception-venue-address", pickDefined(reception, "venueAddress", wedding.venueAddress));
    setVal("reception-venue-map", pickDefined(reception, "mapUrl", wedding.mapUrl));
    updateDateHint();

    setVal("hero-photo-url", hero.photo);
    setVal("hero-photo-alt", hero.photoAlt);
    setVal("story-main-url", storyImages.main);
    setVal("story-main-alt", storyImages.mainAlt);
    setVal("story-detail-url", storyImages.detail);
    setVal("story-detail-alt", storyImages.detailAlt);

    setVal("story-eyebrow", story.eyebrow);
    setVal("story-title", story.title);
    const paragraphs = Array.isArray(story.paragraphs) ? story.paragraphs : [];
    setVal("story-paragraph-0", paragraphs[0]);
    setVal("story-paragraph-1", paragraphs[1]);

    setVal("gift-eyebrow", gift.eyebrow);
    setVal("gift-title", gift.title);
    setVal("gift-message", gift.message);

    const music = c.music || {};
    const musicEnabledEl = $("#music-enabled");
    if (musicEnabledEl) musicEnabledEl.checked = music.enabled !== false;
    setVal("music-src", music.src);
    setVal("music-title", music.title);
    const musicVolume = Number(music.volume);
    setVal(
      "music-volume",
      isFinite(musicVolume) ? Math.round(Math.max(0, Math.min(1, musicVolume)) * 100) : 60
    );
    const musicAutoplayEl = $("#music-autoplay");
    if (musicAutoplayEl) musicAutoplayEl.checked = music.autoplay !== false;

    state.album = JSON.parse(JSON.stringify((c.prewedding && c.prewedding.photos) || []));
    state.giftAccounts = JSON.parse(JSON.stringify(gift.accounts || []));

    renderAlbum();
    renderMoments();
    renderGiftAccounts();
    updatePreviews();
    updateDateHint();
  }

  function updatePreviews() {
    $$("[data-preview]").forEach(function (input) {
      if (input.type === "file") return;
      const img = document.getElementById(input.dataset.preview);
      if (img) img.src = input.value;
    });
  }

  function renderAlbum() {
    const wrap = $("#album-list");
    if (!wrap) return;
    if (!state.album.length) {
      wrap.innerHTML = '<p class="empty">Belum ada foto album. Tambahkan foto pertama Anda.</p>';
      return;
    }
    wrap.innerHTML = state.album.map(function (photo, index) {
      const p = photo || {};
      return '<article class="album-item" data-index="' + index + '">' +
        '<div class="album-item__head">' +
        '<span>Foto ' + (index + 1) + '</span>' +
        '<button type="button" class="btn btn--danger btn--sm" data-album-remove="' + index + '">Hapus</button>' +
        '</div>' +
        '<div class="image-field">' +
        '<div class="image-field__preview"><img id="album-preview-' + index + '" src="' + esc(p.src) + '" alt=""></div>' +
        '<label class="file-btn">Unggah foto' +
        '<input type="file" accept="image/*" data-album-upload="' + index + '" data-crop="4:5" style="display:block"></label>' +
        '</div>' +
        '</article>';
    }).join("");
  }

  function renderMoments() {
    const wrap = $("#moments-editor");
    if (!wrap) return;
    const moments = (state.config && state.config.story && state.config.story.moments) || [];
    wrap.innerHTML = [0, 1, 2].map(function (index) {
      const m = moments[index] || {};
      return '<div class="moment-row" data-moment-index="' + index + '">' +
        '<label class="field"><span>Tahun</span><input type="text" data-moment-field="year" value="' + esc(m.year) + '" placeholder="2026"></label>' +
        '<label class="field"><span>Judul</span><input type="text" data-moment-field="title" value="' + esc(m.title) + '" placeholder="Pertemuan pertama"></label>' +
        '<label class="field"><span>Tempat</span><input type="text" data-moment-field="place" value="' + esc(m.place) + '" placeholder="Florence"></label>' +
        '</div>';
    }).join("");
  }

  function renderGiftAccounts() {
    const wrap = $("#gift-accounts");
    if (!wrap) return;
    if (!state.giftAccounts.length) {
      wrap.innerHTML = '<p class="empty">Belum ada rekening. Tambahkan rekening pertama Anda.</p>';
      return;
    }
    wrap.innerHTML = state.giftAccounts.map(function (account, index) {
      const a = account || {};
      return '<article class="album-item" data-gift-index="' + index + '">' +
        '<div class="album-item__head"><span>Rekening ' + (index + 1) + '</span>' +
        '<button type="button" class="btn btn--danger btn--sm" data-gift-remove="' + index + '">Hapus</button></div>' +
        '<label class="field"><span>Bank</span>' +
        '<input type="text" data-gift-field="bank" data-index="' + index + '" value="' + esc(a.bank) + '" placeholder="Bank Central Asia (BCA)"></label>' +
        '<div class="grid grid--2">' +
        '<label class="field"><span>Nomor rekening</span>' +
        '<input type="text" data-gift-field="number" data-index="' + index + '" value="' + esc(a.number) + '" placeholder="1234567890"></label>' +
        '<label class="field"><span>Atas nama</span>' +
        '<input type="text" data-gift-field="holder" data-index="' + index + '" value="' + esc(a.holder) + '" placeholder="Nama pemilik"></label>' +
        '</div>' +
        '</article>';
    }).join("");
  }

  function collectConfig() {
    const c = JSON.parse(JSON.stringify(state.config || {}));
    c.couple = c.couple || {};
    c.introduction = c.introduction || {};
    c.introduction.photos = c.introduction.photos || {};
    c.wedding = c.wedding || {};
    c.hero = c.hero || {};
    c.story = c.story || {};
    c.story.images = c.story.images || {};
    c.gift = c.gift || {};
    c.prewedding = c.prewedding || {};

    const bride = val("bride-name");
    const groom = val("groom-name");

    c.couple.bride = bride;
    c.couple.groom = groom;
    c.couple.brideParents = val("bride-parents");
    c.couple.groomParents = val("groom-parents");
    c.couple.brideBirthplace = val("bride-birth");
    c.couple.groomBirthplace = val("groom-birth");
    c.couple.initials = { bride: initial(bride), groom: initial(groom) };

    c.introduction.photos.bride = val("bride-photo-url");
    c.introduction.photos.brideAlt = val("bride-photo-alt");
    c.introduction.photos.groom = val("groom-photo-url");
    c.introduction.photos.groomAlt = val("groom-photo-alt");

    const akad = buildSchedule(val("akad-date"), val("akad-time-start"), val("akad-time-end"));
    if (akad) {
      akad.venueName = val("akad-venue-name");
      akad.venueCity = val("akad-venue-city");
      akad.venueAddress = val("akad-venue-address");
      akad.mapUrl = val("akad-venue-map");
      c.wedding.akad = akad;
    }

    const reception = buildSchedule(
      val("reception-date"),
      val("reception-time-start"),
      val("reception-time-end")
    );
    if (reception) {
      reception.venueName = val("reception-venue-name");
      reception.venueCity = val("reception-venue-city");
      reception.venueAddress = val("reception-venue-address");
      reception.mapUrl = val("reception-venue-map");
      c.wedding.reception = reception;
      c.wedding.isoDate = reception.isoDate;
      c.wedding.dateShort = reception.dateShort;
      c.wedding.dateDisplay = reception.dateDisplay;
      c.wedding.dateLong = reception.dateLong;
      c.wedding.venueName = reception.venueName || (akad ? akad.venueName : "");
      c.wedding.venueCity = reception.venueCity || (akad ? akad.venueCity : "");
      c.wedding.venueAddress = reception.venueAddress || (akad ? akad.venueAddress : "");
      c.wedding.mapUrl = reception.mapUrl || (akad ? akad.mapUrl : "");
    }
    syncInfo(c);

    c.hero.photo = val("hero-photo-url");
    c.hero.photoAlt = val("hero-photo-alt");
    c.story.images.main = val("story-main-url");
    c.story.images.mainAlt = val("story-main-alt");
    c.story.images.detail = val("story-detail-url");
    c.story.images.detailAlt = val("story-detail-alt");
    c.prewedding.photos = state.album;

    c.story.eyebrow = val("story-eyebrow");
    c.story.title = val("story-title");
    const extras = (Array.isArray(c.story.paragraphs) ? c.story.paragraphs : []).slice(2);
    c.story.paragraphs = [val("story-paragraph-0"), val("story-paragraph-1")].concat(extras);
    c.story.signature = [bride, groom].filter(Boolean).join(" & ");
    c.story.moments = $$("#moments-editor .moment-row").map(function (row) {
      return {
        year: row.querySelector('[data-moment-field="year"]').value.trim(),
        title: row.querySelector('[data-moment-field="title"]').value.trim(),
        place: row.querySelector('[data-moment-field="place"]').value.trim()
      };
    });

    c.gift.eyebrow = val("gift-eyebrow");
    c.gift.title = val("gift-title");
    c.gift.message = val("gift-message");
    c.gift.accounts = state.giftAccounts;

    c.music = c.music || {};
    const musicEnabledEl = $("#music-enabled");
    c.music.enabled = musicEnabledEl ? musicEnabledEl.checked : true;
    c.music.src = val("music-src");
    c.music.title = val("music-title");
    const musicVolumeRaw = val("music-volume");
    const musicVolume = musicVolumeRaw === "" ? NaN : Number(musicVolumeRaw);
    c.music.volume = isFinite(musicVolume) ? Math.max(0, Math.min(1, musicVolume / 100)) : 0.6;
    const musicAutoplayEl = $("#music-autoplay");
    c.music.autoplay = musicAutoplayEl ? musicAutoplayEl.checked : true;

    return c;
  }

  function syncInfo(c) {
    const info = Array.isArray(c.info) ? c.info : [];
    const wedding = c.wedding || {};
    const akad = wedding.akad || {};
    const reception = wedding.reception || {};
    const fallbackName = wedding.venueName || "";
    const fallbackNote = wedding.venueAddress || wedding.venueCity || "";
    const fallbackMap = wedding.mapUrl || "";

    const applyVenue = function (item, schedule) {
      if (!item) return;
      item.value = pickDefined(schedule, "venueName", fallbackName);
      item.note = schedule && (schedule.venueAddress !== undefined || schedule.venueCity !== undefined)
        ? (schedule.venueAddress || schedule.venueCity || "")
        : fallbackNote;
      const map = pickDefined(schedule, "mapUrl", fallbackMap);
      if (map) item.href = map;
    };

    if (info[0]) {
      if (akad.dateShort) info[0].value = akad.dateShort;
      if (akad.timeLabel) info[0].note = akad.timeLabel;
    }
    applyVenue(info[1], akad);
    if (info[2]) {
      if (reception.dateShort) info[2].value = reception.dateShort;
      if (reception.timeLabel) info[2].note = reception.timeLabel;
    }
    applyVenue(info[3], reception);
    c.info = info;
  }

  async function loadConfig() {
    try {
      const result = await api("/api/config");
      state.config = (result && result.config) || {};
    } catch (error) {
      state.config = {};
      setStatus(error.message, "error");
    }
    populateConfig();
  }

  async function saveConfig() {
    if (!state.config) {
      await loadConfig();
    }
    if (!state.config) {
      setStatus("Gagal memuat konfigurasi. Muat ulang halaman lalu coba lagi.", "error");
      return;
    }
    setStatus("Menyimpan...", "loading");
    try {
      const config = collectConfig();
      const result = await api("/api/config", { method: "PUT", body: { config: config } });
      state.config = result && result.config ? result.config : config;
      populateConfig();
      setStatus("Perubahan tersimpan", "success");
    } catch (error) {
      setStatus((error && error.message) || "Gagal menyimpan perubahan.", "error");
    }
  }

  function readAsDataURL(file) {
    return new Promise(function (resolve, reject) {
      const reader = new FileReader();
      reader.onload = function () { resolve(reader.result); };
      reader.onerror = function () { reject(new Error("Gagal membaca file.")); };
      reader.readAsDataURL(file);
    });
  }

  let uploadModePromise = null;

  function getUploadMode() {
    if (!uploadModePromise) {
      uploadModePromise = api("/api/upload-token").then(function (result) {
        return result && result.mode ? result.mode : "none";
      }).catch(function () {
        return "none";
      });
    }
    return uploadModePromise;
  }

  function isLocalUpload() {
    return /^(localhost|127\.0\.0\.1|\[::1\])$/i.test(window.location.hostname);
  }

  function safeFileName(name, fallback) {
    const text = String(name || "").trim();
    const dot = text.lastIndexOf(".");
    const rawBase = dot > 0 ? text.slice(0, dot) : text;
    const base = rawBase.replace(/[^a-z0-9._-]+/gi, "-").replace(/^-+|-+$/g, "").slice(0, 60);
    const ext = dot > 0 ? text.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]+/g, "") : "";
    if (base) return ext ? base + "." + ext : base;
    return fallback || "file";
  }

  function fileContentType(file) {
    if (file.type) return file.type;
    const match = /\.([a-z0-9]+)$/i.exec(String(file.name || ""));
    const ext = match ? match[1].toLowerCase() : "";
    return {
      mp3: "audio/mpeg",
      m4a: "audio/mp4",
      ogg: "audio/ogg",
      oga: "audio/ogg",
      wav: "audio/wav",
      wave: "audio/wav",
      aac: "audio/aac",
      webm: "audio/webm",
      flac: "audio/flac",
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      webp: "image/webp",
      gif: "image/gif",
      svg: "image/svg+xml"
    }[ext] || "";
  }

  async function uploadViaClient(file, kind) {
    const lib = window.VercelBlob;
    if (!lib || isLocalUpload()) return null;

    const mode = await getUploadMode();
    if (mode === "none") {
      throw new Error("Unggah file besar belum aktif. Hubungkan Blob store ke project Vercel.");
    }

    const folder = kind === "music" ? "music/" : "uploads/";
    const fallback = kind === "music" ? "lagu.mp3" : "gambar.jpg";
    const pathname = folder + Date.now() + "-" + safeFileName(file.name, fallback);
    const options = {
      access: "public",
      handleUploadUrl: "/api/upload-token",
      clientPayload: JSON.stringify({ kind: kind }),
      multipart: file.size > 4 * 1024 * 1024,
      contentType: fileContentType(file) || undefined
    };

    let blob;
    if (mode === "presigned" && typeof lib.uploadPresigned === "function") {
      blob = await lib.uploadPresigned(pathname, file, options);
    } else if (mode === "token" && typeof lib.upload === "function") {
      blob = await lib.upload(pathname, file, options);
    } else {
      throw new Error("Metode unggah tidak tersedia. Muat ulang halaman.");
    }

    if (!blob || !blob.url) throw new Error("Unggah gagal.");
    return blob.url;
  }

  async function uploadToServer(file) {
    let data = await readAsDataURL(file);
    const type = fileContentType(file);
    if (type && /^data:[^,]*;base64,/i.test(data)) {
      data = data.replace(/^data:[^,]*;base64,/i, "data:" + type + ";base64,");
    }
    const result = await api("/api/upload", { method: "POST", body: { filename: file.name, data: data } });
    if (!result || !result.url) throw new Error("Unggah gagal.");
    return result.url;
  }

  async function uploadMedia(file, kind) {
    const url = await uploadViaClient(file, kind);
    if (url) return url;
    if (!isLocalUpload() && file.size > 4 * 1024 * 1024) {
      throw new Error("Unggah file besar belum aktif. Hubungkan Blob store ke project Vercel.");
    }
    return uploadToServer(file);
  }

  async function uploadFile(file) {
    if (!file) throw new Error("Pilih file gambar terlebih dahulu.");
    if (!/^image\//.test(fileContentType(file))) throw new Error("File harus berupa gambar.");
    return uploadMedia(file, "image");
  }

  let cropperEls = null;
  let cropperState = null;

  function getCropperEls() {
    if (!cropperEls) {
      cropperEls = {
        modal: $("#image-cropper"),
        viewport: $("#cropper-viewport"),
        stage: $("#cropper-stage"),
        image: $("#cropper-image"),
        zoom: $("#cropper-zoom"),
        confirm: $("#cropper-confirm"),
        title: $("#image-cropper-title")
      };
    }
    return cropperEls;
  }

  function parseAspect(value, fallback) {
    const match = /^(\d+(?:\.\d+)?)\s*[:/x]\s*(\d+(?:\.\d+)?)$/i.exec(String(value || "").trim());
    const fb = fallback || { w: 4, h: 5 };
    const w = match ? Number(match[1]) : fb.w;
    const h = match ? Number(match[2]) : fb.h;
    if (!(w > 0) || !(h > 0)) return { w: 4, h: 5 };
    return { w: w, h: h };
  }

  function cropOutputSize(aspect) {
    const long = 1400;
    if (aspect.w >= aspect.h) {
      return { w: long, h: Math.max(1, Math.round(long * aspect.h / aspect.w)) };
    }
    return { w: Math.max(1, Math.round(long * aspect.w / aspect.h)), h: long };
  }

  function layoutCropper(resetPan) {
    const els = getCropperEls();
    const s = cropperState;
    if (!s || !s.loaded || !els.stage) return;
    const img = els.image;
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    if (!natW || !natH) return;
    const availableW = (els.viewport && els.viewport.clientWidth) || 320;
    const maxH = Math.max(220, Math.min(window.innerHeight * 0.52, 540));
    let w = availableW;
    let h = w * s.aspect.h / s.aspect.w;
    if (h > maxH) {
      h = maxH;
      w = h * s.aspect.w / s.aspect.h;
    }
    w = Math.max(1, Math.floor(w));
    h = Math.max(1, Math.floor(h));
    els.stage.style.width = w + "px";
    els.stage.style.height = h + "px";
    s.stageW = w;
    s.stageH = h;
    s.baseScale = Math.max(w / natW, h / natH);
    if (resetPan) {
      s.zoom = 1;
      s.panX = 0;
      s.panY = 0;
      if (els.zoom) els.zoom.value = "100";
    }
    renderCropper();
  }

  function renderCropper() {
    const els = getCropperEls();
    const s = cropperState;
    if (!s || !s.loaded || !els.image) return;
    const img = els.image;
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    const scale = s.baseScale * s.zoom;
    const displayW = natW * scale;
    const displayH = natH * scale;
    const maxX = Math.max(0, (displayW - s.stageW) / 2);
    const maxY = Math.max(0, (displayH - s.stageH) / 2);
    s.panX = Math.min(maxX, Math.max(-maxX, s.panX));
    s.panY = Math.min(maxY, Math.max(-maxY, s.panY));
    img.style.width = displayW + "px";
    img.style.height = displayH + "px";
    img.style.left = ((s.stageW - displayW) / 2 + s.panX) + "px";
    img.style.top = ((s.stageH - displayH) / 2 + s.panY) + "px";
  }

  function canvasToFile(canvas, original) {
    const raw = String((original && original.name) || "foto.jpg");
    const dot = raw.lastIndexOf(".");
    const base = safeFileName(dot > 0 ? raw.slice(0, dot) : raw, "foto");
    const name = base + "-crop.jpg";
    const toBlob = typeof canvas.toBlob === "function"
      ? new Promise(function (resolve) { canvas.toBlob(resolve, "image/jpeg", 0.9); })
      : Promise.resolve(null);
    return toBlob.then(function (blob) {
      if (blob) return blob;
      return fetch(canvas.toDataURL("image/jpeg", 0.9)).then(function (response) { return response.blob(); });
    }).then(function (blob) {
      if (!blob || !blob.size) throw new Error("Gagal membuat foto.");
      try {
        return new File([blob], name, { type: "image/jpeg" });
      } catch (error) {
        blob.name = name;
        return blob;
      }
    });
  }

  function cropToFile(s, img) {
    const natW = img.naturalWidth || img.width;
    const natH = img.naturalHeight || img.height;
    const scale = s.baseScale * s.zoom;
    const srcW = s.stageW / scale;
    const srcH = s.stageH / scale;
    let srcX = natW / 2 - s.panX / scale - srcW / 2;
    let srcY = natH / 2 - s.panY / scale - srcH / 2;
    srcX = Math.min(Math.max(0, srcX), Math.max(0, natW - srcW));
    srcY = Math.min(Math.max(0, srcY), Math.max(0, natH - srcH));
    const out = cropOutputSize(s.aspect);
    const canvas = document.createElement("canvas");
    canvas.width = out.w;
    canvas.height = out.h;
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = "high";
    ctx.drawImage(img, srcX, srcY, srcW, srcH, 0, 0, out.w, out.h);
    return canvasToFile(canvas, s.file);
  }

  function cancelCropper() {
    if (cropperState) cropperState.cleanup(null);
  }

  async function confirmCropper() {
    const els = getCropperEls();
    const s = cropperState;
    if (!s || !s.loaded) return;
    if (els.confirm) {
      els.confirm.disabled = true;
      els.confirm.textContent = "Memproses...";
    }
    try {
      const file = await cropToFile(s, els.image);
      s.cleanup(file);
    } catch (error) {
      setStatus(error.message || "Gagal memotong foto.", "error");
    } finally {
      if (els.confirm) {
        els.confirm.disabled = false;
        els.confirm.textContent = "Konfirmasi";
      }
    }
  }

  function openCropper(file, aspect) {
    const els = getCropperEls();
    if (!els.modal || !els.stage || !els.image) return Promise.resolve(file);
    if (cropperState) return Promise.reject(new Error("Sedang menyesuaikan foto lain."));
    return new Promise(function (resolve) {
      const objectUrl = URL.createObjectURL(file);
      const cleanup = function (result) {
        const el = getCropperEls();
        el.image.onload = null;
        el.image.onerror = null;
        el.image.removeAttribute("src");
        if (el.zoom) el.zoom.value = "100";
        URL.revokeObjectURL(objectUrl);
        cropperState = null;
        closeModal("image-cropper");
        resolve(result);
      };
      cropperState = {
        file: file,
        aspect: aspect,
        cleanup: cleanup,
        loaded: false,
        stageW: 0,
        stageH: 0,
        baseScale: 1,
        zoom: 1,
        panX: 0,
        panY: 0,
        drag: null
      };
      if (els.title) els.title.textContent = "Sesuaikan Foto";
      openModal("image-cropper");
      els.image.onload = function () {
        if (!cropperState) return;
        cropperState.loaded = true;
        layoutCropper(true);
      };
      els.image.onerror = function () {
        if (cropperState) cropperState.cleanup(null);
        setStatus("Gagal memuat gambar.", "error");
      };
      els.image.src = objectUrl;
    });
  }

  function initCropper() {
    const els = getCropperEls();
    if (!els.modal || !els.stage || els.modal.dataset.ready) return;
    els.modal.dataset.ready = "1";

    if (els.zoom) {
      els.zoom.addEventListener("input", function () {
        if (!cropperState || !cropperState.loaded) return;
        cropperState.zoom = Math.max(1, Number(this.value) / 100 || 1);
        renderCropper();
      });
    }

    els.stage.addEventListener("pointerdown", function (event) {
      if (!cropperState || !cropperState.loaded) return;
      event.preventDefault();
      cropperState.drag = {
        x: event.clientX,
        y: event.clientY,
        panX: cropperState.panX,
        panY: cropperState.panY
      };
      try { els.stage.setPointerCapture(event.pointerId); } catch (error) { /* ignore */ }
    });

    els.stage.addEventListener("pointermove", function (event) {
      const s = cropperState;
      if (!s || !s.drag) return;
      s.panX = s.drag.panX + (event.clientX - s.drag.x);
      s.panY = s.drag.panY + (event.clientY - s.drag.y);
      renderCropper();
    });

    const endDrag = function () {
      if (cropperState) cropperState.drag = null;
    };
    els.stage.addEventListener("pointerup", endDrag);
    els.stage.addEventListener("pointercancel", endDrag);
    els.stage.addEventListener("lostpointercapture", endDrag);

    els.stage.addEventListener("wheel", function (event) {
      if (!cropperState || !cropperState.loaded) return;
      event.preventDefault();
      const step = event.deltaY < 0 ? 0.12 : -0.12;
      const next = Math.min(4, Math.max(1, cropperState.zoom + step));
      cropperState.zoom = next;
      if (els.zoom) els.zoom.value = String(Math.round(next * 100));
      renderCropper();
    }, { passive: false });

    if (els.confirm) els.confirm.addEventListener("click", confirmCropper);
    $$("[data-crop-cancel]", els.modal).forEach(function (el) {
      el.addEventListener("click", cancelCropper);
    });

    window.addEventListener("resize", function () {
      if (cropperState && cropperState.loaded) layoutCropper(false);
    });
  }

  async function handleImageFile(input) {
    const file = input.files && input.files[0];
    input.value = "";
    if (!file) return;
    if (!/^image\//.test(fileContentType(file))) {
      setStatus("File harus berupa gambar.", "error");
      return;
    }
    const target = document.getElementById(input.dataset.target);
    const preview = document.getElementById(input.dataset.preview);
    let cropped = null;
    try {
      cropped = await openCropper(file, parseAspect(input.dataset.crop));
    } catch (error) {
      setStatus(error.message, "error");
      return;
    }
    if (!cropped) return;
    setStatus("Mengunggah foto...", "loading");
    try {
      const url = await uploadFile(cropped);
      if (target) target.value = url;
      if (preview) preview.src = url;
      setStatus("Foto diunggah", "success");
    } catch (error) {
      setStatus(error.message, "error");
    }
  }

  let musicPreview = null;

  function stopMusicPreview() {
    if (!musicPreview) return;
    try { musicPreview.pause(); } catch (error) { /* ignore */ }
    musicPreview = null;
  }

  function testMusic() {
    if (musicPreview) {
      stopMusicPreview();
      setStatus("Pratinjau musik dihentikan", "success");
      return;
    }
    const src = val("music-src");
    if (!src) {
      setStatus("Unggah file lagu terlebih dahulu.", "error");
      return;
    }
    const audio = new Audio(src);
    audio.loop = true;
    const volumeRaw = val("music-volume");
    const volumeValue = volumeRaw === "" ? NaN : Number(volumeRaw);
    audio.volume = isFinite(volumeValue) ? Math.max(0, Math.min(1, volumeValue / 100)) : 0.6;
    const playPromise = audio.play();
    if (playPromise && playPromise.catch) {
      playPromise.catch(function () {
        setStatus("Lagu tidak dapat diputar. Coba unggah ulang file lagu.", "error");
        if (musicPreview === audio) musicPreview = null;
      });
    }
    musicPreview = audio;
    setStatus("Memutar pratinjau...", "loading");
  }

  function clearMusic() {
    stopMusicPreview();
    setVal("music-src", "");
    const fileInput = $("#music-file");
    if (fileInput) fileInput.value = "";
    setStatus("Lagu dihapus. Simpan perubahan untuk menerapkan.", "success");
  }

  async function handleMusicFile(input) {
    const file = input.files && input.files[0];
    if (!file) return;
    if (!/^audio\//.test(fileContentType(file))) {
      setStatus("File harus berupa audio.", "error");
      input.value = "";
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      setStatus("Ukuran audio maksimal 10 MB.", "error");
      input.value = "";
      return;
    }
    setStatus("Mengunggah lagu...", "loading");
    try {
      const url = await uploadMedia(file, "music");
      setVal("music-src", url);
      setStatus("Lagu diunggah", "success");
    } catch (error) {
      setStatus(error.message, "error");
    }
    input.value = "";
  }

  async function copyText(text) {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
    } catch (error) {
      const field = document.createElement("textarea");
      field.value = text;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.opacity = "0";
      document.body.appendChild(field);
      field.select();
      try { document.execCommand("copy"); } catch (err) { /* ignore */ }
      document.body.removeChild(field);
    }
  }

  function openModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.hidden = false;
    document.body.style.overflow = "hidden";
  }

  function closeModal(id) {
    const modal = document.getElementById(id);
    if (!modal) return;
    modal.hidden = true;
    document.body.style.overflow = "";
  }

  async function loadRsvps() {
    const wrap = $("#rsvp-list");
    if (wrap) wrap.innerHTML = '<p class="empty">Memuat RSVP...</p>';
    try {
      const list = await api("/api/rsvps");
      state.rsvps = Array.isArray(list) ? list : [];
      renderRsvps();
    } catch (error) {
      setStatus(error.message, "error");
      if (wrap) wrap.innerHTML = '<p class="empty">Gagal memuat RSVP.</p>';
    }
  }

  function renderRsvps() {
    const wrap = $("#rsvp-list");
    if (!wrap) return;
    if (!state.rsvps.length) {
      wrap.innerHTML = '<p class="empty">Belum ada RSVP yang masuk.</p>';
      return;
    }
    const sorted = state.rsvps.slice().sort(function (a, b) {
      return new Date(b.submittedAt || 0) - new Date(a.submittedAt || 0);
    });
    wrap.innerHTML = sorted.map(function (item) {
      const attended = item.attendance !== "declined";
      const tag = attended
        ? '<span class="tag tag--on">Hadir</span>'
        : '<span class="tag tag--off">Tidak hadir</span>';
      const guests = attended && item.guests ? " · " + item.guests + " orang" : "";
      return '<article class="list-item" data-rsvp-id="' + esc(item.id) + '">' +
        '<div class="list-item__main">' +
        '<p class="list-item__title">' + esc(item.name) + '</p>' +
        '<p class="list-item__meta">' + tag + esc(guests) + ' · ' + esc(formatDateTime(item.submittedAt)) + '</p>' +
        (item.message ? '<p class="list-item__message">' + esc(item.message) + '</p>' : '') +
        '</div>' +
        '<div class="list-item__actions">' +
        '<button type="button" class="btn btn--ghost btn--sm" data-rsvp-edit="' + esc(item.id) + '">Edit</button>' +
        '<button type="button" class="btn btn--danger btn--sm" data-rsvp-delete="' + esc(item.id) + '">Hapus</button>' +
        '</div>' +
        '</article>';
    }).join("");
  }

  function openRsvpEditor(id) {
    const item = state.rsvps.find(function (r) { return r.id === id; });
    if (!item) return;
    setVal("rsvp-edit-id", item.id);
    setVal("rsvp-edit-name", item.name);
    setVal("rsvp-edit-attendance", item.attendance === "declined" ? "declined" : "accepted");
    setVal("rsvp-edit-guests", item.guests != null ? item.guests : 0);
    setVal("rsvp-edit-message", item.message);
    setVal("rsvp-edit-date", toDateTimeLocal(item.submittedAt));
    openModal("rsvp-editor");
  }

  async function saveRsvpEdit() {
    const id = val("rsvp-edit-id");
    if (!id) return;
    const name = val("rsvp-edit-name");
    if (name.length < 2) {
      setStatus("Nama minimal 2 karakter.", "error");
      return;
    }
    const payload = {
      name: name,
      attendance: val("rsvp-edit-attendance") === "declined" ? "declined" : "accepted",
      guests: Number(val("rsvp-edit-guests")) || 0,
      message: val("rsvp-edit-message")
    };
    const date = val("rsvp-edit-date");
    if (date) payload.submittedAt = new Date(date).toISOString();
    try {
      setStatus("Menyimpan RSVP...", "loading");
      const result = await api("/api/rsvps/" + encodeURIComponent(id), { method: "PUT", body: payload });
      const index = state.rsvps.findIndex(function (r) { return r.id === id; });
      if (index !== -1 && result && result.rsvp) state.rsvps[index] = result.rsvp;
      renderRsvps();
      closeModal("rsvp-editor");
      setStatus("RSVP diperbarui", "success");
    } catch (error) {
      setStatus(error.message, "error");
    }
  }

  async function deleteRsvp(id) {
    const item = state.rsvps.find(function (r) { return r.id === id; });
    const label = item ? item.name : "RSVP ini";
    if (!window.confirm('Hapus RSVP dari "' + label + '"?')) return;
    try {
      await api("/api/rsvps/" + encodeURIComponent(id), { method: "DELETE" });
      state.rsvps = state.rsvps.filter(function (r) { return r.id !== id; });
      renderRsvps();
      setStatus("RSVP dihapus", "success");
    } catch (error) {
      setStatus(error.message, "error");
    }
  }

  async function loadGuests() {
    const wrap = $("#guest-list");
    if (wrap) wrap.innerHTML = '<p class="empty">Memuat tamu...</p>';
    try {
      const list = await api("/api/guests");
      state.guests = Array.isArray(list) ? list : [];
      renderGuests();
    } catch (error) {
      setStatus(error.message, "error");
      if (wrap) wrap.innerHTML = '<p class="empty">Gagal memuat tamu.</p>';
    }
  }

  function renderGuests() {
    const wrap = $("#guest-list");
    if (!wrap) return;
    if (!state.guests.length) {
      wrap.innerHTML = '<p class="empty">Belum ada tamu undangan.</p>';
      return;
    }
    wrap.innerHTML = state.guests.map(function (guest) {
      return '<article class="list-item" data-guest-id="' + esc(guest.id) + '">' +
        '<div class="list-item__main">' +
        '<p class="list-item__title">' + esc(guest.name) + '</p>' +
        '<p class="list-item__meta">' + esc(guest.address || "Tanpa keterangan") + '</p>' +
        '<div class="link-row">' +
        '<input type="text" readonly value="' + esc(guest.link) + '">' +
        '<button type="button" class="btn btn--ghost btn--sm" data-guest-copy="' + esc(guest.id) + '">Salin</button>' +
        '</div>' +
        '</div>' +
        '<div class="list-item__actions">' +
        '<button type="button" class="btn btn--ghost btn--sm" data-guest-edit="' + esc(guest.id) + '">Edit</button>' +
        '<button type="button" class="btn btn--danger btn--sm" data-guest-delete="' + esc(guest.id) + '">Hapus</button>' +
        '</div>' +
        '</article>';
    }).join("");
  }

  async function addGuest() {
    const name = val("guest-name");
    if (name.length < 2) {
      setStatus("Nama tamu minimal 2 karakter.", "error");
      return;
    }
    try {
      setStatus("Menambahkan tamu...", "loading");
      const result = await api("/api/guests", {
        method: "POST",
        body: { name: name, address: val("guest-address") }
      });
      if (result && result.guest) state.guests.push(result.guest);
      setVal("guest-name", "");
      setVal("guest-address", "");
      renderGuests();
      setStatus("Tamu ditambahkan", "success");
    } catch (error) {
      setStatus(error.message, "error");
    }
  }

  function openGuestEditor(id) {
    const guest = state.guests.find(function (g) { return g.id === id; });
    if (!guest) return;
    setVal("guest-edit-id", guest.id);
    setVal("guest-edit-name", guest.name);
    setVal("guest-edit-address", guest.address);
    openModal("guest-editor");
  }

  async function saveGuestEdit() {
    const id = val("guest-edit-id");
    if (!id) return;
    const name = val("guest-edit-name");
    if (name.length < 2) {
      setStatus("Nama tamu minimal 2 karakter.", "error");
      return;
    }
    try {
      setStatus("Menyimpan tamu...", "loading");
      const result = await api("/api/guests/" + encodeURIComponent(id), {
        method: "PUT",
        body: { name: name, address: val("guest-edit-address") }
      });
      const index = state.guests.findIndex(function (g) { return g.id === id; });
      if (index !== -1 && result && result.guest) state.guests[index] = result.guest;
      renderGuests();
      closeModal("guest-editor");
      setStatus("Tamu diperbarui", "success");
    } catch (error) {
      setStatus(error.message, "error");
    }
  }

  async function deleteGuest(id) {
    const guest = state.guests.find(function (g) { return g.id === id; });
    const label = guest ? guest.name : "tamu ini";
    if (!window.confirm('Hapus tamu "' + label + '"?')) return;
    try {
      await api("/api/guests/" + encodeURIComponent(id), { method: "DELETE" });
      state.guests = state.guests.filter(function (g) { return g.id !== id; });
      renderGuests();
      setStatus("Tamu dihapus", "success");
    } catch (error) {
      setStatus(error.message, "error");
    }
  }

  function initNavigation() {
    $("#page-nav").addEventListener("click", function (event) {
      const btn = event.target.closest(".nav-item");
      if (btn) showPage(btn.dataset.page);
    });

    $("#save-config").addEventListener("click", saveConfig);
    $("#client-save").addEventListener("click", saveClient);
    $("#client-delete").addEventListener("click", deleteClient);
    $("#album-add").addEventListener("click", function () {
      state.album.push({ src: "", alt: "", caption: "" });
      renderAlbum();
    });
    $("#gift-add").addEventListener("click", function () {
      state.giftAccounts.push({ bank: "", number: "", holder: "" });
      renderGiftAccounts();
    });
    $("#rsvp-refresh").addEventListener("click", loadRsvps);
    $("#guest-refresh").addEventListener("click", loadGuests);
    $("#guest-add").addEventListener("click", addGuest);
    $("#rsvp-edit-save").addEventListener("click", saveRsvpEdit);
    $("#guest-edit-save").addEventListener("click", saveGuestEdit);
    $("#music-test").addEventListener("click", testMusic);
    $("#music-clear").addEventListener("click", clearMusic);
    $("#music-file").addEventListener("change", function () {
      handleMusicFile(this);
    });
  }

  async function loadClient() {
    try {
      const result = await api("/api/client");
      state.client = (result && result.client) || null;
      renderClient();
    } catch (error) {
      setStatus(error.message, "error");
    }
  }

  function renderClient() {
    const c = state.client;
    const nameEl = $("#client-name");
    const usernameEl = $("#client-username");
    const passwordEl = $("#client-password");
    const deleteBtn = $("#client-delete");
    const saveBtn = $("#client-save");
    const currentEl = $("#client-current");
    const titleEl = $("#client-card-title");
    const hintEl = $("#client-password-hint");

    if (nameEl) nameEl.value = c ? c.name : "";
    if (usernameEl) usernameEl.value = c ? c.username : "";
    if (passwordEl) passwordEl.value = "";
    if (deleteBtn) deleteBtn.hidden = !c;
    if (saveBtn) saveBtn.textContent = c ? "Perbarui Client" : "Tambah Client";
    if (titleEl) titleEl.textContent = c ? "Kelola Client" : "Tambah Client";
    if (currentEl) currentEl.textContent = c ? "Client aktif: " + c.name + " (@" + c.username + ")" : "Belum ada client.";
    if (hintEl) hintEl.textContent = c ? "Kosongkan jika password tidak diubah." : "Minimal 6 karakter.";
  }

  async function saveClient() {
    const name = val("client-name");
    const username = val("client-username");
    const password = $("#client-password") ? $("#client-password").value : "";

    if (name.length < 2) {
      setStatus("Nama client minimal 2 karakter.", "error");
      return;
    }
    if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
      setStatus("Username 3-32 karakter, hanya huruf, angka, titik, garis bawah, atau strip.", "error");
      return;
    }
    if (!state.client && password.length < 6) {
      setStatus("Password client minimal 6 karakter.", "error");
      return;
    }
    if (state.client && password && password.length < 6) {
      setStatus("Password client minimal 6 karakter.", "error");
      return;
    }

    setStatus("Menyimpan client...", "loading");
    try {
      const body = { name: name, username: username };
      if (password) body.password = password;
      let result;
      if (state.client) {
        result = await api("/api/client", { method: "PUT", body: body });
      } else {
        result = await api("/api/client", { method: "POST", body: body });
      }
      state.client = (result && result.client) || null;
      renderClient();
      setStatus(state.client ? "Client tersimpan" : "Client disimpan", "success");
    } catch (error) {
      setStatus(error.message, "error");
    }
  }

  async function deleteClient() {
    if (!state.client) return;
    if (!window.confirm("Hapus akun client " + state.client.name + "?")) return;
    setStatus("Menghapus client...", "loading");
    try {
      await api("/api/client", { method: "DELETE" });
      state.client = null;
      renderClient();
      setStatus("Client dihapus", "success");
    } catch (error) {
      setStatus(error.message, "error");
    }
  }

  function initDelegatedEvents() {
    document.addEventListener("input", function (event) {
      const input = event.target;
      if (input.matches && input.matches("[data-preview]") && input.type !== "file") {
        const img = document.getElementById(input.dataset.preview);
        if (img) img.src = input.value;
      }
    });

    document.addEventListener("change", function (event) {
      const input = event.target;
      if (input.matches && input.matches("[data-image-file]")) {
        handleImageFile(input);
      }
    });

    ["akad-date", "akad-time-start", "akad-time-end", "reception-date", "reception-time-start", "reception-time-end"].forEach(function (id) {
      const field = document.getElementById(id);
      if (field) field.addEventListener("input", updateDateHint);
    });

    $("#album-list").addEventListener("input", function (event) {
      const input = event.target;
      if (!input.matches("[data-album-field]")) return;
      const index = Number(input.dataset.index);
      const item = state.album[index];
      if (item) item[input.dataset.albumField] = input.value;
    });

    $("#album-list").addEventListener("click", function (event) {
      const btn = event.target.closest("[data-album-remove]");
      if (!btn) return;
      state.album.splice(Number(btn.dataset.albumRemove), 1);
      renderAlbum();
    });

    $("#album-list").addEventListener("change", async function (event) {
      const input = event.target;
      if (!input.matches("[data-album-upload]")) return;
      const index = Number(input.dataset.albumUpload);
      const file = input.files && input.files[0];
      input.value = "";
      if (!file) return;
      if (!/^image\//.test(fileContentType(file))) {
        setStatus("File harus berupa gambar.", "error");
        return;
      }
      let cropped = null;
      try {
        cropped = await openCropper(file, parseAspect(input.dataset.crop));
      } catch (error) {
        setStatus(error.message, "error");
        return;
      }
      if (!cropped) return;
      setStatus("Mengunggah foto...", "loading");
      try {
        const url = await uploadFile(cropped);
        if (state.album[index]) state.album[index].src = url;
        renderAlbum();
        setStatus("Foto diunggah", "success");
      } catch (error) {
        setStatus(error.message, "error");
      }
    });

    $("#gift-accounts").addEventListener("input", function (event) {
      const input = event.target;
      if (!input.matches("[data-gift-field]")) return;
      const index = Number(input.dataset.index);
      const item = state.giftAccounts[index];
      if (item) item[input.dataset.giftField] = input.value;
    });

    $("#gift-accounts").addEventListener("click", function (event) {
      const btn = event.target.closest("[data-gift-remove]");
      if (!btn) return;
      state.giftAccounts.splice(Number(btn.dataset.giftRemove), 1);
      renderGiftAccounts();
    });

    $("#rsvp-list").addEventListener("click", function (event) {
      const edit = event.target.closest("[data-rsvp-edit]");
      if (edit) return openRsvpEditor(edit.dataset.rsvpEdit);
      const del = event.target.closest("[data-rsvp-delete]");
      if (del) return deleteRsvp(del.dataset.rsvpDelete);
    });

    $("#guest-list").addEventListener("click", function (event) {
      const copy = event.target.closest("[data-guest-copy]");
      if (copy) {
        const guest = state.guests.find(function (g) { return g.id === copy.dataset.guestCopy; });
        if (guest) copyText(guest.link).then(function () { setStatus("Link disalin", "success"); });
        return;
      }
      const edit = event.target.closest("[data-guest-edit]");
      if (edit) return openGuestEditor(edit.dataset.guestEdit);
      const del = event.target.closest("[data-guest-delete]");
      if (del) return deleteGuest(del.dataset.guestDelete);
    });

    document.addEventListener("click", function (event) {
      const closer = event.target.closest("[data-close-modal]");
      if (closer) closeModal(closer.dataset.closeModal);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape") {
        closeModal("rsvp-editor");
        closeModal("guest-editor");
        if (cropperState) cancelCropper();
      }
    });
  }

  async function init() {
    initNavigation();
    initCropper();
    initDelegatedEvents();
    $("#login-form").addEventListener("submit", handleLogin);
    $("#logout").addEventListener("click", handleLogout);
    await bootstrap();
  }

  async function bootstrap() {
    try {
      const me = await api("/api/me");
      state.user = me.user;
      await startDashboard();
    } catch (error) {
      showLogin();
    }
  }

  async function startDashboard() {
    const user = state.user;
    if (!user) return showLogin();
    $("#login-view").hidden = true;
    $("#app-view").hidden = false;
    $("#brand-name").textContent = user.name || user.username || "Dashboard";
    $("#brand-mark").textContent = initial(user.name || user.username) || "D";
    $("#brand-role").textContent = user.role === "developer" ? "Developer" : "Client";
    const isDev = user.role === "developer";
    $$("[data-developer-only]").forEach(function (el) { el.hidden = !isDev; });
    $("#logout").hidden = false;

    if (isDev) {
      await loadConfig();
      showPage("couple");
    } else {
      showPage("guests");
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }

  function showLogin() {
    state.user = null;
    state.config = null;
    $("#login-view").hidden = false;
    $("#app-view").hidden = true;
    $("#login-error").textContent = "";
    $("#login-username").value = "";
    $("#login-password").value = "";
  }

  async function handleLogin(event) {
    event.preventDefault();
    const username = $("#login-username").value.trim();
    const password = $("#login-password").value;
    const errorEl = $("#login-error");
    errorEl.textContent = "";
    if (!username || !password) {
      errorEl.textContent = "Username dan password wajib diisi.";
      return;
    }
    const button = $("#login-submit");
    button.disabled = true;
    button.textContent = "Memproses...";
    try {
      const result = await api("/api/login", { method: "POST", body: { username, password } });
      state.user = result.user;
      await startDashboard();
    } catch (error) {
      $("#login-error").textContent = error.message || "Login gagal.";
    } finally {
      button.disabled = false;
      button.textContent = "Masuk";
    }
  }

  async function handleLogout() {
    try { await api("/api/logout", { method: "POST" }); } catch (e) { /* ignore */ }
    state.user = null;
    state.config = null;
    showLogin();
  }

  // End of script
})();
