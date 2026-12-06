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

  function firstInitial(name) {
    var text = String(name === null || name === undefined ? "" : name).trim();
    return text ? text.charAt(0).toUpperCase() : "";
  }

  function syncInitials() {
    var brideInitial = firstInitial(getPath(cfg, "couple.bride"));
    var groomInitial = firstInitial(getPath(cfg, "couple.groom"));
    $$('[data-bind="initials.bride"]').forEach(function (element) {
      if (brideInitial) element.textContent = brideInitial;
    });
    $$('[data-bind="initials.groom"]').forEach(function (element) {
      if (groomInitial) element.textContent = groomInitial;
    });
  }

  function bindContent() {
    $$("[data-bind]").forEach(function (element) {
      var value = getPath(cfg, element.getAttribute("data-bind"));
      if (value !== undefined && value !== null) {
        element.textContent = value;
      }
    });

    syncInitials();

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

  function formatAccountNumber(value) {
    return String(value || "")
      .replace(/\s+/g, "")
      .replace(/(.{4})/g, "$1 ")
      .trim();
  }

  function renderGift() {
    var container = $("#gift-cards");
    if (!container || !cfg.gift || !cfg.gift.accounts) return;

    var copyLabel = cfg.gift.copyLabel || "Salin";

    container.innerHTML = cfg.gift.accounts.map(function (account, index) {
      var number = String(account.number || "").replace(/\s+/g, "");
      return (
        '<article class="gift-card" data-reveal style="--reveal-delay: ' + index * 90 + 'ms">' +
          '<div class="gift-card__top">' +
            '<span class="gift-card__chip" aria-hidden="true"></span>' +
            '<span class="gift-card__bank">' + escapeHTML(account.bank) + "</span>" +
          "</div>" +
          '<div class="gift-card__body">' +
            '<p class="gift-card__label">Nomor Rekening</p>' +
            '<p class="gift-card__number">' + escapeHTML(formatAccountNumber(number)) + "</p>" +
          "</div>" +
          '<div class="gift-card__bottom">' +
            '<div class="gift-card__owner">' +
              '<p class="gift-card__label">Atas Nama</p>' +
              '<p class="gift-card__holder">' + escapeHTML(account.holder) + "</p>" +
            "</div>" +
            '<button class="gift-card__copy" type="button" data-copy-number="' + escapeHTML(number) + '">' +
              icon("copy") +
              "<span>" + escapeHTML(copyLabel) + "</span>" +
            "</button>" +
          "</div>" +
        "</article>"
      );
    }).join("");
  }

  function initGiftCopy() {
    var status = $("#gift-copy-status");
    if (!status) return;

    function fallbackCopy(text) {
      var field = document.createElement("textarea");
      field.value = text;
      field.setAttribute("readonly", "");
      field.style.position = "fixed";
      field.style.top = "-9999px";
      document.body.appendChild(field);
      field.select();
      var ok = false;
      try {
        ok = document.execCommand("copy");
      } catch (error) {
        ok = false;
      }
      document.body.removeChild(field);
      return ok;
    }

    function copyText(text) {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        return navigator.clipboard.writeText(text).then(
          function () {
            return true;
          },
          function () {
            return fallbackCopy(text);
          }
        );
      }
      return Promise.resolve(fallbackCopy(text));
    }

    var defaultLabel = (cfg.gift && cfg.gift.copyLabel) || "Salin";
    var copiedLabel = (cfg.gift && cfg.gift.copiedLabel) || "Tersalin!";

    document.addEventListener("click", function (event) {
      var button = event.target.closest ? event.target.closest("[data-copy-number]") : null;
      if (!button) return;

      var number = button.getAttribute("data-copy-number") || "";
      var label = button.querySelector("span");
      if (!number) return;

      copyText(number).then(function (ok) {
        if (!ok) {
          status.textContent = "Nomor rekening tidak dapat disalin otomatis. Mohon salin manual: " + number;
          return;
        }

        button.classList.add("is-copied");
        if (label) label.textContent = copiedLabel;
        status.textContent = "Nomor rekening " + number + " berhasil disalin.";

        window.setTimeout(function () {
          button.classList.remove("is-copied");
          if (label) label.textContent = defaultLabel;
        }, 2000);
      });
    });
  }

  var commentsPage = 1;

  function getStoredReplies() {
    try {
      var key = cfg.rsvp.storageKey || "wedding-rsvp";
      var raw = window.localStorage.getItem(key);
      var parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      return [];
    }
  }

  function formatCommentDate(value) {
    var date = value ? new Date(value) : null;
    if (!date || Number.isNaN(date.getTime())) return "";
    try {
      return new Intl.DateTimeFormat("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric"
      }).format(date);
    } catch (error) {
      return date.toLocaleDateString();
    }
  }

  function initialsFromName(name) {
    var parts = String(name || "").trim().split(/\s+/).filter(Boolean);
    if (!parts.length) return "\u2764";
    var first = parts[0].charAt(0);
    var last = parts.length > 1 ? parts[parts.length - 1].charAt(0) : "";
    return (first + last).toUpperCase();
  }

  function commentCard(item) {
    var attendanceOn = (cfg.wishes && cfg.wishes.attendanceOn) || "Hadir";
    var attendanceOff = (cfg.wishes && cfg.wishes.attendanceOff) || "Doa dari jauh";
    var isDeclined = item.attendance === "declined";
    var dateLabel = formatCommentDate(item.submittedAt);

    return (
      '<article class="wish">' +
        '<div class="wish__head">' +
          '<span class="wish__avatar" aria-hidden="true">' + escapeHTML(initialsFromName(item.name)) + "</span>" +
          '<div class="wish__meta">' +
            '<p class="wish__name">' + escapeHTML(item.name || "Tamu Undangan") + "</p>" +
            (dateLabel ? '<p class="wish__date">' + escapeHTML(dateLabel) + "</p>" : "") +
          "</div>" +
        "</div>" +
        '<p class="wish__message">' + escapeHTML(item.message) + "</p>" +
        '<span class="wish__tag' + (isDeclined ? " wish__tag--off" : "") + '">' +
          escapeHTML(isDeclined ? attendanceOff : attendanceOn) +
        "</span>" +
      "</article>"
    );
  }

  function renderCommentPagination(totalPages) {
    var nav = $("#wishes-pagination");
    if (!nav) return;

    if (totalPages <= 1) {
      nav.hidden = true;
      nav.innerHTML = "";
      return;
    }

    nav.hidden = false;
    var buttons = [];

    buttons.push(
      '<button class="wishes__page wishes__page--nav wishes__page--prev" type="button" data-comment-page="' +
        (commentsPage - 1) + '" aria-label="Halaman sebelumnya"' + (commentsPage === 1 ? " disabled" : "") + ">" +
        icon("arrow") +
        "<span>Sebelumnya</span>" +
      "</button>"
    );

    for (var page = 1; page <= totalPages; page += 1) {
      buttons.push(
        '<button class="wishes__page" type="button" data-comment-page="' + page + '"' +
          (page === commentsPage ? ' aria-current="page"' : "") +
          ' aria-label="Halaman ' + page + '">' + page + "</button>"
      );
    }

    buttons.push(
      '<button class="wishes__page wishes__page--nav" type="button" data-comment-page="' +
        (commentsPage + 1) + '" aria-label="Halaman berikutnya"' + (commentsPage === totalPages ? " disabled" : "") + ">" +
        "<span>Berikutnya</span>" +
        icon("arrow") +
      "</button>"
    );

    nav.innerHTML = buttons.join("");
  }

  var commentsCache = null;

  function renderCommentItems(items) {
    var list = $("#wishes-list");
    var empty = $("#wishes-empty");
    if (!list) return;

    commentsCache = items;
    var perPage = (cfg.wishes && cfg.wishes.perPage) || 10;
    var visible = items.filter(function (item) {
      return item && typeof item.message === "string" && item.message.trim();
    }).sort(function (a, b) {
      return new Date(b.submittedAt || 0).getTime() - new Date(a.submittedAt || 0).getTime();
    });

    if (!visible.length) {
      list.innerHTML = "";
      list.hidden = true;
      if (empty) empty.hidden = false;
      renderCommentPagination(0);
      return;
    }

    list.hidden = false;
    if (empty) empty.hidden = true;

    var totalPages = Math.max(1, Math.ceil(visible.length / perPage));
    if (commentsPage > totalPages) commentsPage = totalPages;
    if (commentsPage < 1) commentsPage = 1;

    var start = (commentsPage - 1) * perPage;
    list.innerHTML = visible.slice(start, start + perPage).map(commentCard).join("");
    renderCommentPagination(totalPages);
  }

  function renderComments() {
    var api = cfg.rsvp && cfg.rsvp.api;

    if (api && typeof window.fetch === "function") {
      window.fetch(api, { headers: { Accept: "application/json" } })
        .then(function (response) {
          if (!response.ok) throw new Error("Permintaan gagal dengan status " + response.status);
          return response.json();
        })
        .then(function (list) {
          renderCommentItems(Array.isArray(list) ? list : getStoredReplies());
        })
        .catch(function () {
          renderCommentItems(getStoredReplies());
        });
      return;
    }

    renderCommentItems(getStoredReplies());
  }

  function initComments() {
    var nav = $("#wishes-pagination");
    if (nav) {
      nav.addEventListener("click", function (event) {
        var button = event.target.closest ? event.target.closest("[data-comment-page]") : null;
        if (!button || button.disabled) return;
        var page = Number(button.getAttribute("data-comment-page"));
        if (!page || page === commentsPage) return;
        commentsPage = page;
        if (commentsCache) renderCommentItems(commentsCache);
        else renderComments();
        var section = $("#wishes");
        if (section) section.scrollIntoView({ behavior: "smooth", block: "start" });
      });
    }
    renderComments();
  }

  function initCountdown() {
    var receptionDate = getPath(cfg, "wedding.reception.isoDate");
    var target = new Date(receptionDate || cfg.wedding.isoDate).getTime();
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
    }, { threshold: 0, rootMargin: "0px 0px -8% 0px" });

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
    var messageInput = $("#rsvp-message");

    var name = nameInput ? nameInput.value.trim() : "";
    var attendance = getAttendance();
    var guests = guestSelect ? Number(guestSelect.value) : 0;
    var message = messageInput ? messageInput.value.trim() : "";

    if (name.length < 2) {
      errors.name = "Mohon isi nama lengkap Anda.";
    } else if (name.length > 80) {
      errors.name = "Mohon jaga nama Anda di bawah 80 karakter.";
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

    return {
      errors: errors,
      data: {
        name: name,
        attendance: attendance,
        guests: attendance === "accepted" ? guests : 0,
        message: message
      }
    };
  }

  function focusFirstError(errors) {
    var order = ["name", "attendance", "guests", "message"];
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

  function saveReply(payload) {
    try {
      var key = cfg.rsvp.storageKey || "wedding-rsvp";
      var existing = JSON.parse(window.localStorage.getItem(key) || "[]");
      existing.push(payload);
      window.localStorage.setItem(key, JSON.stringify(existing));
    } catch (error) {
      if (window.console) window.console.warn("Balasan tidak dapat disimpan secara lokal.", error);
    }
  }

  function showSuccess(data) {
    var nameTarget = $("[data-success-name]");
    var messageTarget = $("[data-success-message]");

    var firstName = data.name.split(/\s+/)[0] || "sahabat";
    if (nameTarget) nameTarget.textContent = firstName;
    if (messageTarget) {
      messageTarget.textContent = data.attendance === "declined"
        ? cfg.rsvp.declinedMessage
        : cfg.rsvp.acceptedMessage;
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
      dialog.removeAttribute("aria-describedby");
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
    ["name", "attendance", "guests", "message"].forEach(function (key) {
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
      attendance: result.data.attendance,
      guests: result.data.guests,
      message: result.data.message,
      wedding: cfg.couple.bride + " & " + cfg.couple.groom,
      submittedAt: new Date().toISOString()
    };

    var useServerApi = Boolean(cfg.rsvp.api);

    try {
      if (cfg.rsvp.endpoint) {
        var response = await fetch(cfg.rsvp.endpoint, {
          method: cfg.rsvp.method || "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        if (!response.ok) throw new Error("Permintaan gagal dengan status " + response.status);
      } else {
        await delay(650);
      }
      if (!useServerApi) saveReply(payload);
      commentsPage = 1;
      renderComments();
      showSuccess(payload);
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
    var ambientCtx = null;
    var ambientMaster = null;
    var ambientPlaying = false;
    var ambientTimer = null;
    var ambientNextTime = 0;
    var ambientStep = 0;
    var ambientFade = null;

    var conf = cfg.music || {};
    var enabled = conf.enabled !== false;
    var autoplay = conf.autoplay !== false;
    var src = typeof conf.src === "string" ? conf.src.trim() : "";
    var title = typeof conf.title === "string" ? conf.title.trim() : "";
    var useFile = enabled && src !== "";
    var volume = Number(conf.volume);
    if (!isFinite(volume)) volume = 0.6;
    volume = Math.max(0, Math.min(1, volume));

    var STORAGE_KEY = "wedding-music-muted";
    var muted = false;
    try {
      muted = window.localStorage.getItem(STORAGE_KEY) === "1";
    } catch (error) {
      muted = false;
    }

    var audio = null;
    var fileStarted = false;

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

    function persistMute() {
      try {
        window.localStorage.setItem(STORAGE_KEY, muted ? "1" : "0");
      } catch (error) {
        /* ignore */
      }
    }

    function midiToFrequency(note) {
      return 440 * Math.pow(2, (note - 69) / 12);
    }

    function buildAmbient() {
      var AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (!AudioContextClass) return false;

      try {
        ambientCtx = new AudioContextClass();
      } catch (error) {
        return false;
      }

      ambientMaster = ambientCtx.createGain();
      ambientMaster.gain.value = 0.0001;

      var filter = ambientCtx.createBiquadFilter();
      filter.type = "lowpass";
      filter.frequency.value = 2000;
      filter.Q.value = 0.3;

      ambientMaster.connect(filter);
      filter.connect(ambientCtx.destination);

      var delayNode = ambientCtx.createDelay(1.2);
      delayNode.delayTime.value = 0.4;
      var feedback = ambientCtx.createGain();
      feedback.gain.value = 0.3;
      var wet = ambientCtx.createGain();
      wet.gain.value = 0.16;

      ambientMaster.connect(delayNode);
      delayNode.connect(feedback);
      feedback.connect(delayNode);
      delayNode.connect(wet);
      wet.connect(ambientCtx.destination);

      return true;
    }

    function playAmbientNote(frequency, time, duration, gain, type) {
      if (!ambientCtx) return;

      var oscillator = ambientCtx.createOscillator();
      var envelope = ambientCtx.createGain();
      oscillator.type = type || "sine";
      oscillator.frequency.setValueAtTime(frequency, time);

      envelope.gain.setValueAtTime(0.0001, time);
      envelope.gain.linearRampToValueAtTime(gain, time + 0.12);
      envelope.gain.exponentialRampToValueAtTime(0.0001, time + duration);
      oscillator.connect(envelope);
      envelope.connect(ambientMaster);
      oscillator.start(time);
      oscillator.stop(time + duration + 0.05);

      var harmonic = ambientCtx.createOscillator();
      var harmonicGain = ambientCtx.createGain();
      harmonic.type = "triangle";
      harmonic.frequency.setValueAtTime(frequency * 2.003, time);
      harmonicGain.gain.setValueAtTime(0.0001, time);
      harmonicGain.gain.linearRampToValueAtTime(gain * 0.16, time + 0.1);
      harmonicGain.gain.exponentialRampToValueAtTime(0.0001, time + duration * 0.85);
      harmonic.connect(harmonicGain);
      harmonicGain.connect(ambientMaster);
      harmonic.start(time);
      harmonic.stop(time + duration + 0.05);
    }

    function scheduleAmbient() {
      if (!ambientPlaying || !ambientCtx) return;

      while (ambientNextTime < ambientCtx.currentTime + 0.75) {
        var chord = chords[Math.floor(ambientStep / 8) % chords.length];
        var position = ambientStep % 8;

        if (position === 0) {
          playAmbientNote(midiToFrequency(chord[0] - 12), ambientNextTime, 3.4, 0.05, "sine");
        }

        var note = chord[pattern[position]];
        var octave = position === 3 || position === 7 ? 12 : 0;
        playAmbientNote(midiToFrequency(note + octave), ambientNextTime, 2.6, 0.032, "sine");

        if (position === 2 || position === 6) {
          playAmbientNote(midiToFrequency(chord[2] + 12), ambientNextTime + 0.02, 2.3, 0.016, "triangle");
        }

        ambientNextTime += 0.46;
        ambientStep += 1;
      }
    }

    async function startAmbient() {
      if (!ambientCtx && !buildAmbient()) return false;
      if (ambientFade) {
        window.clearTimeout(ambientFade);
        ambientFade = null;
      }

      try {
        await ambientCtx.resume();
      } catch (error) {
        return false;
      }

      ambientMaster.gain.cancelScheduledValues(ambientCtx.currentTime);
      ambientMaster.gain.setValueAtTime(Math.max(ambientMaster.gain.value, 0.0001), ambientCtx.currentTime);
      ambientMaster.gain.exponentialRampToValueAtTime(
        Math.max(0.72 * volume, 0.0002),
        ambientCtx.currentTime + 1.4
      );

      ambientPlaying = true;
      ambientStep = 0;
      ambientNextTime = ambientCtx.currentTime + 0.12;
      scheduleAmbient();

      window.clearInterval(ambientTimer);
      ambientTimer = window.setInterval(scheduleAmbient, 220);
      return true;
    }

    function stopAmbient() {
      if (!ambientCtx) return;
      ambientPlaying = false;
      window.clearInterval(ambientTimer);
      ambientTimer = null;

      ambientMaster.gain.cancelScheduledValues(ambientCtx.currentTime);
      ambientMaster.gain.setValueAtTime(Math.max(ambientMaster.gain.value, 0.0001), ambientCtx.currentTime);
      ambientMaster.gain.exponentialRampToValueAtTime(0.0001, ambientCtx.currentTime + 0.8);

      ambientFade = window.setTimeout(function () {
        if (!ambientPlaying && ambientCtx && ambientCtx.state === "running") {
          ambientCtx.suspend().catch(function () {});
        }
      }, 1100);
    }

    function ensureAudio() {
      if (audio) return audio;
      audio = new Audio();
      audio.src = src;
      audio.loop = true;
      audio.preload = "auto";
      audio.volume = volume;
      audio.muted = muted;
      audio.setAttribute("playsinline", "");
      audio.style.display = "none";
      if (document.body) document.body.appendChild(audio);
      return audio;
    }

    function startFile() {
      var element = ensureAudio();
      element.volume = volume;
      element.muted = muted;
      var result;
      try {
        result = element.play();
      } catch (error) {
        return Promise.resolve(false);
      }
      if (result && typeof result.then === "function") {
        return result.then(function () {
          fileStarted = true;
          return true;
        }).catch(function () {
          return false;
        });
      }
      fileStarted = true;
      return Promise.resolve(true);
    }

    function start() {
      if (!enabled) return Promise.resolve(false);
      if (useFile) return startFile();
      return startAmbient();
    }

    function mute() {
      muted = true;
      persistMute();
      if (useFile) {
        var element = ensureAudio();
        element.muted = true;
        try {
          element.pause();
        } catch (error) {
          /* ignore */
        }
      } else {
        stopAmbient();
      }
    }

    function unmute() {
      muted = false;
      persistMute();
      if (useFile) {
        var element = ensureAudio();
        element.muted = false;
        element.volume = volume;
        var result;
        try {
          result = element.play();
        } catch (error) {
          result = null;
        }
        if (result && typeof result.then === "function") {
          return result.then(function () {
            fileStarted = true;
            return true;
          }).catch(function () {
            return false;
          });
        }
        fileStarted = true;
        return Promise.resolve(true);
      }
      return startAmbient();
    }

    function tryAutoplay() {
      if (!enabled || muted || !autoplay) return Promise.resolve(false);
      return start();
    }

    function forceStart() {
      if (!enabled) return Promise.resolve(false);
      muted = false;
      persistMute();
      return start();
    }

    function isPlaying() {
      if (!enabled || muted) return false;
      if (useFile) return Boolean(audio) && fileStarted && !audio.paused;
      return ambientPlaying;
    }

    return {
      enabled: enabled,
      autoplay: autoplay,
      title: title,
      mode: useFile ? "file" : "ambient",
      start: start,
      forceStart: forceStart,
      mute: mute,
      unmute: unmute,
      tryAutoplay: tryAutoplay,
      isMuted: function () {
        return muted;
      },
      isPlaying: isPlaying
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

      document.dispatchEvent(new Event("wedding:invitation-open"));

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
    var songTitle = music.title ? " \u2014 " + music.title : "";

    if (!music.enabled) {
      button.hidden = true;
      return;
    }

    if (music.title) button.title = music.title;

    function paint() {
      var playing = music.isPlaying();
      var action = playing ? "Matikan musik latar" : "Nyalakan musik latar";
      button.classList.toggle("is-playing", playing);
      button.setAttribute("aria-pressed", String(playing));
      button.setAttribute("aria-label", action + songTitle);
      if (label) label.textContent = playing ? "Matikan musik" : "Nyalakan musik";
      if (status) {
        if (playing) {
          status.textContent = "Musik latar diputar" + (music.title ? ": " + music.title : "") + ".";
        } else {
          status.textContent = "Musik latar dimatikan.";
        }
      }
    }

    button.addEventListener("click", async function () {
      button.disabled = true;
      var ok = true;
      if (music.isPlaying()) {
        music.mute();
      } else if (music.isMuted()) {
        ok = await music.unmute();
      } else {
        ok = await music.start();
      }
      button.disabled = false;
      paint();
      if (!ok && status) status.textContent = "Musik tidak dapat diputar. Silakan coba lagi.";
    });

    paint();

    document.addEventListener("wedding:invitation-open", function () {
      if (!music.enabled || !music.autoplay || music.isPlaying()) return;
      music.forceStart().then(function (started) {
        if (started) paint();
      });
    });

    if (!music.autoplay || music.isMuted()) return;

    var gesturePending = false;

    function clearGestureListeners() {
      window.removeEventListener("pointerdown", firstGesture);
      window.removeEventListener("keydown", firstGesture);
      window.removeEventListener("touchstart", firstGesture);
    }

    function firstGesture(event) {
      var target = event && event.target;
      if (target && target.closest && target.closest("#music-toggle")) return;
      if (music.isMuted() || music.isPlaying()) {
        clearGestureListeners();
        return;
      }
      if (gesturePending) return;

      gesturePending = true;
      music.start().then(function (started) {
        gesturePending = false;
        if (started) {
          clearGestureListeners();
          paint();
        }
      });
    }

    window.addEventListener("pointerdown", firstGesture, { passive: true });
    window.addEventListener("keydown", firstGesture);
    window.addEventListener("touchstart", firstGesture, { passive: true });

    music.tryAutoplay().then(function (started) {
      if (started) paint();
    });
  }

  bindContent();
  initInvitationGate();
  renderInfo();
  renderTimeline();
  renderStoryMoments();
  renderPrewedding();
  renderGift();
  initCountdown();
  initHeader();
  initNavigation();
  initActiveNavigation();
  initRSVP();
  initModals();
  initGiftCopy();
  initComments();
  initMusic();
  initReveal();
})();
