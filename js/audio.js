/**
 * Motore audio procedurale Web Audio API (5 suoni ambient + effetti 8-bit)
 * e helper per convertire link / URI Spotify in Embed URL.
 */
window.RowletApp = window.RowletApp || {};

(function (app) {
  function createNoiseBuffer(ctx, durationSec, mode) {
    const length = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, length, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let lastOut = 0;
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1;
      if (mode === "brown") {
        lastOut = (lastOut + 0.02 * white) / 1.02;
        data[i] = lastOut * 2.8;
      } else {
        data[i] = white * 0.6;
      }
    }
    return buffer;
  }

  app.createAudioEngine = function () {
    let ctx = null;
    let masterGain = null;
    let muted = false;
    let sfxEnabled = true;

    const channels = {
      wind: { label: "🌬 Vento bosco", value: 0, gain: null },
      rain: { label: "🌧 Pioggia fine", value: 0, gain: null },
      crickets: { label: "🦗 Grilli notte", value: 0, gain: null },
      fire: { label: "🔥 Fuocherello", value: 0, gain: null },
      drone: { label: "🎹 Drone lo-fi", value: 0, gain: null }
    };

    function ensureContext() {
      if (ctx) {
        if (ctx.state === "suspended") ctx.resume().catch(() => {});
        return ctx;
      }
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx) return null;
      ctx = new AudioCtx();
      masterGain = ctx.createGain();
      masterGain.gain.value = muted ? 0 : 0.8;
      masterGain.connect(ctx.destination);

      const brownBuf = createNoiseBuffer(ctx, 4.0, "brown");
      const whiteBuf = createNoiseBuffer(ctx, 4.0, "white");

      // 1. Vento nel bosco (brown noise filtrato con LFO lento)
      const windSrc = ctx.createBufferSource();
      windSrc.buffer = brownBuf;
      windSrc.loop = true;
      const windFilter = ctx.createBiquadFilter();
      windFilter.type = "bandpass";
      windFilter.frequency.value = 340;
      windFilter.Q.value = 0.9;
      const windLfo = ctx.createOscillator();
      windLfo.frequency.value = 0.14;
      const windLfoGain = ctx.createGain();
      windLfoGain.gain.value = 180;
      windLfo.connect(windLfoGain).connect(windFilter.frequency);
      channels.wind.gain = ctx.createGain();
      channels.wind.gain.gain.value = channels.wind.value;
      windSrc.connect(windFilter).connect(channels.wind.gain).connect(masterGain);
      windSrc.start();
      windLfo.start();

      // 2. Pioggia fine
      const rainSrc = ctx.createBufferSource();
      rainSrc.buffer = whiteBuf;
      rainSrc.loop = true;
      const rainFilter = ctx.createBiquadFilter();
      rainFilter.type = "bandpass";
      rainFilter.frequency.value = 1400;
      rainFilter.Q.value = 0.5;
      channels.rain.gain = ctx.createGain();
      channels.rain.gain.gain.value = channels.rain.value;
      rainSrc.connect(rainFilter).connect(channels.rain.gain).connect(masterGain);
      rainSrc.start();

      // 3. Grilli notturni (impulsi modulati)
      const crkOsc = ctx.createOscillator();
      crkOsc.type = "sine";
      crkOsc.frequency.value = 3400;
      const crkMod = ctx.createOscillator();
      crkMod.frequency.value = 14;
      const crkModGain = ctx.createGain();
      crkModGain.gain.value = 0.5;
      const crkVca = ctx.createGain();
      crkVca.gain.value = 0;
      crkMod.connect(crkModGain).connect(crkVca.gain);
      channels.crickets.gain = ctx.createGain();
      channels.crickets.gain.gain.value = channels.crickets.value * 0.08;
      crkOsc.connect(crkVca).connect(channels.crickets.gain).connect(masterGain);
      crkOsc.start();
      crkMod.start();

      // 4. Fuocherello (rumble caldo)
      const fireSrc = ctx.createBufferSource();
      fireSrc.buffer = brownBuf;
      fireSrc.loop = true;
      const fireFilter = ctx.createBiquadFilter();
      fireFilter.type = "lowpass";
      fireFilter.frequency.value = 260;
      channels.fire.gain = ctx.createGain();
      channels.fire.gain.gain.value = channels.fire.value;
      fireSrc.connect(fireFilter).connect(channels.fire.gain).connect(masterGain);
      fireSrc.start();

      // 5. Drone lo-fi (accordo di quinta soffuso)
      const droneFilter = ctx.createBiquadFilter();
      droneFilter.type = "lowpass";
      droneFilter.frequency.value = 420;
      channels.drone.gain = ctx.createGain();
      channels.drone.gain.gain.value = channels.drone.value * 0.14;
      [130.81, 196.0, 261.63].forEach((freq, i) => {
        const osc = ctx.createOscillator();
        osc.type = i === 1 ? "triangle" : "sine";
        osc.frequency.value = freq;
        osc.detune.value = (i - 1) * 4;
        osc.connect(droneFilter);
        osc.start();
      });
      droneFilter.connect(channels.drone.gain).connect(masterGain);

      return ctx;
    }

    function setVolume(key, rawValue) {
      const ch = channels[key];
      if (!ch) return;
      const v = Math.max(0, Math.min(1, rawValue));
      ch.value = v;
      if (v > 0) ensureContext();
      if (ch.gain && ctx) {
        const scale = key === "crickets" ? 0.035 : (key === "drone" ? 0.14 : 0.45);
        ch.gain.gain.setTargetAtTime(v * scale, ctx.currentTime, 0.08);
      }
    }

    function setMuted(flag) {
      muted = !!flag;
      if (masterGain && ctx) {
        masterGain.gain.setTargetAtTime(muted ? 0 : 0.8, ctx.currentTime, 0.05);
      }
    }

    function setSfxEnabled(flag) {
      sfxEnabled = !!flag;
    }

    function playTone(freq, duration, type, startDelay) {
      if (!sfxEnabled || muted) return;
      const c = ensureContext();
      if (!c) return;
      const t = c.currentTime + (startDelay || 0);
      const osc = c.createOscillator();
      const gain = c.createGain();
      osc.type = type || "square";
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.06, t);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
      osc.connect(gain).connect(c.destination);
      osc.start(t);
      osc.stop(t + duration + 0.02);
    }

    function playSfx(kind) {
      if (kind === "start") {
        playTone(392, 0.11, "triangle", 0);
        playTone(523.25, 0.16, "triangle", 0.1);
      } else if (kind === "angry") {
        playTone(220, 0.14, "sawtooth", 0);
        playTone(165, 0.22, "sawtooth", 0.12);
      } else if (kind === "poke") {
        playTone(587.33, 0.08, "triangle", 0);
        playTone(783.99, 0.11, "triangle", 0.07);
      } else if (kind === "levelup") {
        [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          playTone(f, i === 3 ? 0.35 : 0.12, "square", i * 0.1);
        });
      }
    }

    return {
      channels,
      setVolume,
      setMuted,
      isMuted: () => muted,
      setSfxEnabled,
      playSfx
    };
  };

  // Converte qualsiasi URL o URI Spotify in embed URL valido
  app.parseSpotifyEmbedUrl = function (input) {
    if (!input) return null;
    const raw = input.trim();
    const supported = ["playlist", "album", "track", "episode", "show"];

    // Formato spotify:playlist:ID
    const uriMatch = raw.match(/^spotify:(playlist|album|track|episode|show):([a-zA-Z0-9]+)$/);
    if (uriMatch) {
      return `https://open.spotify.com/embed/${uriMatch[1]}/${uriMatch[2]}?utm_source=generator&theme=0`;
    }

    // Formato https://open.spotify.com/(intl-it/)?playlist/ID...
    const urlMatch = raw.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(playlist|album|track|episode|show)\/([a-zA-Z0-9]+)/i);
    if (urlMatch && supported.includes(urlMatch[1].toLowerCase())) {
      return `https://open.spotify.com/embed/${urlMatch[1].toLowerCase()}/${urlMatch[2]}?utm_source=generator&theme=0`;
    }

    return null;
  };
})(window.RowletApp);
