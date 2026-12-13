# MovieSearch

**Every film, in focus.**

Search any film and see everything about it in one place: cast and crew, where it
is streaming, renting or on sale near you, the trailer, stills and reviews — in a
cinematic, liquid-glass interface that runs on the web and as an Android app.

Live site: <https://wencateisch.github.io/Movie-Search-App/>

## What it does

- **Search and browse** — instant search, trending today, genre browsing and
  filters for year, rating, original language and sort order.
- **Indian cinema** — a dedicated hub for Telugu, Tamil, Hindi, Malayalam,
  Kannada, Bengali, Marathi, Punjabi and Gujarati films, plus the whole Indian
  catalogue. Telugu leads, with its essential list, newest releases and every
  film TMDB has on record.
- **Film pages** — artwork, synopsis, runtime, certification, score, watch
  providers by country, trailer sheet, cast rail, crew grid, photo lightbox,
  community reviews and the rest of the collection.
- **Cast and crew** — person pages with biography, known-for films and full
  filmography, plus "more with this cast and crew" rails built from overlapping
  credits.
- **Saved** — a watchlist and a recently-viewed shelf kept on the device, no
  account required.
- **Native feel** — glass panels, tap ripples, spring transitions, haptics and a
  floating iOS-style tab bar.

## Run it

```bash
npm install
cp .env.example .env      # optional: your own TMDB key
npm run dev
```

Other scripts:

| Script | What it does |
| --- | --- |
| `npm run build` | Type-check, then build the web app into `dist/` |
| `npm run preview` | Serve the production build locally |
| `npm run typecheck` | TypeScript only |
| `npm run icons` | Regenerate web, Android and splash artwork from the vector mark |
| `npm run android:sync` | Build, then copy the web app into the Android project |
| `npm run android:build` | Build, sync and produce a debug APK |
| `npm run android:apk` | Produce the APK without rebuilding the web bundle |
| `npm run test` | Run the unit tests (Vitest) |
| `npm run deploy` | Build and publish `dist/` to the `gh-pages` branch |

## Android

The app ships through Capacitor. Requirements: JDK 17 and Android SDK 34.

```bash
npm run android:build
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```

`android:sync` alone is enough when you only need to refresh the web bundle in
Android Studio.

## Data

Metadata, artwork, credits, videos and reviews come from
[TMDB](https://www.themoviedb.org/). Watch availability is TMDB's JustWatch data.
This product uses the TMDB API but is not endorsed or certified by TMDB.

`api.tmdb.org` is tried before `api.themoviedb.org`, because some networks time
out on the latter. Set `VITE_TMDB_API_KEY` (or `VITE_TMDB_READ_TOKEN`) in `.env`
to use your own key instead of the built-in demo one.

Indian cinema uses TMDB's own tags rather than a hand-made list: an industry page
is a saved query (`with_original_language=te` for Telugu, `with_origin_country=IN`
for "All Indian"), so the catalogue stays as complete and current as TMDB itself.
A film missing from an industry page is missing from TMDB — the search box still
finds it by title.

## Project map

```
src/
  components/   design-system primitives, cards, sheets, rails
  lib/          TMDB client, router, store, hooks, native bridges, industries
  pages/        Home, Search, Movie, Person, Collection, Industry, Watchlist, Settings
  styles/       base tokens, layout, and per-screen CSS
scripts/        asset generation, Android build, gh-pages deploy
android/        Capacitor Android project
```

## Changes

Every update is recorded in [CHANGELOG.md](CHANGELOG.md) — including a short
"What's new" block written for users. The pre-1.0 history of the original app is
in [CHANGES.md](CHANGES.md).
