# Millibar weather

Static web app, no build step and no API keys. `index.html` holds the page and styles, `app.js` the logic.

- Deploy: GitHub Pages serves the `main` branch from the root folder, so every push goes live.
- One-file copy: `python3 build.py` writes `millibar-weather.html`.
- Add or remove a model: one line in `MODELS` in `app.js`. The last value is its rain-map folder in Open-Meteo's `data_spatial` bucket; leave it out if there is none.

Data: Open-Meteo (free for non-commercial use, about 10,000 calls a day), RainViewer (personal use, last 2 hours, zoom 7), OpenFreeMap. Keep the credit line.

DWD ICON models have no rain map because DWD's native triangular grid is not supported by `@openmeteo/weather-map-layer` 0.3.3.

Minute cast: `nowcastCore` in `app.js` tracks echoes over the last six RainViewer scans and moves the newest one along that motion. It assumes showers keep their size and direction, so new showers forming on the spot are missed.

Best match (`mix`): rain, temperature and cloud come from KNMI HARMONIE NL for its first 60 hours (Netherlands and surroundings), then from ECMWF AIFS. Wind and the rest come from HARMONIE, then Open-Meteo's automatic blend. Smooth quantities cross over during 6 hours. See `blend` in `app.js`.

meteoblue: each person enters their own free key in the app. It is stored only in that browser (`mb.mbkey`). Never put a key in this repository.

Light and dark: follows the phone, or the choice under settings (`mb.theme`). `skyOf` holds the sky colours of both.

`#at=lat,lon,name` opens the app at a place without saving it. The home screen widget uses it.

Turbulence is an extra tab, off until switched on in the settings (`mb.tb`). It works out the Ellrod index (TI2) from GFS winds along a great circle, or above the spot. Limits 4, 8 and 12. Not for flight planning.

The guide (settings, "How to read the data") lives in `HOWTO` and `GUIDE` in `app.js`. Every model in `MODELS` needs an entry in `GUIDE`.
