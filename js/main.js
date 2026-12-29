/**
 * Punto di ingresso principale dell'app:
 * carica i JSON, inizializza scena 3D, timer, mixer audio, Spotify e HUD USUM.
 */
(async function () {
  const app = window.RowletApp;
  const { config, dialogues, playlists } = await app.loadAllData();

  // Elementi DOM
  const els = {
    canvas: document.getElementById("scene-canvas"),
    scanlines: document.getElementById("scanlines-overlay"),
    fxLayer: document.getElementById("mood-fx-layer"),
    levelupBanner: document.getElementById("levelup-banner"),
    levelupText: document.getElementById("levelup-text"),

    statusDot: document.getElementById("status-dot"),
    rowletLevel: document.getElementById("rowlet-level"),
    moodBadge: document.getElementById("mood-badge"),
    hpFill: document.getElementById("hp-fill"),
    expFill: document.getElementById("exp-fill"),
    hpText: document.getElementById("hp-text"),

    timerDisplay: document.getElementById("timer-display"),
    timerSub: document.getElementById("timer-sub"),

    clockDisplay: document.getElementById("clock-display"),
    clockPeriod: document.getElementById("clock-period"),
    timeButtons: document.querySelectorAll(".time-btn"),

    dialogText: document.getElementById("dialog-text"),
    btnStartStop: document.getElementById("btn-start-stop"),
    startStopLabel: document.getElementById("start-stop-label"),
    startStopSub: document.getElementById("start-stop-sub"),
    btnDuration: document.getElementById("btn-duration"),
    durationBtnSub: document.getElementById("duration-btn-sub"),
    btnMusic: document.getElementById("btn-music"),
    btnOptions: document.getElementById("btn-options"),

    drawerDuration: document.getElementById("drawer-duration"),
    drawerMusic: document.getElementById("drawer-music"),
    drawerOptions: document.getElementById("drawer-options"),
    durationPresets: document.getElementById("duration-presets"),
    customHours: document.getElementById("custom-hours"),
    customMinutes: document.getElementById("custom-minutes"),
    applyCustomDuration: document.getElementById("apply-custom-duration"),

    ambientControls: document.getElementById("ambient-controls"),
    btnMuteAmbient: document.getElementById("btn-mute-ambient"),
    spotifyPresets: document.getElementById("spotify-presets"),
    spotifyUrlInput: document.getElementById("spotify-url-input"),
    btnLoadSpotify: document.getElementById("btn-load-spotify"),
    spotifyDock: document.getElementById("spotify-dock"),
    spotifyIframe: document.getElementById("spotify-iframe"),

    resButtons: document.querySelectorAll(".seg-btn"),
    brightnessSlider: document.getElementById("brightness-slider"),
    brightnessVal: document.getElementById("brightness-val"),
    toggleJitter: document.getElementById("toggle-jitter"),
    toggleScanlines: document.getElementById("toggle-scanlines"),
    toggleAutofull: document.getElementById("toggle-autofull"),
    toggleSfx: document.getElementById("toggle-sfx"),
    btnRecenter: document.getElementById("btn-recenter"),
    btnFullscreen: document.getElementById("btn-fullscreen"),

    statSessions: document.getElementById("stat-sessions"),
    statMinutes: document.getElementById("stat-minutes"),
    statInterrupted: document.getElementById("stat-interrupted"),
    btnResetStats: document.getElementById("btn-reset-stats"),

    stopModal: document.getElementById("stop-modal"),
    btnCancelStop: document.getElementById("btn-cancel-stop"),
    btnConfirmStop: document.getElementById("btn-confirm-stop")
  };

  // Inizializza sottosistemi
  const audio = app.createAudioEngine();
  const timer = app.createTimerStore(config.app.storageKey, config.app.defaultDurationMinutes);
  const forest = app.createForestScene(els.canvas, config);

  let mood = "awake";
  let lastMidCueMin = -1;
  let fxTimer = 0;
  let angryTimeout = null;
  let happyTimeout = null;

  // Orologio simulato basato sull'orario scelto (Mattino/Tramonto/Notte)
  let simMinutes = 8 * 60 + 30;
  let simClockAccum = 0;

  function pick(list) {
    return list[Math.floor(Math.random() * list.length)];
  }

  function say(text, vars) {
    let msg = text;
    if (vars) {
      Object.keys(vars).forEach((k) => {
        msg = msg.replaceAll(`{${k}}`, String(vars[k]));
      });
    }
    els.dialogText.textContent = msg;
  }

  function spawnMoodGlyph(char, cls) {
    const pos = forest.getHeadScreenPos();
    const el = document.createElement("span");
    el.className = `mood-glyph ${cls}`;
    el.textContent = char;
    el.style.left = `${pos.x + (Math.random() * 44 - 22)}px`;
    el.style.top = `${pos.y + (Math.random() * 14 - 7)}px`;
    els.fxLayer.appendChild(el);
    setTimeout(() => el.remove(), 2500);
  }

  function updateMoodUi(newMood) {
    mood = newMood;
    forest.rowlet.setMood(newMood);
    els.statusDot.className = "status-dot";
    els.moodBadge.className = "mood-badge";

    if (newMood === "awake") {
      els.moodBadge.textContent = "SVEGLIO";
    } else if (newMood === "sleeping") {
      els.statusDot.classList.add("sleeping");
      els.moodBadge.classList.add("sleeping");
      els.moodBadge.textContent = "DORME";
    } else if (newMood === "angry") {
      els.statusDot.classList.add("angry");
      els.moodBadge.classList.add("angry");
      els.moodBadge.textContent = "ARRABBIATO!";
    } else if (newMood === "happy") {
      els.moodBadge.classList.add("happy");
      els.moodBadge.textContent = "FELICE ★";
    }
  }

  function renderStatsAndLevel() {
    const st = timer.getStats();
    els.rowletLevel.textContent = String(st.sessions);
    document.title = `Rowlet Lv. ${st.sessions} — Focus Timer 3D`;
    els.statSessions.textContent = String(st.sessions);
    els.statMinutes.textContent = `${st.totalMinutes}m`;
    els.statInterrupted.textContent = String(st.interrupted);
    els.durationBtnSub.textContent = `${st.durationMinutes} min`;
    highlightDurationPreset(st.durationMinutes);
  }

  function renderHpAndTimer() {
    const prog = timer.getProgress();
    const isRunning = timer.isRunning();
    els.timerDisplay.textContent = app.formatClock(isRunning ? timer.getRemainingSeconds() : prog.targetMin * 60);
    els.timerSub.textContent = isRunning ? "FOCUS ATTIVO" : (mood === "angry" ? "INTERROTTO!" : "IN ATTESA");

    // Barra HP: riflette i minuti trascorsi in sessione (piena in attesa, si riempie durante il focus)
    const hpPct = isRunning ? Math.max(4, prog.pct) : 100;
    els.hpFill.style.width = `${hpPct}%`;
    els.hpFill.classList.toggle("is-low", isRunning && hpPct < 22);
    els.hpFill.classList.toggle("is-mid", isRunning && hpPct >= 22 && hpPct < 55);

    els.expFill.style.width = `${isRunning ? prog.pct : 0}%`;
    els.hpText.textContent = `${prog.elapsedMin} / ${prog.targetMin} min`;
  }

  function updateClockUi() {
    const total = Math.floor(simMinutes) % 1440;
    const hh = String(Math.floor(total / 60)).padStart(2, "0");
    const mm = String(total % 60).padStart(2, "0");
    els.clockDisplay.textContent = `${hh}:${mm}`;
  }

  function applyTimeOfDay(key, silent) {
    const preset = config.timePresets[key];
    if (!preset) return;
    forest.setTimeOfDay(key, config);
    simMinutes = preset.startHour * 60 + preset.startMinute;
    els.clockPeriod.textContent = preset.label.toUpperCase();
    updateClockUi();
    els.timeButtons.forEach((b) => b.classList.toggle("is-active", b.dataset.time === key));
    if (!silent && !timer.isRunning() && dialogues.timeChange && dialogues.timeChange[key]) {
      say(dialogues.timeChange[key]);
    }
  }

  // Gestione drawer mutuamente esclusivi (senza mai smontare Spotify!)
  function toggleDrawer(target) {
    const drawers = [els.drawerDuration, els.drawerMusic, els.drawerOptions];
    const shouldOpen = !target.classList.contains("is-open");
    drawers.forEach((d) => {
      d.classList.remove("is-open");
      d.setAttribute("aria-hidden", "true");
    });
    if (shouldOpen) {
      target.classList.add("is-open");
      target.setAttribute("aria-hidden", "false");
    }
    const musicOpen = els.drawerMusic.classList.contains("is-open");
    els.spotifyDock.classList.toggle("is-hidden", !musicOpen);
  }

  document.querySelectorAll(".drawer-close").forEach((btn) => {
    btn.addEventListener("click", () => {
      const target = document.getElementById(btn.dataset.close);
      if (target) {
        target.classList.remove("is-open");
        target.setAttribute("aria-hidden", "true");
      }
      if (btn.dataset.close === "drawer-music") {
        els.spotifyDock.classList.add("is-hidden");
      }
    });
  });

  els.btnDuration.addEventListener("click", () => toggleDrawer(els.drawerDuration));
  els.btnMusic.addEventListener("click", () => toggleDrawer(els.drawerMusic));
  els.btnOptions.addEventListener("click", () => toggleDrawer(els.drawerOptions));

  // Preset durata da config.json
  function highlightDurationPreset(mins) {
    els.durationPresets.querySelectorAll(".preset-btn").forEach((b) => {
      b.classList.toggle("is-active", Number(b.dataset.minutes) === mins);
    });
  }

  config.durationPresets.forEach((p) => {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "preset-btn";
    btn.dataset.minutes = String(p.minutes);
    btn.textContent = p.label;
    btn.addEventListener("click", () => {
      if (timer.isRunning()) {
        say("Ferma prima la sessione attiva per cambiare la durata!");
        return;
      }
      timer.setDurationMinutes(p.minutes);
      els.customHours.value = String(Math.floor(p.minutes / 60));
      els.customMinutes.value = String(p.minutes % 60);
      renderStatsAndLevel();
      renderHpAndTimer();
      say(`Durata impostata su ${p.label}. Premi INIZIA quando sei pronto!`);
    });
    els.durationPresets.appendChild(btn);
  });

  els.applyCustomDuration.addEventListener("click", () => {
    if (timer.isRunning()) {
      say("Ferma prima la sessione attiva per modificare la durata!");
      return;
    }
    const hrs = Number(els.customHours.value) || 0;
    const mins = Number(els.customMinutes.value) || 0;
    const total = Math.max(1, hrs * 60 + mins);
    timer.setDurationMinutes(total);
    renderStatsAndLevel();
    renderHpAndTimer();
    say(`Durata personalizzata impostata su ${total} min.`);
  });

  // Mixer ambient procedurale
  Object.keys(audio.channels).forEach((key) => {
    const ch = audio.channels[key];
    const row = document.createElement("div");
    row.className = "ambient-item";
    const lbl = document.createElement("span");
    lbl.textContent = ch.label;
    const slider = document.createElement("input");
    slider.type = "range";
    slider.min = "0";
    slider.max = "100";
    slider.value = "0";
    const val = document.createElement("span");
    val.className = "val";
    val.textContent = "0%";
    slider.addEventListener("input", () => {
      const pct = Number(slider.value);
      val.textContent = `${pct}%`;
      audio.setVolume(key, pct / 100);
    });
    row.append(lbl, slider, val);
    els.ambientControls.appendChild(row);
  });

  els.btnMuteAmbient.addEventListener("click", () => {
    const next = !audio.isMuted();
    audio.setMuted(next);
    els.btnMuteAmbient.textContent = next ? "Mute ON" : "Mute OFF";
  });

  // Playlist Spotify da playlists.json
  playlists.presets.forEach((pl) => {
    const chip = document.createElement("button");
    chip.type = "button";
    chip.className = "sp-chip";
    chip.textContent = pl.title;
    chip.addEventListener("click", () => {
      const url = `https://open.spotify.com/embed/${pl.type}/${pl.spotifyId}?utm_source=generator&theme=0`;
      els.spotifyIframe.src = url;
      say(`Playlist Spotify caricata: ${pl.title}!`);
    });
    els.spotifyPresets.appendChild(chip);
  });

  els.btnLoadSpotify.addEventListener("click", () => {
    const embedUrl = app.parseSpotifyEmbedUrl(els.spotifyUrlInput.value);
    if (!embedUrl) {
      say("Link Spotify non riconosciuto. Incolla un link da open.spotify.com o URI spotify:...");
      return;
    }
    els.spotifyIframe.src = embedUrl;
    els.spotifyUrlInput.value = "";
    say("Contenuto Spotify caricato nel player!");
  });

  // Fullscreen helper
  function toggleFullscreen(forceEnter) {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else if (!forceEnter) {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  // Avvio / Interruzione Focus
  els.btnStartStop.addEventListener("click", () => {
    if (!timer.isRunning()) {
      clearTimeout(angryTimeout);
      clearTimeout(happyTimeout);
      timer.start();
      lastMidCueMin = -1;
      updateMoodUi("sleeping");
      els.btnStartStop.classList.add("is-running");
      els.startStopLabel.textContent = "FERMA";
      els.startStopSub.textContent = "Non svegliare Rowlet!";
      audio.playSfx("start");
      say(pick(dialogues.focusStart));
      if (els.toggleAutofull.checked) {
        toggleFullscreen(true);
      }
      renderHpAndTimer();
    } else {
      els.stopModal.classList.remove("is-hidden");
    }
  });

  els.btnCancelStop.addEventListener("click", () => {
    els.stopModal.classList.add("is-hidden");
  });

  els.btnConfirmStop.addEventListener("click", () => {
    els.stopModal.classList.add("is-hidden");
    timer.interrupt();
    els.btnStartStop.classList.remove("is-running");
    els.startStopLabel.textContent = "INIZIA";
    els.startStopSub.textContent = "Focus + Schermo int.";
    updateMoodUi("angry");
    forest.triggerShake(0.32);
    audio.playSfx("angry");
    for (let i = 0; i < 4; i++) {
      setTimeout(() => spawnMoodGlyph("💢", "angry"), i * 180);
    }
    say(pick(dialogues.interrupted));
    renderStatsAndLevel();
    renderHpAndTimer();

    clearTimeout(angryTimeout);
    angryTimeout = setTimeout(() => {
      if (!timer.isRunning()) {
        updateMoodUi("awake");
        say(pick(dialogues.awake));
      }
    }, 6500);
  });

  // Orario Mattino / Tramonto / Notte
  els.timeButtons.forEach((btn) => {
    btn.addEventListener("click", () => applyTimeOfDay(btn.dataset.time, false));
  });

  // Click diretto sul modello Rowlet 3D
  forest.setOnRowletPoke(() => {
    audio.playSfx("poke");
    spawnMoodGlyph(timer.isRunning() ? "Z" : "♪", timer.isRunning() ? "zzz" : "star");
    if (!timer.isRunning() && mood === "awake") {
      say(pick(dialogues.poke));
    }
  });

  // Opzioni PS1 e luminosità
  els.resButtons.forEach((btn) => {
    btn.addEventListener("click", () => {
      els.resButtons.forEach((b) => b.classList.remove("is-active"));
      btn.classList.add("is-active");
      forest.setResolution(btn.dataset.res, config);
    });
  });

  els.brightnessSlider.addEventListener("input", () => {
    const val = Number(els.brightnessSlider.value);
    els.brightnessVal.textContent = `${val.toFixed(2)}×`;
    forest.setBrightness(val);
  });

  els.toggleJitter.addEventListener("change", () => forest.setJitter(els.toggleJitter.checked));
  els.toggleScanlines.addEventListener("change", () => els.scanlines.classList.toggle("is-on", els.toggleScanlines.checked));
  els.toggleSfx.addEventListener("change", () => audio.setSfxEnabled(els.toggleSfx.checked));
  els.btnRecenter.addEventListener("click", () => forest.recenter());
  els.btnFullscreen.addEventListener("click", () => toggleFullscreen(false));

  els.btnResetStats.addEventListener("click", () => {
    if (confirm("Azzerare livello Lv. X, minuti totali e statistiche di Rowlet?")) {
      timer.resetAll();
      renderStatsAndLevel();
      say("Statistiche azzerate! Rowlet riparte dal Lv. 0.");
    }
  });

  // Resize responsivo
  window.addEventListener("resize", () => forest.resize(config));

  // Stato iniziale
  const initStats = timer.getStats();
  els.customHours.value = String(Math.floor(initStats.durationMinutes / 60));
  els.customMinutes.value = String(initStats.durationMinutes % 60);
  applyTimeOfDay(config.app.defaultTimeOfDay, true);
  renderStatsAndLevel();
  renderHpAndTimer();
  say(pick(dialogues.awake));

  // Loop principale
  let lastTs = performance.now();
  let elapsed = 0;

  function loop(now) {
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    elapsed += dt;

    // Avanzamento orologio simulato (1 minuto ogni 10 secondi reali)
    simClockAccum += dt;
    if (simClockAccum >= 10) {
      simClockAccum -= 10;
      simMinutes += 1;
      updateClockUi();
    }

    // Tick del Focus Timer
    if (timer.isRunning()) {
      const res = timer.tick();
      renderHpAndTimer();

      const prog = timer.getProgress();
      if (prog.elapsedMin > 0 && prog.elapsedMin !== lastMidCueMin && prog.elapsedMin % 5 === 0) {
        lastMidCueMin = prog.elapsedMin;
        say(pick(dialogues.focusMid), { min: prog.elapsedMin });
      }

      if (res.completed) {
        const st = timer.getStats();
        els.btnStartStop.classList.remove("is-running");
        els.startStopLabel.textContent = "INIZIA";
        els.startStopSub.textContent = "Focus + Schermo int.";
        updateMoodUi("happy");
        audio.playSfx("levelup");
        renderStatsAndLevel();
        renderHpAndTimer();
        say(pick(dialogues.completed), { lv: st.sessions, min: res.elapsedMinutes });

        els.levelupText.textContent = `Rowlet sale al Lv. ${st.sessions}!`;
        els.levelupBanner.classList.add("is-show");
        for (let i = 0; i < 6; i++) {
          setTimeout(() => spawnMoodGlyph("★", "star"), i * 160);
        }

        clearTimeout(happyTimeout);
        happyTimeout = setTimeout(() => {
          els.levelupBanner.classList.remove("is-show");
          if (!timer.isRunning()) {
            updateMoodUi("awake");
          }
        }, 5500);
      }
    }

    // Particelle Zzz periodiche mentre dorme
    fxTimer += dt;
    if (mood === "sleeping" && fxTimer >= 1.35) {
      fxTimer = 0;
      spawnMoodGlyph("Z", "zzz");
    } else if (mood === "angry" && fxTimer >= 0.9) {
      fxTimer = 0;
      spawnMoodGlyph("!", "angry");
    }

    forest.updateAndRender(dt, elapsed);
    requestAnimationFrame(loop);
  }

  requestAnimationFrame(loop);
})();
