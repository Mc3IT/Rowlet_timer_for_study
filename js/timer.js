/**
 * Gestione stato Focus Timer, persistenza livelli/statistiche su localStorage
 * e formattazione tempi da 1 minuto fino a oltre 12 ore.
 */
window.RowletApp = window.RowletApp || {};

(function (app) {
  app.formatClock = function (totalSeconds) {
    const s = Math.max(0, Math.floor(totalSeconds));
    const hrs = Math.floor(s / 3600);
    const mins = Math.floor((s % 3600) / 60);
    const secs = s % 60;
    const pad = (n) => String(n).padStart(2, "0");
    return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
  };

  app.createTimerStore = function (storageKey, defaultMinutes) {
    function loadStats() {
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          return {
            sessions: Number(parsed.sessions) || 0,
            totalMinutes: Number(parsed.totalMinutes) || 0,
            interrupted: Number(parsed.interrupted) || 0,
            durationMinutes: Number(parsed.durationMinutes) || defaultMinutes
          };
        }
      } catch (e) {
        console.warn("Impossibile leggere localStorage:", e);
      }
      return {
        sessions: 0,
        totalMinutes: 0,
        interrupted: 0,
        durationMinutes: defaultMinutes
      };
    }

    const stats = loadStats();

    function saveStats() {
      try {
        localStorage.setItem(storageKey, JSON.stringify(stats));
      } catch (e) {
        console.warn("Impossibile salvare localStorage:", e);
      }
    }

    let running = false;
    let totalSeconds = stats.durationMinutes * 60;
    let remainingSeconds = totalSeconds;
    let startedAt = 0;

    function setDurationMinutes(mins) {
      const clamped = Math.max(1, Math.min(1440, Math.round(mins)));
      stats.durationMinutes = clamped;
      totalSeconds = clamped * 60;
      if (!running) {
        remainingSeconds = totalSeconds;
      }
      saveStats();
      return clamped;
    }

    function start() {
      if (running) return;
      running = true;
      totalSeconds = stats.durationMinutes * 60;
      remainingSeconds = totalSeconds;
      startedAt = Date.now();
    }

    function interrupt() {
      if (!running) return;
      running = false;
      remainingSeconds = totalSeconds;
      stats.interrupted += 1;
      saveStats();
    }

    function tick() {
      if (!running) return { completed: false, remainingSeconds };
      const elapsedSec = (Date.now() - startedAt) / 1000;
      remainingSeconds = Math.max(0, totalSeconds - elapsedSec);
      if (remainingSeconds <= 0) {
        running = false;
        stats.sessions += 1;
        stats.totalMinutes += stats.durationMinutes;
        remainingSeconds = totalSeconds;
        saveStats();
        return { completed: true, elapsedMinutes: stats.durationMinutes, remainingSeconds: 0 };
      }
      return { completed: false, remainingSeconds };
    }

    function getProgress() {
      const elapsedSec = running ? Math.max(0, totalSeconds - remainingSeconds) : 0;
      const pct = totalSeconds > 0 ? Math.min(100, (elapsedSec / totalSeconds) * 100) : 0;
      const elapsedMin = Math.floor(elapsedSec / 60);
      return { elapsedSec, elapsedMin, targetMin: stats.durationMinutes, pct };
    }

    function resetAll() {
      stats.sessions = 0;
      stats.totalMinutes = 0;
      stats.interrupted = 0;
      saveStats();
    }

    return {
      getStats: () => ({ ...stats }),
      isRunning: () => running,
      getRemainingSeconds: () => remainingSeconds,
      setDurationMinutes,
      start,
      interrupt,
      tick,
      getProgress,
      resetAll
    };
  };
})(window.RowletApp);
