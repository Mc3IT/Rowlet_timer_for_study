/**
 * Caricamento dei file JSON in /data tramite fetch() (ideale per GitHub Pages),
 * con fallback integrato nel caso si apra index.html direttamente via file://.
 */
window.RowletApp = window.RowletApp || {};

(function (app) {
  const FALLBACK_CONFIG = {
    app: {
      title: "Rowlet Lv. X — Focus Timer 3D",
      storageKey: "rowlet_focus_usum_v2",
      defaultDurationMinutes: 25,
      defaultTimeOfDay: "morning",
      defaultBrightness: 1.0,
      defaultResolution: "360p",
      defaultJitter: true,
      defaultScanlines: true
    },
    durationPresets: [
      { label: "1m test", minutes: 1 },
      { label: "15m", minutes: 15 },
      { label: "25m", minutes: 25 },
      { label: "45m", minutes: 45 },
      { label: "60m", minutes: 60 },
      { label: "90m", minutes: 90 },
      { label: "2h", minutes: 120 },
      { label: "3h", minutes: 180 },
      { label: "4h", minutes: 240 },
      { label: "6h", minutes: 360 },
      { label: "8h", minutes: 480 }
    ],
    resolutions: {
      "240p": { label: "PS1 240p", height: 240 },
      "360p": { label: "PS1 360p", height: 360 },
      sharp: { label: "Nitido", height: 0 }
    },
    timePresets: {
      morning: {
        label: "Mattino", icon: "☀", startHour: 8, startMinute: 30,
        skyTop: "#4D8FD6", skyBottom: "#CBE6FA", fogColor: "#9DC8EA", fogNear: 18, fogFar: 52,
        ambientColor: "#E8F0F8", ambientIntensity: 0.36,
        sunColor: "#FFF4DC", sunIntensity: 0.62, sunPos: [3.5, 5.5, 4.2],
        fillColor: "#B8D4EE", fillIntensity: 0.18, fillPos: [-3.5, 2.2, -3.0],
        fairyColor: "#FFD492", fairyIntensity: 0.16, fairyDistance: 8.0, fairyEmissive: 0.45,
        starsOpacity: 0.0, firefliesOpacity: 0.0, showSun: true, showMoon: false,
        grassTint: "#4D8F41", leafTint: "#2E7037"
      },
      sunset: {
        label: "Tramonto", icon: "🌇", startHour: 18, startMinute: 45,
        skyTop: "#4D3366", skyBottom: "#EB8D58", fogColor: "#C47A63", fogNear: 16, fogFar: 48,
        ambientColor: "#B58D8E", ambientIntensity: 0.30,
        sunColor: "#FFAE70", sunIntensity: 0.58, sunPos: [6.5, 2.6, 3.0],
        fillColor: "#6E5D94", fillIntensity: 0.20, fillPos: [-4.0, 2.5, -2.5],
        fairyColor: "#FFBD6E", fairyIntensity: 0.44, fairyDistance: 9.0, fairyEmissive: 0.95,
        starsOpacity: 0.28, firefliesOpacity: 0.55, showSun: true, showMoon: false,
        grassTint: "#466E36", leafTint: "#2E522B"
      },
      night: {
        label: "Notte", icon: "🌙", startHour: 22, startMinute: 30,
        skyTop: "#0B132B", skyBottom: "#1C2E52", fogColor: "#152340", fogNear: 14, fogFar: 44,
        ambientColor: "#3E4E70", ambientIntensity: 0.28,
        sunColor: "#A8C0FF", sunIntensity: 0.30, sunPos: [-3.5, 6.0, 3.2],
        fillColor: "#2D3C5C", fillIntensity: 0.14, fillPos: [3.0, 2.0, -3.0],
        fairyColor: "#FFC470", fairyIntensity: 0.72, fairyDistance: 9.5, fairyEmissive: 1.0,
        starsOpacity: 0.95, firefliesOpacity: 0.95, showSun: false, showMoon: true,
        grassTint: "#22402C", leafTint: "#183324"
      }
    }
  };

  const FALLBACK_DIALOGUES = {
    awake: [
      "Rowlet si guarda intorno nel nido. Pronto per una sessione di focus?",
      "Rowlet sistema il papillon di foglie. Scegli la durata e premi INIZIA!"
    ],
    focusStart: [
      "Shhh... Rowlet si è addormentato profondamente. Non interrompere il timer!"
    ],
    focusMid: [
      "Zzz... {min} min già passati! Rowlet è ancora nel mondo dei sogni."
    ],
    interrupted: [
      "HEY! Hai svegliato Rowlet di soprassalto! Non è per niente contento..."
    ],
    completed: [
      "Sessione completata! Rowlet si sveglia riposato ed è salito al Lv. {lv}!"
    ],
    poke: ["Hoo! Rowlet saltella felice nel nido!"],
    timeChange: {
      morning: "È spuntato il sole nella radura! Buongiorno da Rowlet.",
      sunset: "Il cielo si tinge d'arancio... si accendono le lucine nella tana!",
      night: "Scende la notte sul bosco: le lucciole illuminano il nido di Rowlet."
    }
  };

  const FALLBACK_PLAYLISTS = {
    presets: [
      { id: "lofi-beats", title: "Lofi Beats", type: "playlist", spotifyId: "37i9dQZF1DWWQRwui0ExPn" },
      { id: "peaceful-piano", title: "Peaceful Piano", type: "playlist", spotifyId: "37i9dQZF1DX4sWSpwq3LiO" },
      { id: "instrumental-study", title: "Instrumental Study", type: "playlist", spotifyId: "37i9dQZF1DX9sIqqvKsjG8" },
      { id: "ambient-relax", title: "Ambient Relaxation", type: "playlist", spotifyId: "37i9dQZF1DX3Ogo9pFvBkY" }
    ]
  };

  async function safeFetchJson(path, fallback) {
    try {
      const res = await fetch(path, { cache: "no-store" });
      if (!res.ok) throw new Error("HTTP " + res.status);
      return await res.json();
    } catch (err) {
      console.warn("Uso fallback per " + path + ":", err.message);
      return fallback;
    }
  }

  app.loadAllData = async function () {
    const [config, dialogues, playlists] = await Promise.all([
      safeFetchJson("./data/config.json", FALLBACK_CONFIG),
      safeFetchJson("./data/dialogues.json", FALLBACK_DIALOGUES),
      safeFetchJson("./data/playlists.json", FALLBACK_PLAYLISTS)
    ]);
    return { config, dialogues, playlists };
  };
})(window.RowletApp);
