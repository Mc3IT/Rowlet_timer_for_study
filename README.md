# Rowlet Lv. X — Focus Timer 3D (Stile PS1 / Pokémon USUM)

Applicazione web modulare senza bundler: pronta da caricare direttamente su **GitHub Pages**.

## Struttura del progetto

```text
rowlet-focus-timer/
├── index.html            # Struttura della pagina e pannelli HUD
├── css/
│   └── style.css         # Stile Pokémon Ultrasole/Ultraluna, CRT scanlines, responsive
├── js/
│   ├── config-loader.js  # Caricamento dei JSON via fetch() con fallback locale
│   ├── rowlet.js         # Modello 3D Rowlet_PS1 convertito da Blender + animazioni
│   ├── scene.js          # Scena Three.js (foresta, albero scavato, decorazioni, luci)
│   ├── audio.js          # 5 suoni ambient Web Audio, effetti 8-bit e Spotify Embed
│   ├── timer.js          # Logica timer, barra HP/EXP, Lv. X e salvataggio localStorage
│   └── main.js           # Collegamento UI, orologio simulato e loop di rendering
└── data/
    ├── config.json       # Orari, illuminazione calibrata, durate timer, opzioni PS1
    ├── dialogues.json    # Frasi di Rowlet per ogni stato
    └── playlists.json    # Playlist Spotify preimpostate (facilmente modificabili)
```

## Come pubblicarla su GitHub Pages

1. Crea un repository pubblico su GitHub (es. `rowlet-focus-timer`).
2. Carica **tutti i file e le cartelle** mantenendo la stessa struttura (`index.html` deve stare nella cartella principale, non dentro una sottocartella extra).
3. Vai su **Settings → Pages**.
4. Imposta *Source* su **Deploy from a branch**, branch **`main`**, cartella **`/ (root)`** e clicca **Save**.
5. Attendi 1–2 minuti e apri il link pubblico generato da GitHub Pages.

## Personalizzazione rapida

* **Cambiare frasi di Rowlet:** modifica `data/dialogues.json`.
* **Aggiungere o cambiare playlist Spotify:** modifica `data/playlists.json` (inserendo `type` e `spotifyId` presi dal link della playlist).
* **Regolare orari, durate o illuminazione:** modifica `data/config.json`.
* **Modificare colori / layout:** modifica `css/style.css`.

## Test in locale

Su GitHub Pages i file `.json` vengono letti automaticamente tramite `fetch()`. Se vuoi provarla in locale sul tuo PC con la lettura reale dei `.json`, avvia un mini server nella cartella del progetto:

```bash
python3 -m http.server 8000
```

e apri `http://localhost:8000` nel browser (oppure apri direttamente `index.html`: grazie al fallback in `js/config-loader.js` funzionerà comunque).
