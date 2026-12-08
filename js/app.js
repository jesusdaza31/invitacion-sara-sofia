(() => {
  const WHATSAPP_NUMBER = "573007090484";
  const EVENT_DATE_ISO = "2026-12-14T19:00:00-05:00";
  const STORAGE_KEY = "sara_sofia_xv_rsvp_v2";

  function resolveMaxGuests() {
    const inv = new URLSearchParams(window.location.search).get("inv");
    if (inv === "gala") return 2;
    if (inv === "vip") return 4;
    return 1;
  }
  const MAX_GUESTS = resolveMaxGuests();

  const envelopeOverlay = document.getElementById("envelope-overlay");
  const envelope3d = document.getElementById("envelope-3d");
  const openBtn = document.getElementById("open-invitation-btn");
  const musicBtn = document.getElementById("music-toggle-btn");
  const revealSections = document.querySelectorAll(".reveal");

  const cdDays = document.getElementById("cd-days");
  const cdHours = document.getElementById("cd-hours");
  const cdMinutes = document.getElementById("cd-minutes");
  const cdSeconds = document.getElementById("cd-seconds");
  const cdStatus = document.getElementById("countdown-status");

  const addCalendarBtn = document.getElementById("add-calendar-btn");
  const swatchChips = document.querySelectorAll(".swatch-chip");
  const paletteFeedback = document.getElementById("palette-feedback");

  const rsvpForm = document.getElementById("rsvp-form");
  const attendanceInputs = document.querySelectorAll('input[name="attendance"]');
  const guestsCountGroup = document.getElementById("guests-count-group");
  const guestsStepper = document.getElementById("guests-stepper");
  const guestsLimitHint = document.getElementById("guests-limit-hint");
  const guestNameInput = document.getElementById("guest-name");
  const guestsCountInput = document.getElementById("guests-count");
  const guestsDisplay = document.getElementById("guests-display");
  const guestsWord = document.getElementById("guests-word");
  const stepperMinus = document.getElementById("stepper-minus");
  const stepperPlus = document.getElementById("stepper-plus");
  const guestNoteInput = document.getElementById("guest-note");
  const nameError = document.getElementById("name-error");

  const confirmedCard = document.getElementById("rsvp-confirmed-card");
  const confirmedTitle = document.getElementById("confirmed-title");
  const confirmedSummary = document.getElementById("confirmed-summary");
  const confirmedNotePreview = document.getElementById("confirmed-note-preview");
  const whatsappSendBtn = document.getElementById("whatsapp-send-btn");
  const editRsvpBtn = document.getElementById("edit-rsvp-btn");

  /* -----------------------------------------
     0. Warm, Relaxing & Audible Ambient Music
  ----------------------------------------- */
  let audioCtx = null;
  let masterGain = null;
  let musicInterval = null;
  let isMusicPlaying = false;

  function ensureAudioContext() {
    if (!audioCtx) {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (Ctx) {
        audioCtx = new Ctx();
        masterGain = audioCtx.createGain();
        masterGain.gain.setValueAtTime(0.85, audioCtx.currentTime);
        masterGain.connect(audioCtx.destination);
      }
    }
    if (audioCtx && audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }
    return audioCtx;
  }

  function playWarmNote(freq, duration = 2.8, volume = 0.14, delay = 0) {
    const ctx = ensureAudioContext();
    if (!ctx || !masterGain) return;

    const start = ctx.currentTime + delay;
    const osc = ctx.createOscillator();
    const harmonic = ctx.createOscillator();
    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, start);

    harmonic.type = "sine";
    harmonic.frequency.setValueAtTime(freq * 2, start);

    filter.type = "lowpass";
    filter.frequency.setValueAtTime(1100, start);
    filter.Q.setValueAtTime(0.7, start);

    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.linearRampToValueAtTime(volume, start + 0.22);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

    const harmGain = ctx.createGain();
    harmGain.gain.setValueAtTime(0.22, start);

    osc.connect(filter);
    harmonic.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(gain);
    gain.connect(masterGain);

    osc.start(start);
    harmonic.start(start);
    osc.stop(start + duration + 0.08);
    harmonic.stop(start + duration + 0.08);
  }

  function playOpenChime() {
    [349.23, 440.0, 523.25, 659.25].forEach((freq, i) => {
      playWarmNote(freq, 2.2, 0.14, i * 0.1);
    });
  }

  // Dreamy Fmaj7 -> Dm7 -> Bbmaj7 -> C6 relaxing progression
  const CHORD_PROGRESSION = [
    [174.61, 261.63, 329.63, 440.0],
    [146.83, 220.0, 261.63, 349.23],
    [116.54, 174.61, 220.0, 293.66],
    [130.81, 196.0, 220.0, 329.63],
  ];
  let chordStep = 0;

  function playNextRelaxingBar() {
    const chord = CHORD_PROGRESSION[chordStep % CHORD_PROGRESSION.length];
    chord.forEach((freq, idx) => {
      const vol = idx === 0 ? 0.16 : 0.11;
      playWarmNote(freq, 3.2, vol, idx * 0.28);
    });
    chordStep += 1;
  }

  function startAmbientMusic() {
    if (isMusicPlaying) return;
    ensureAudioContext();
    chordStep = 0;
    playNextRelaxingBar();
    musicInterval = setInterval(playNextRelaxingBar, 2400);
    isMusicPlaying = true;
    if (musicBtn) {
      musicBtn.classList.add("is-playing");
      musicBtn.setAttribute("aria-pressed", "true");
    }
  }

  function stopAmbientMusic() {
    if (!isMusicPlaying) return;
    clearInterval(musicInterval);
    musicInterval = null;
    isMusicPlaying = false;
    if (musicBtn) {
      musicBtn.classList.remove("is-playing");
      musicBtn.setAttribute("aria-pressed", "false");
    }
  }

  function toggleAmbientMusic() {
    if (isMusicPlaying) {
      stopAmbientMusic();
    } else {
      startAmbientMusic();
    }
  }

  if (musicBtn) {
    musicBtn.addEventListener("click", toggleAmbientMusic);
  }

  /* -----------------------------------------
     1. 3D Envelope Opening & Dynamic Scroll
  ----------------------------------------- */
  const scrollProgress = document.getElementById("scroll-progress");
  const cornerOrnaments = document.querySelectorAll(".corner-ornament");
  const heroArch = document.querySelector(".hero-arch");
  const navLinks = document.querySelectorAll(".floating-nav a");
  const trackedSections = ["detalles", "vestimenta", "rsvp"]
    .map((id) => document.getElementById(id))
    .filter(Boolean);

  function setupRevealObserver() {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.14, rootMargin: "0px 0px -30px 0px" }
    );

    revealSections.forEach((section) => observer.observe(section));
  }

  let scrollTicking = false;
  function handleDynamicScroll() {
    if (scrollTicking) return;
    scrollTicking = true;
    requestAnimationFrame(() => {
      const docHeight = document.documentElement.scrollHeight - window.innerHeight;
      const progress = docHeight > 0 ? Math.min(100, Math.max(0, (window.scrollY / docHeight) * 100)) : 0;
      if (scrollProgress) scrollProgress.style.width = `${progress}%`;

      const shift = Math.min(20, window.scrollY * 0.028);
      cornerOrnaments.forEach((el, idx) => {
        const dir = idx < 2 ? 1 : -1;
        el.style.marginTop = `${dir * shift}px`;
      });

      if (heroArch && heroArch.classList.contains("visible")) {
        const heroFade = Math.max(0.86, 1 - window.scrollY * 0.00028);
        heroArch.style.transform = `scale(${heroFade})`;
      }

      const midScreen = window.scrollY + window.innerHeight * 0.45;
      let activeId = "";
      trackedSections.forEach((sec) => {
        if (sec.offsetTop <= midScreen) activeId = sec.id;
      });
      navLinks.forEach((link) => {
        const href = link.getAttribute("href");
        if (!link.classList.contains("nav-highlight")) {
          link.classList.toggle("is-current", href === `#${activeId}`);
        }
      });

      scrollTicking = false;
    });
  }

  window.addEventListener("scroll", handleDynamicScroll, { passive: true });

  function openInvitation() {
    if (envelope3d.classList.contains("opening")) return;
    envelope3d.classList.add("opening");
    playOpenChime();
    setTimeout(startAmbientMusic, 650);

    setTimeout(() => {
      envelopeOverlay.classList.add("is-open");
      document.body.style.overflow = "";
      if (musicBtn) musicBtn.classList.remove("hidden");
      const hero = document.querySelector(".hero-arch");
      if (hero) hero.classList.add("visible");
      handleDynamicScroll();
    }, 880);
  }

  if (openBtn) {
    document.body.style.overflow = "hidden";
    openBtn.addEventListener("click", openInvitation);
  }

  setupRevealObserver();

  /* -----------------------------------------
     2. Interactive Color Chips
  ----------------------------------------- */
  swatchChips.forEach((chip) => {
    chip.addEventListener("click", () => {
      swatchChips.forEach((el) => el.classList.remove("is-selected"));
      chip.classList.add("is-selected");
      const colorName = chip.getAttribute("data-color-name");
      if (paletteFeedback && colorName) {
        paletteFeedback.textContent = `¡Excelente elección! El tono ${colorName} lucirá espectacular.`;
      }
    });
  });

  /* -----------------------------------------
     3. Live Countdown
  ----------------------------------------- */
  const targetTime = new Date(EVENT_DATE_ISO).getTime();

  function padZero(value) {
    return String(Math.max(0, value)).padStart(2, "0");
  }

  function updateCountdown() {
    const diff = targetTime - Date.now();
    if (diff <= 0) {
      cdDays.textContent = "00";
      cdHours.textContent = "00";
      cdMinutes.textContent = "00";
      cdSeconds.textContent = "00";
      cdStatus.textContent = "¡Hoy celebramos los XV de Sara Sofía!";
      return;
    }

    cdDays.textContent = padZero(Math.floor(diff / (1000 * 60 * 60 * 24)));
    cdHours.textContent = padZero(Math.floor((diff / (1000 * 60 * 60)) % 24));
    cdMinutes.textContent = padZero(Math.floor((diff / (1000 * 60)) % 60));
    cdSeconds.textContent = padZero(Math.floor((diff / 1000) % 60));
  }

  updateCountdown();
  setInterval(updateCountdown, 1000);

  /* -----------------------------------------
     4. Save to Calendar (.ics)
  ----------------------------------------- */
  function downloadCalendarEvent() {
    const icsContent = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//Sara Sofia XV//Invitacion//ES",
      "BEGIN:VEVENT",
      "UID:sara-sofia-xv-20261214@invitacion",
      "DTSTAMP:20261208T130000Z",
      "DTSTART:20261214T190000",
      "DTEND:20261215T010000",
      "SUMMARY:Mis XV - Sara Sofía",
      "DESCRIPTION:Celebración de Mis XV años de Sara Sofía. Nota: El color rosado está reservado para la quinceañera. Mapa: https://maps.app.goo.gl/N6WHtiGMobuh66XS8",
      "LOCATION:Salón de Eventos Chon Cay, San Juan del Cesar",
      "END:VEVENT",
      "END:VCALENDAR",
    ].join("\r\n");

    const blob = new Blob([icsContent], { type: "text/calendar;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "Mis-XV-Sara-Sofia.ics";
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  }

  if (addCalendarBtn) {
    addCalendarBtn.addEventListener("click", downloadCalendarEvent);
  }

  /* -----------------------------------------
     5. Guest Stepper & RSVP Form
  ----------------------------------------- */
  function setGuestCount(val) {
    const clamped = Math.min(MAX_GUESTS, Math.max(1, Number(val) || 1));
    guestsCountInput.value = String(clamped);
    guestsDisplay.textContent = String(clamped);
    guestsWord.textContent = clamped === 1 ? "persona" : "personas";

    if (stepperMinus) stepperMinus.disabled = clamped <= 1;
    if (stepperPlus) stepperPlus.disabled = clamped >= MAX_GUESTS;
  }

  function configureGuestLimitUI() {
    if (MAX_GUESTS === 1) {
      if (guestsStepper) guestsStepper.classList.add("is-single");
      if (guestsLimitHint) guestsLimitHint.textContent = "Invitación válida para 1 cupo";
    } else {
      if (guestsStepper) guestsStepper.classList.remove("is-single");
      if (guestsLimitHint) {
        guestsLimitHint.textContent = `Puedes confirmar hasta ${MAX_GUESTS} personas`;
      }
    }
    setGuestCount(1);
  }

  configureGuestLimitUI();

  stepperMinus.addEventListener("click", () => {
    setGuestCount(Number(guestsCountInput.value) - 1);
  });

  stepperPlus.addEventListener("click", () => {
    setGuestCount(Number(guestsCountInput.value) + 1);
  });

  function getSelectedAttendance() {
    const checked = document.querySelector('input[name="attendance"]:checked');
    return checked ? checked.value : "si";
  }

  function syncGuestCountVisibility() {
    const isAttending = getSelectedAttendance() === "si";
    guestsCountGroup.classList.toggle("hidden", !isAttending);
  }

  attendanceInputs.forEach((input) => {
    input.addEventListener("change", syncGuestCountVisibility);
  });

  function buildWhatsAppUrl(data) {
    const lines = [
      "✨ *Confirmación Mis XV - Sara Sofía* ✨",
      "",
      `👤 *Nombre:* ${data.name}`,
      data.attendance === "si"
        ? `✅ *Asistencia:* ¡Sí, asistiré! (${data.guests} ${Number(data.guests) === 1 ? "persona" : "personas"})`
        : "❌ *Asistencia:* No podré asistir",
    ];

    if (data.note) {
      lines.push(`💌 *Mensaje:* ${data.note}`);
    }

    lines.push("", "📅 Lunes 14 de Diciembre • 7:00 P.M. • Salón de Eventos Chon Cay (San Juan del Cesar)");
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(lines.join("\n"))}`;
  }

  function showConfirmedState(data, celebrate = false) {
    rsvpForm.classList.add("hidden");
    confirmedCard.classList.remove("hidden");

    if (data.attendance === "si") {
      confirmedTitle.textContent = "¡Asistencia Confirmada!";
      confirmedSummary.textContent = `Gracias, ${data.name}. Tu pase para ${data.guests} ${
        Number(data.guests) === 1 ? "persona" : "personas"
      } quedó registrado. ¡Te esperamos!`;
      if (celebrate) launchConfetti();
    } else {
      confirmedTitle.textContent = "Respuesta Registrada";
      confirmedSummary.textContent = `Gracias por avisarnos, ${data.name}. Agradecemos tus buenos deseos para Sara Sofía.`;
    }

    if (data.note) {
      confirmedNotePreview.textContent = `“${data.note}”`;
      confirmedNotePreview.classList.remove("hidden");
    } else {
      confirmedNotePreview.classList.add("hidden");
    }

    whatsappSendBtn.href = buildWhatsAppUrl(data);
  }

  function loadSavedRsvp() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved && saved.name) {
        guestNameInput.value = saved.name;
        const clampedSavedGuests = Math.min(MAX_GUESTS, Math.max(1, Number(saved.guests) || 1));
        setGuestCount(clampedSavedGuests);
        saved.guests = String(clampedSavedGuests);
        guestNoteInput.value = saved.note || "";
        const radio = document.querySelector(`input[name="attendance"][value="${saved.attendance}"]`);
        if (radio) radio.checked = true;
        syncGuestCountVisibility();
        showConfirmedState(saved, false);
      }
    } catch {
      // Ignore storage errors
    }
  }

  rsvpForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const name = guestNameInput.value.trim();

    if (name.length < 2) {
      nameError.textContent = "Por favor escribe tu nombre y apellido.";
      guestNameInput.focus();
      return;
    }

    nameError.textContent = "";
    const attendance = getSelectedAttendance();
    const data = {
      name,
      attendance,
      guests: attendance === "si" ? guestsCountInput.value : "0",
      note: guestNoteInput.value.trim(),
      updatedAt: new Date().toISOString(),
    };

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      // Ignore storage errors
    }

    showConfirmedState(data, true);

    const waUrl = buildWhatsAppUrl(data);
    window.open(waUrl, "_blank", "noopener,noreferrer");
  });

  guestNameInput.addEventListener("input", () => {
    if (nameError.textContent) nameError.textContent = "";
  });

  editRsvpBtn.addEventListener("click", () => {
    confirmedCard.classList.add("hidden");
    rsvpForm.classList.remove("hidden");
  });

  loadSavedRsvp();

  /* -----------------------------------------
     6. Subtle Confetti
  ----------------------------------------- */
  function launchConfetti() {
    const canvas = document.getElementById("confetti-canvas");
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;

    const colors = ["#73182b", "#c69f59", "#f1bac6", "#510e1c", "#f5e3c3"];
    const particles = Array.from({ length: 70 }, () => ({
      x: Math.random() * canvas.width,
      y: Math.random() * -canvas.height * 0.35,
      w: 6 + Math.random() * 5,
      h: 4 + Math.random() * 4,
      vx: (Math.random() - 0.5) * 2.5,
      vy: 2.3 + Math.random() * 2.8,
      rot: Math.random() * Math.PI * 2,
      vRot: (Math.random() - 0.5) * 0.14,
      color: colors[Math.floor(Math.random() * colors.length)],
      alpha: 1,
    }));

    let frame = 0;
    function draw() {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      frame += 1;

      particles.forEach((p) => {
        p.x += p.vx;
        p.y += p.vy;
        p.rot += p.vRot;
        if (frame > 95) p.alpha = Math.max(0, p.alpha - 0.02);
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.fillStyle = p.color;
        ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      });

      if (frame < 150) {
        requestAnimationFrame(draw);
      } else {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
      }
    }

    requestAnimationFrame(draw);
  }
})();
