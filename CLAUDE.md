# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

Sääppi is a client-only weather dashboard (React 19, Vite 8, TypeScript, Tailwind 4). There is no backend: the browser calls Open-Meteo, Nominatim and Windy directly.

## Commands

```bash
npm run dev         # dev server, http://localhost:5173
npm run build       # type check, then production build to dist/
npm run preview     # serve the build
npm run lint        # ESLint; 3 react-refresh warnings on the context files are expected
npm run typecheck   # tsc --noEmit
```

- There is no test suite.
- ESLint has `no-undef` and `no-unused-vars` turned off, so only the type check catches undefined or unused identifiers. The dev server does not type-check.

Pushing to `main` deploys to GitHub Pages (`.github/workflows/main.yml`), and a type error fails that build. Lint does not run in CI. Vite's `base` is `/saappi/` only when `GITHUB_ACTIONS=true`, otherwise `/`.

`VITE_WINDY_API_KEY` is optional and only enables the webcam feed; everything else works without keys.

## Architecture

`App.tsx` (`AppContent`) is the hub. It calls most of the data hooks, owns the selected date, and passes data down as props. Components are flat in `src/`; `TemperatureChart`, `WebcamFeed` and `WeatherRadar` are lazy-loaded.

**Location drives everything.** `locationToFetch` is the searched location if it has valid coordinates, otherwise the browser geolocation. Forecast, timezone, alerts, air quality and webcams are all keyed on it.

**Forecast pipeline.** `useWeatherData` fetches from Open-Meteo, validates with `openMeteoSchema` (`schemas.ts`), then converts the column arrays into `timelines.hourly[]` / `timelines.daily[]` of `{ time, values }` (`types.ts`). Components only see the transformed shape. Adding a forecast field means changing four places: the request params, the Zod schema, the transform, and the type. Each remote source has its own React Query hook (`use*.ts`) with its own `staleTime`.

**Weather codes** are WMO codes as returned by Open-Meteo. Each code is mapped separately in `WeatherIcons.tsx`, `BackgroundManager.tsx`, `WeatherEffects.tsx`, `useWeatherAlerts.ts` and the `weather` section of `translations.ts`. The 1000–8000 codes in icon filenames and some comments are left over from an earlier provider (Tomorrow.io style).

**Alerts are not official warnings.** `useWeatherAlerts` makes its own 48-hour forecast request and derives alerts from thresholds. Their text lives in `WeatherAlerts.tsx`, not `translations.ts`.

**Persistence.** The searched location and favorites are stored in localStorage through `locationPersistence.ts`, which also re-geocodes older records saved without coordinates. Both hooks wait until stored data has loaded before writing, so the initial empty state does not overwrite it.

## Conventions

- **Times:** Open-Meteo is called with `timezone=auto`, so time strings are local to the *viewed location* and carry no offset. `new Date(str)` reads them in the browser's timezone. To find "now", format the current time in the location's timezone with `Intl.DateTimeFormat("sv-SE", { timeZone })` and compare strings, as `getCurrentHourData` in `utils.ts` does. To format a time string, append `Z` and format with `timeZone: "UTC"`, as `WeatherAlerts.tsx` does.
- **Units:** data stays metric (°C, m/s, mm) in state. Convert and format only at render, with the `useUnits()` helpers. Wind is requested in m/s via `windspeed_unit: "ms"`, which any new wind request must also set.
- **Text:** UI strings go through `t()` from `useLanguage()`. Add new keys to the `Translation` interface and to both `en` and `fi` in `translations.ts`.
- **Dark mode** is the `body-dark-mode` class on `<body>` plus a `darkMode` prop/context, not Tailwind's `dark:` variant. `BackgroundManager` separately sets a `bg-*-day/night` class on `<body>` from the current weather. Text placed directly on that background must use `--on-weather-top` / `--on-weather-bottom` (`App.css`), not the mode's colour.
- **Styling** mixes Tailwind utilities with per-component CSS files and inline styles. Bootstrap and Recharts have been removed: the chart is hand-written SVG, and the Bootstrap selectors remaining in `App.css` are leftovers. Don't use Bootstrap classes or components.
