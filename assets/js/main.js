(function () {
  "use strict";

  var cfg = window.WEDDING_CONFIG;
  if (!cfg) {
    if (window.console) window.console.error("Konfigurasi pernikahan tidak ditemukan.");
    return;
  }

  var $ = function (selector, context) {
    return (context || document).querySelector(selector);
  };
  var $$ = function (selector, context) {
    return Array.prototype.slice.call((context || document).querySelectorAll(selector));
  };
  var prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function getPath(object, path) {
    return path.split(".").reduce(function (value, key) {
      return value === null || value === undefined ? undefined : value[key];
    }, object);
  }

  function escapeHTML(value) {
    return String(value === null || value === undefined ? "" : value).replace(/[&<>"']/g, function (character) {
      return {
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
      }[character];
    });
  }

  function icon(name, className) {
    return '<svg class="icon ' + (className || "") + '" aria-hidden="true"><use href="#icon-' + escapeHTML(name) + '"></use></svg>';
  }

  function bindContent() {
    $$("[data-bind]").forEach(function (element) {
      var value = getPath(cfg, element.getAttribute("data-bind"));
      if (value !== undefined && value !== null) {
        element.textContent = value;
      }
    });

    $$("[data-bind-src]").forEach(function (element) {
      var value = getPath(cfg, element.getAttribute("data-bind-src"));
      if (value) element.setAttribute("src", value);
    });

    $$("[data-bind-alt]").forEach(function (element) {
      var value = getPath(cfg, element.getAttribute("data-bind-alt"));
      if (value) element.setAttribute("alt", value);
    });

    $$("[data-bind-datetime]").forEach(function (element) {
      var value = getPath(cfg, element.getAttribute("data-bind-datetime"));
      if (value) element.setAttribute("datetime", value);
    });

    $$("[data-year]").forEach(function (element) {
      element.textContent = new Date().getFullYear();
    });
  }

  function renderInfo() {
    var grid = $("#info-grid");
    if (!grid) return;

    grid.innerHTML = cfg.info.map(function (item, index) {
      return (
        '<article class="info__item" data-reveal style="--reveal-delay: ' + index * 80 + 'ms">' +
          '<span class="info__icon" aria-hidden="true">' + icon(item.icon) + "</span>" +
          '<p class="info__label">' + escapeHTML(item.label) + "</p>" +
          '<p class="info__value">' + escapeHTML(item.value) + "</p>" +
          (item.note ? '<p class="info__note">' + escapeHTML(item.note) + "</p>" : "") +
          (item.href
            ? '<a class="info__link" href="' + escapeHTML(item.href) + '" target="_blank" rel="noopener">' +
                escapeHTML(item.linkLabel || "Lihat peta") + icon("arrow") +
              "</a>"
            : "") +
        "</article>"
      );
    }).join("");
  }

  function renderTimeline() {
    var timeline = $("#timeline");
    if (!timeline) return;

    timeline.innerHTML = cfg.timeline.map(function (item, index) {
      return (
        '<article class="timeline__item" data-reveal style="--reveal-delay: ' + index * 90 + 'ms">' +
          '<span class="timeline__icon" aria-hidden="true">' + icon(item.icon) + "</span>" +
          '<p class="timeline__time">' + escapeHTML(item.time) + "</p>" +
          '<h3 class="timeline__title">' + escapeHTML(item.title) + "</h3>" +
          '<p class="timeline__place">' + escapeHTML(item.place) + "</p>" +
        "</article>"
      );
    }).join("");
  }

  function renderStoryMoments() {
    var container = $("#story-moments");
    if (!container) return;

    container.innerHTML = cfg.story.moments.map(function (moment) {
      return (
        '<div class="story__moment">' +
          '<span class="moment__year">' + escapeHTML(moment.year) + "</span>" +
          '<span class="moment__title">' + escapeHTML(moment.title) + "</span>" +
          '<span class="moment__place">' + escapeHTML(moment.place) + "</span>" +
        "</div>"
      );
    }).join("");
  }

  function renderPrewedding() {
    var container = $("#prewedding-grid");
    if (!container || !cfg.prewedding || !cfg.prewedding.photos) return;

    container.innerHTML = cfg.prewedding.photos.map(function (photo, index) {
      return (
        '<figure class="album__item" data-reveal style="--reveal-delay: ' + (index * 70) + 'ms">' +
          '<img src="' + escapeHTML(photo.src) + '" alt="' + escapeHTML(photo.alt) + '" loading="lazy" decoding="async">' +
          '<figcaption class="album__caption">' +
            '<span class="album__index">' + String(index + 1).padStart(2, "0") + "</span>" +
            '<span class="album__caption-text">' + escapeHTML(photo.caption) + "</span>" +
          "</figcaption>" +
        "</figure>"
      );
    }).join("");
  }

  function initCountdown() {
    var target = new Date(cfg.wedding.isoDate).getTime();
    if (Number.isNaN(target)) return;

    var units = {
      days: $('[data-countdown="days"]'),
      hours: $('[data-countdown="hours"]'),
      minutes: $('[data-countdown="minutes"]'),
      seconds: $('[data-countdown="seconds"]')
    };
    var title = $(".countdown__title");

    function setUnit(key, value) {
      if (units[key]) units[key].textContent = value;
    }

    function update() {
      var distance = target - Date.now();

      if (distance <= 0) {
        setUnit("days", "000");
        setUnit("hours", "00");
        setUnit("minutes", "00");
        setUnit("seconds", "00");
        if (title) title.textContent = "Hari ini hari bahagia";
        return;
      }

      var days = Math.floor(distance / 86400000);
      var hours = Math.floor((distance % 86400000) / 3600000);
      var minutes = Math.floor((distance % 3600000) / 60000);
      var seconds = Math.floor((distance % 60000) / 1000);

      setUnit("days", String(days).padStart(3, "0"));
      setUnit("hours", String(hours).padStart(2, "0"));
      setUnit("minutes", String(minutes).padStart(2, "0"));
      setUnit("seconds", String(seconds).padStart(2, "0"));
    }

    update();
    window.setInterval(update, 1000);
  }

  function initHeader() {
    var header = $("#site-header");
    if (!header) return;

    var ticking = false;
    function update() {
      header.classList.toggle("is-scrolled", window.scrollY > 24);
      ticking = false;
    }
    window.addEventListener("scroll", function () {
      if (!ticking) {
        window.requestAnimationFrame(update);
        ticking = true;
      }
    }, { passive: true });
    update();
  }

  function initNavigation() {
    var header = $("#site-header");
    var toggle = $(".nav-toggle");
    var nav = $("#site-nav");
    if (!header || !toggle || !nav) return;

    var navOpen = false;

    function setNav(open, moveFocus) {
      navOpen = open;
      document.body.classList.toggle("nav-open", open);
      toggle.setAttribute("aria-expanded", String(open));
      toggle.setAttribute("aria-label", open ? "Tutup menu" : "Buka menu");

      if (open) {
        window.requestAnimationFrame(function () {
          var firstLink = nav.querySelector("a");
          if (firstLink) firstLink.focus();
        });
      } else if (moveFocus !== false) {
        toggle.focus();
      }
    }

    toggle.addEventListener("click", function () {
      setNav(!navOpen);
    });

    nav.addEventListener("click", function (event) {
      if (event.target === nav) setNav(false);
    });

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && navOpen) setNav(false);
    });

    var desktop = window.matchMedia("(min-width: 881px)");
    var onDesktop = function (event) {
      if (event.matches && navOpen) setNav(false, false);
    };
    if (desktop.addEventListener) desktop.addEventListener("change", onDesktop);
    else if (desktop.addListener) desktop.addListener(onDesktop);

    document.addEventListener("click", function (event) {
      var link = event.target.closest ? event.target.closest('a[href^="#"]') : null;
      if (!link) return;

      var hash = link.getAttribute("href");
      if (!hash || hash === "#") return;

      var target;
      try {
        target = document.querySelector(hash);
      } catch (error) {
        return;
      }
      if (!target) return;

      event.preventDefault();
      if (navOpen) setNav(false, false);

      var offset = header.offsetHeight;
      var top = target.getBoundingClientRect().top + window.pageYOffset - offset + 1;
      window.scrollTo({
        top: Math.max(top, 0),
        behavior: prefersReduced ? "auto" : "smooth"
      });

      try {
        window.history.replaceState(null, "", hash);
      } catch (error) {
        /* ignored for local file previews */
      }
    });
  }

  function initActiveNavigation() {
    var links = $$("[data-nav]");
    if (!links.length || !("IntersectionObserver" in window)) return;

    var sectionMap = new Map();
    links.forEach(function (link) {
      var section = document.querySelector(link.getAttribute("href"));
      if (section) sectionMap.set(section, link);
    });
    if (!sectionMap.size) return;

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        links.forEach(function (link) {
          link.removeAttribute("aria-current");
        });
        var active = sectionMap.get(entry.target);
        if (active) active.setAttribute("aria-current", "page");
      });
    }, { rootMargin: "-45% 0px -50% 0px", threshold: 0 });

    sectionMap.forEach(function (_, section) {
      observer.observe(section);
    });
  }

  function initReveal() {
    var items = $$("[data-reveal]");
    if (!items.length) return;

    if (prefersReduced || !("IntersectionObserver" in window)) {
      items.forEach(function (item) {
        item.classList.add("is-visible");
      });
      return;
    }

    var observer = new IntersectionObserver(function (entries, currentObserver) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("is-visible");
        currentObserver.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });

    items.forEach(function (item) {
      observer.observe(item);
    });
  }

  var activeModal = null;
  var lastFocus = null;

  function getFocusable(container) {
    return $$(
      'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      container
    ).filter(function (element) {
      return element.offsetParent !== null;
    });
  }

  function openModal(id, trigger) {
    var modal = document.getElementById(id);
    if (!modal) return;

    if (activeModal && activeModal !== modal) {
      closeModal(activeModal, false);
    }

    lastFocus = trigger || document.activeElement;
    activeModal = modal;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    document.body.classList.add("modal-open");

    window.setTimeout(function () {
      var dialog = $(".modal__dialog", modal);
      var focusable = getFocusable(dialog);
      if (focusable.length) focusable[0].focus();
      else if (dialog) {
        dialog.setAttribute("tabindex", "-1");
        dialog.focus();
      }
    }, 80);
  }

  function closeModal(modal, restoreFocus) {
    var target = modal || activeModal;
    if (!target) return;

    target.classList.remove("is-open");
    target.setAttribute("aria-hidden", "true");
    if (activeModal === target) activeModal = null;

    if (!$(".modal.is-open")) {
      document.body.classList.remove("modal-open");
    }

    if (restoreFocus !== false && lastFocus) {
      lastFocus.focus();
    }
    lastFocus = null;
  }

  function initModals() {
    $$("[data-modal-close]").forEach(function (element) {
      element.addEventListener("click", function () {
        closeModal(element.closest(".modal"));
      });
    });

    $$("[data-open-rsvp]").forEach(function (button) {
      button.addEventListener("click", function () {
        showRSVPForm();
        openModal("rsvp-modal", button);
      });
    });

    document.addEventListener("keydown", function (event) {
      if (!activeModal) return;

      if (event.key === "Escape") {
        event.preventDefault();
        closeModal(activeModal);
        return;
      }

      if (event.key !== "Tab") return;

      var dialog = $(".modal__dialog", activeModal);
      if (!dialog) return;
      var focusable = getFocusable(dialog);
      if (!focusable.length) return;

      var first = focusable[0];
      var last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });
  }

  var form, formView, successView, submitButton, statusElement, guestSelect, attendanceInputs;

  function initRSVP() {
    form = $("#rsvp-form");
    if (!form) return;

    formView = $("#rsvp-form-view");
    successView = $("#rsvp-success");
    submitButton = $("#rsvp-submit");
    statusElement = $("#rsvp-form-status");
    guestSelect = $("#rsvp-guests");
    attendanceInputs = $$('input[name="attendance"]', form);

    if (guestSelect) guestSelect.setAttribute("aria-describedby", "error-guests");
    attendanceInputs.forEach(function (input) {
      input.setAttribute("aria-describedby", "error-attendance");
    });

    var demoMode = !cfg.rsvp.endpoint;

    $$("[data-demo-note]").forEach(function (element) {
      element.hidden = !demoMode;
      if (!demoMode) return;
      if (element.classList.contains("demo-badge")) {
        element.textContent = cfg.rsvp.shortDemo;
      } else if (element.classList.contains("form__disclaimer")) {
        element.textContent = cfg.rsvp.demoNote;
      }
    });

    var shortDemo = $("[data-rsvp-mode]");
    if (shortDemo) {
      shortDemo.hidden = !demoMode;
      shortDemo.textContent = cfg.rsvp.shortDemo;
    }

    form.addEventListener("submit", handleRSVPSubmit);
    ["input", "change"].forEach(function (eventName) {
      form.addEventListener(eventName, function (event) {
        var field = event.target.closest("[data-field]");
        if (field) setFieldError(field.getAttribute("data-field"), "");
        if (statusElement) {
          statusElement.textContent = "";
          statusElement.classList.remove("is-success");
        }
      });
    });
  }

  function delay(milliseconds) {
    return new Promise(function (resolve) {
      window.setTimeout(resolve, milliseconds);
    });
  }

  function getAttendance() {
    var selected = attendanceInputs.filter(function (input) {
      return input.checked;
    })[0];
    return selected ? selected.value : "";
  }

  function setFieldError(name, message) {
    if (!form) return;
    var field = form.querySelector('[data-field="' + name + '"]');
    var error = form.querySelector('[data-error="' + name + '"]');

    if (field) field.classList.toggle("is-invalid", Boolean(message));
    if (error) error.textContent = message || "";

    if (field) {
      $$("input, select, textarea", field).forEach(function (input) {
        if (message) input.setAttribute("aria-invalid", "true");
        else input.removeAttribute("aria-invalid");
      });
    }
  }

  function validateRSVP() {
    var errors = {};
    var nameInput = $("#rsvp-name");
    var phoneInput = $("#rsvp-phone");
    var messageInput = $("#rsvp-message");
    var dietaryInput = $("#rsvp-dietary");

    var name = nameInput ? nameInput.value.trim() : "";
    var phone = phoneInput ? phoneInput.value.trim() : "";
    var attendance = getAttendance();
    var guests = guestSelect ? Number(guestSelect.value) : 0;
    var message = messageInput ? messageInput.value.trim() : "";
    var dietary = dietaryInput ? dietaryInput.value.trim() : "";

    if (name.length < 2) {
      errors.name = "Mohon isi nama lengkap Anda.";
    } else if (name.length > 80) {
      errors.name = "Mohon jaga nama Anda di bawah 80 karakter.";
    }

    var digits = phone.replace(/\D/g, "");
    if (!phone) {
      errors.phone = "Mohon tambahkan nomor WhatsApp agar kami dapat menghubungi Anda.";
    } else if (digits.length < 8 || digits.length > 15) {
      errors.phone = "Mohon masukkan nomor WhatsApp yang valid (8 hingga 15 digit).";
    }

    if (!attendance) {
      errors.attendance = "Mohon pilih apakah Anda dapat bergabung.";
    }

    if (attendance === "accepted" && (!Number.isInteger(guests) || guests < 1 || guests > 8)) {
      errors.guests = "Mohon pilih antara 1 hingga 8 tamu.";
    }

    if (message.length > 600) {
      errors.message = "Mohon jaga pesan Anda di bawah 600 karakter.";
    }

    if (dietary.length > 240) {
      errors.dietary = "Mohon jaga keterangan ini di bawah 240 karakter.";
    }

    return {
      errors: errors,
      data: {
        name: name,
        phone: phone,
        attendance: attendance,
        guests: attendance === "accepted" ? guests : 0,
        message: message,
        dietary: dietary
      }
    };
  }

  function focusFirstError(errors) {
    var order = ["name", "phone", "attendance", "guests", "message", "dietary"];
    var firstError = order.filter(function (key) {
      return Boolean(errors[key]);
    })[0];
    if (!firstError) return;

    var field = form.querySelector('[data-field="' + firstError + '"]');
    if (!field) return;
    var focusable = $("input, select, textarea", field);
    if (focusable) focusable.focus();
  }

  function setLoading(loading) {
    if (!submitButton) return;
    submitButton.disabled = loading;
    submitButton.setAttribute("aria-busy", String(loading));
    var label = $(".btn__label", submitButton);
    if (label) label.textContent = loading ? "Mengirim..." : "Kirim RSVP";
  }

  function saveDemoReply(payload) {
    try {
      var key = cfg.rsvp.storageKey || "wedding-rsvp";
      var existing = JSON.parse(window.localStorage.getItem(key) || "[]");
      existing.push(payload);
      window.localStorage.setItem(key, JSON.stringify(existing));
    } catch (error) {
      if (window.console) window.console.warn("Balasan demo tidak dapat disimpan secara lokal.", error);
    }
  }

  function showSuccess(data, demoMode) {
    var nameTarget = $("[data-success-name]");
    var messageTarget = $("[data-success-message]");
    var demoNote = $("[data-success-demo]");

    var firstName = data.name.split(/\s+/)[0] || "sahabat";
    if (nameTarget) nameTarget.textContent = firstName;
    if (messageTarget) {
      messageTarget.textContent = data.attendance === "declined"
        ? cfg.rsvp.declinedMessage
        : cfg.rsvp.acceptedMessage;
    }
    if (demoNote) {
      demoNote.hidden = !demoMode;
      demoNote.textContent = demoMode ? cfg.rsvp.demoNote : "";
    }

    if (formView) formView.hidden = true;
    if (successView) {
      successView.hidden = false;
      var dialog = $("#rsvp-modal .modal__dialog");
      if (dialog) {
        dialog.setAttribute("aria-labelledby", "rsvp-success-title");
        dialog.removeAttribute("aria-describedby");
      }
      var title = $("#rsvp-success-title");
      if (title) {
        window.setTimeout(function () {
          title.focus();
        }, 80);
      }
    }
  }

  function showRSVPForm() {
    if (!formView || !successView) return;
    formView.hidden = false;
    successView.hidden = true;
    var dialog = $("#rsvp-modal .modal__dialog");
    if (dialog) {
      dialog.setAttribute("aria-labelledby", "rsvp-modal-title");
      dialog.setAttribute("aria-describedby", "rsvp-modal-desc");
    }
    if (statusElement) {
      statusElement.textContent = "";
      statusElement.classList.remove("is-success");
    }
    setLoading(false);
  }

  async function handleRSVPSubmit(event) {
    event.preventDefault();
    if (!form) return;

    var result = validateRSVP();
    ["name", "phone", "attendance", "guests", "message", "dietary"].forEach(function (key) {
      setFieldError(key, result.errors[key] || "");
    });

    if (Object.keys(result.errors).length) {
      if (statusElement) {
        statusElement.textContent = "Mohon periksa kolom yang ditandai.";
        statusElement.classList.remove("is-success");
      }
      focusFirstError(result.errors);
      return;
    }

    if (statusElement) {
      statusElement.textContent = "";
      statusElement.classList.remove("is-success");
    }
    setLoading(true);

    var payload = {
      name: result.data.name,
      phone: result.data.phone,
      attendance: result.data.attendance,
      guests: result.data.guests,
      message: result.data.message,
      dietary: result.data.dietary,
      wedding: cfg.couple.bride + " & " + cfg.couple.groom,
      submittedAt: new Date().toISOString()
    };

    try {
      if (cfg.rsvp.endpoint) {
        var response = await fetch(cfg.rsvp.endpoint, {
          method: cfg.rsvp.method || "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        if (!response.ok) throw new Error("Permintaan gagal dengan status " + response.status);
        showSuccess(payload, false);
      } else {
        await delay(650);
        saveDemoReply(payload);
        showSuccess(payload, true);
      }
    } catch (error) {
      if (window.console) window.console.error(error);
      if (statusElement) {
        statusElement.textContent = "Terjadi kesalahan saat mengirim balasan Anda. Mohon coba lagi, atau hubungi kami langsung.";
        statusElement.classList.remove("is-success");
      }
    } finally {
      setLoading(false);
    }
  }

  var music = (function () {
    var ctx = null;
    var master = null;
    var playing = false;
    var timer = null;
    var nextTime = 0;
    var step = 0;
    var fadeTimer = null;

    var chords = [
      [50, 57, 62, 66],
      [45, 52, 57, 61],
      [47, 54, 59, 62],
      [42, 49, 54, 57],
      [43, 50, 55, 59],
      [50, 57, 62, 66],
      [43, 50, 55, 59],
      [45, 52, 57, 61]
    ];
    var pattern = [0, 2, 1, 3, 2, 1, 3, 2];

    function midiToFrequency(note) {
      return 440 * Math.pow(2, (note - 69) / 12);
    }

    function build() {
      var AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return false;

      try {
        ctx = new AudioContextClass();
      } catch (error) {
        return false;
      }

      master = ctx.createGain();
      master.gain.value = 0.0001;

      var filter = ctx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 2000;
      filter.Q.value = 0.3;

      master.connect(filter);
      filter.connect(ctx.destination);

      var delayNode = ctx.createDelay(1.2);
      delayNode.delayTime.value = 0.4;
      var feedback = ctx.createGain();
      feedback.gain.value = 0.3;
      var wet = ctx.createGain();
      wet.gain.value = 0.16;

      master.connect(delayNode);
      delayNode.connect(feedback);
      feedback.connect(delayNode);
      delayNode.connect(wet);
      wet.connect(ctx.destination);

      return true;
    }

    function playNote(frequency, time, duration, gain, type) {
      if (!ctx) return;

      var oscillator = ctx.createOscillator();
      var envelope = ctx.createGain();
      oscillator.type = type || "sine";
      oscillator.frequency.setValueAtTime(frequency, time);

      envelope.gain.setValueAtTime(0.0001, time);
      envelope.gain.linearRampToValueAtTime(gain, time + 0.12);
      envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
      oscillator.connect(envelope);
      envelope.connect(master);
      oscillator.start(time);
      oscillator.stop(time + duration + 0.05);

      var harmonic = ctx.createOscillator();
      var harmonicGain = ctx.createGain();
      harmonic.type = "triangle";
      harmonic.frequency.setValueAtTime(frequency * 2.003, time);
      harmonicGain.gain.setValueAtTime(0.0001, time);
      harmonicGain.gain.linearRampToValueAtTime(gain * 0.16, time + 0.1);
      harmonicGain.gain.exponentialRampToValueAtTime(0.0001, time + duration * 0.85);
      harmonic.connect(harmonicGain);
      harmonicGain.connect(master);
      harmonic.start(time);
      harmonic.stop(time + duration + 0.05);
    }

    function schedule() {
      if (!playing || !ctx) return;

      while (nextTime < ctx.currentTime + 0.75) {
        var chord = chords[Math.floor(step / 8) % chords.length];
        var position = step % 8;

        if (position === 0) {
          playNote(midiToFrequency(chord[0] - 12), nextTime, 3.4, 0.05, "sine");
        }

        var note = chord[pattern[position]];
        var octave = position === 3 || position === 7 ? 12 : 0;
        playNote(midiToFrequency(note + octave), nextTime, 2.6, 0.032, "sine");

        if (position === 2 || position === 6) {
          playNote(midiToFrequency(chord[2] + 12), nextTime + 0.02, 2.3, 0.016, "triangle");
        }

        nextTime += 0.46;
        step += 1;
      }
    }

    async function start() {
      if (!ctx && !build()) return false;
      if (fadeTimer) {
        window.clearTimeout(fadeTimer);
        fadeTimer = null;
      }

      try {
        await ctx.resume();
      } catch (error) {
        return false;
      }

      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(0.72, ctx.currentTime + 1.4);

      playing = true;
      step = 0;
      nextTime = ctx.currentTime + 0.12;
      schedule();

      window.clearInterval(timer);
      timer = window.setInterval(schedule, 220);
      return true;
    }

    function stop() {
      if (!ctx) return;
      playing = false;
      window.clearInterval(timer);
      timer = null;

      master.gain.cancelScheduledValues(ctx.currentTime);
      master.gain.setValueAtTime(Math.max(master.gain.value, 0.0001), ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.8);

      fadeTimer = window.setTimeout(function () {
        if (!playing && ctx && ctx.state === "running") {
          ctx.suspend().catch(function () {});
        }
      }, 1100);
    }

    return {
      start: start,
      stop: stop,
      isPlaying: function () {
        return playing;
      },
      supported: Boolean(window.AudioContext || window.webkitAudioContext)
    };
  })();

  function initInvitationGate() {
    var body = document.body;
    var openButton = $("[data-open-invitation]");
    var nameTarget = $("[data-guest-name]");
    var addressTarget = $("[data-guest-address]");
    var status = $("#invitation-status");
    var transition = $(".invitation-transition");

    if ("URLSearchParams" in window) {
      var params = new URLSearchParams(window.location.search);
      var guestName = (params.get("nama") || params.get("name") || params.get("to") || "").trim();
      var guestAddress = (params.get("alamat") || params.get("address") || "").trim();

      if (guestName && nameTarget) nameTarget.textContent = guestName;
      if (guestAddress && addressTarget) {
        addressTarget.textContent = guestAddress;
        addressTarget.hidden = false;
      }
    }

    if (!openButton) {
      body.classList.remove("is-locked");
      return;
    }

    function scrollToInvitation() {
      var target = $(".countdown-band") || $("#details");
      if (!target) return;
      var header = $("#site-header");
      var offset = header ? header.offsetHeight : 0;
      var top = target.getBoundingClientRect().top + window.pageYOffset - offset + 1;
      window.scrollTo({
        top: Math.max(top, 0),
        behavior: prefersReduced ? "auto" : "smooth"
      });
    }

    function unlockInvitation() {
      if (!body.classList.contains("is-locked")) return;

      body.classList.remove("is-locked");
      body.classList.add("invitation-open");

      var label = $("[data-open-label]", openButton);
      if (label) label.textContent = "Undangan terbuka";
      if (status) status.textContent = "Undangan telah dibuka. Selamat menjelajahi undangan.";

      window.setTimeout(scrollToInvitation, 120);
    }

    openButton.addEventListener("click", function () {
      if (!body.classList.contains("is-locked")) return;

      openButton.disabled = true;

      var label = $("[data-open-label]", openButton);
      if (label) label.textContent = "Membuka undangan";
      if (status) status.textContent = "Sedang membuka undangan.";

      if (prefersReduced || !transition) {
        unlockInvitation();
        return;
      }

      body.classList.add("is-opening");

      window.setTimeout(function () {
        body.classList.add("is-opening-reveal");
      }, 380);

      window.setTimeout(unlockInvitation, 560);

      window.setTimeout(function () {
        body.classList.remove("is-opening", "is-opening-reveal");
      }, 1600);
    });
  }

  function initMusic() {
    var button = $("#music-toggle");
    if (!button) return;

    var label = $(".music-toggle__text", button);
    var status = $("#music-status");

    function paint(isPlaying) {
      button.classList.toggle("is-playing", isPlaying);
      button.setAttribute("aria-pressed", String(isPlaying));
      button.setAttribute("aria-label", isPlaying ? "Jeda musik latar" : "Putar musik latar");
      if (label) label.textContent = isPlaying ? "Jeda lagu kami" : "Putar lagu kami";
      if (status) status.textContent = isPlaying ? "Musik latar diputar." : "Musik latar dijeda.";
    }

    if (!music.supported) {
      button.addEventListener("click", function () {
        if (status) status.textContent = "Audio tidak didukung di browser ini.";
      });
      return;
    }

    button.addEventListener("click", async function () {
      if (music.isPlaying()) {
        music.stop();
        paint(false);
        return;
      }

      button.disabled = true;
      var started = await music.start();
      button.disabled = false;
      paint(started);
      if (!started && status) {
        status.textContent = "Musik tidak dapat diputar. Mohon coba lagi.";
      }
    });
  }

  bindContent();
  initInvitationGate();
  renderInfo();
  renderTimeline();
  renderStoryMoments();
  renderPrewedding();
  initCountdown();
  initHeader();
  initNavigation();
  initActiveNavigation();
  initRSVP();
  initModals();
  initMusic();
  initReveal();
})();
