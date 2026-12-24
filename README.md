# Millibar weather

Static web app, no build step and no API keys. `index.html` holds the page and styles, `app.js` the logic.

- Deploy: GitHub Pages serves the `main` branch from the root folder, so every push goes live.
- One-file copy: `python3 build.py` writes `millibar-weather.html`.
- Add or remove a model: one line in `MODELS` in `app.js`. The last value is its rain-map folder in Open-Meteo's `data_spatial` bucket; leave it out if there is none.

Data: Open-Meteo (free for non-commercial use, about 10,000 calls a day), RainViewer (personal use, last 2 hours, zoom 7), OpenFreeMap. Keep the credit line.

DWD ICON models have no rain map because DWD's native triangular grid is not supported by `@openmeteo/weather-map-layer` 0.3.3.

Minute cast: `nowcastCore` in `app.js` tracks echoes over the last six RainViewer scans and moves the newest one along that motion. It assumes showers keep their size and direction, so new showers forming on the spot are missed.
