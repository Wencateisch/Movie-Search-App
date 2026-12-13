# Changelog

Every update to MovieSearch gets an entry here. Two readers matter:

1. **You, later** — what changed, where, and why, so an improvement starts from
   context instead of guesswork.
2. **Users** — the short "What's new" block at the top of each release, which can
   be pasted into a store listing, a GitHub release or a message.

Format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and
versions follow [Semantic Versioning](https://semver.org/spec/v2.0.0.html).
`CHANGES.md` holds the pre-1.0 history of the original app; this file starts with
the rebuild.

---

## How to log a change

1. While working, add bullets under **`[Unreleased]`** in the right group.
2. Write each bullet as an outcome, not a commit — "Filter sheet no longer
   overflows on phones", not "fix CSS".
3. When releasing, copy the date in, rename `[Unreleased]` to the new version,
   and leave a fresh empty `[Unreleased]` above it.
4. Keep the newest version at the top.
5. Bump the number honestly:
   - **Major** — a saved-state or layout break users would notice.
   - **Minor** — a new screen, feature or setting.
   - **Patch** — fixes, wording, polish.

Group names: `Added`, `Changed`, `Fixed`, `Removed`, `Security`.
Not every release needs every group.

```md
## [Unreleased]

### Added
- …

### Fixed
- …
```

---

## [Unreleased]

_Nothing yet — the next change goes here._

---

## [1.1.0] — 2026-12-13

Indian cinema becomes a first-class destination — Telugu first — alongside the
shipping work that made the rebuild live, fast and usable offline.

### What's new for users

> Indian cinema now has its own tab. Open **India** to browse Telugu, Tamil,
> Hindi, Malayalam, Kannada, Bengali, Marathi, Punjabi and Gujarati films, or the
> whole Indian catalogue at once. Telugu opens first, with the highest-rated
> films, the newest releases and every Telugu film TMDB knows about, paged as far
> as you scroll. Search can be filtered by language, and every film page links
> straight to its industry. Availability defaults to your country, with a
> one-tap "Use India" switch.

### Added

- **India hub.** A fifth tab (`#/india`) plus per-industry pages
  (`#/industry/telugu`, `#/industry/tamil`, …) driven by TMDB discover:
  - 10 industries: Telugu, Tamil, Hindi, Malayalam, Kannada, Bengali, Marathi,
    Punjabi, Gujarati, and "All Indian" via `with_origin_country=IN`.
  - "The essential list" (rating-weighted), "Just released", and a paged
    complete catalogue sortable by popularity, rating, release date or box
    office.
  - Region chip with a "Use India" shortcut so streaming availability is right
    for Indian viewers.
- **Telugu rails on Discover.** "Telugu cinema" and "Indian cinema, all
  languages" rows after Popular, plus a language strip for all ten industries.
- **Language filter in Search.** Original-language chips (Telugu, Tamil, Hindi,
  Malayalam, Kannada, Bengali, Marathi, Punjabi, Gujarati, English), carried in
  the URL as `lang=te` so a filtered search can be shared.
- **Industry link on film pages.** A Telugu/Tamil/… chip in the hero meta jumps
  to that industry, and the "Original language" fact now reads the film's true
  original language.
- **Offline support.** A service worker caches the app shell, artwork and recent
  API responses. Reopening a film you have already viewed works with no network,
  and the watchlist stays usable. Registration is skipped inside the Android
  WebView, where the bundle is already local.
- **"Listed in other regions."** When the selected country has no streaming
  listing, the watch section names the countries that do and offers a chip per
  country to switch the region in place.
- **`npm run deploy`.** Publishes `dist` to the `gh-pages` branch with git
  plumbing (a throwaway index), so deploying never switches branches or touches
  uncommitted work.
- **`npm run android:build` / `npm run android:apk`.** Finds a JDK 17 and a local
  Gradle when the wrapper download is blocked, syncs the web build and prints the
  APK path.
- **Tests.** `npm run test` runs 41 Vitest checks over route parsing, industries,
  formatting helpers, image URL building, certification and regional-release
  fallbacks.

### Changed

- **Route-level code splitting.** Every screen is its own chunk; the entry
  bundle dropped from ~400 kB to ~293 kB (97 kB gzipped), with screens loading on
  demand behind a quiet skeleton.
- **Invalid links recover.** `/movie/abc`, `/movie/0` and unknown routes now fall
  back to Discover instead of rendering an empty page.
- **Home top bar** now frosts once you scroll, so the brand no longer sits over
  bright artwork.
- The empty watch section explains that a film may still be in cinemas or
  awaiting a home release, instead of implying it cannot be watched at all.
- Android version is now `1.1.0` (versionCode 3); the debug APK builds at ~5.3 MB.

### Fixed

- GitHub Pages was still serving the old pre-rebuild app; it now serves the
  rebuilt site from `gh-pages` (with `.nojekyll` so hashed assets are published
  untouched).
- "Original language" no longer takes the first spoken language, which showed
  the wrong language for films with dubs or multiple languages.

### Known gaps and good next steps

- TV series are intentionally out of scope; the API layer is ready for `/tv`.
- A signed release build (`.aab`/`.apk`) and a Play Store listing are still
  needed before distribution; the debug APK installs for testing.
- Industry pages list TMDB's catalogue; films TMDB has not catalogued (or tagged
  with a different original language) cannot appear. "All Indian" mitigates this.
- Film pages opened for the first time still need a connection.
- Watch availability depends on JustWatch coverage; a "notify me" affordance
  around upcoming releases would be a natural next step.
- Tests cover pure helpers; the API host fallback and cache still rely on manual
  checks.

---

## [1.0.0] — 2026-12-12

The first release of the rebuilt app: a complete cinematic movie browser with a
liquid-glass interface, packaged for the web and for Android.

### What's new for users

> MovieSearch is a new app. Search any film and see everything about it in one
> place — the cast and crew, where it is streaming, renting or on sale near you,
> the trailer, stills and reviews. You can save films to a watchlist, browse by
> genre, follow an actor into their filmography, and jump to other films that
> share the same cast or crew. Every tap ripples, every panel is glass, and it
> all works offline for what you have already saved.

### Added

**Look and feel**

- A cinematic dark canvas with a champagne accent, slow aurora light, film grain
  and frosted glass panels that pick up a specular highlight from the pointer.
- Live tap feedback everywhere: a ripple from the exact touch point, an expanding
  wave and a soft bloom on buttons, chips, cards and tabs.
- An iOS-style floating bottom tab bar (Discover, Search, Saved, Settings) with
  safe-area padding, plus spring page transitions and a scroll-aware mini header
  on detail screens.
- A settings switch for glass intensity (Soft / Regular / Bold), a reduce-motion
  mode that calms the ambient light and ripples, and optional haptic feedback.

**Screens**

- **Discover** — a featured hero with backdrop, title art, tagline, rating,
  runtime and certification, a trailer button, and rails for trending, top-rated,
  popular and per-genre films, plus "surprise me" for a random pick.
- **Search** — instant debounced results, recent searches you can clear, trending
  today, genre browsing, an All / Movies / People switch, and advanced filters for
  sort order, minimum rating, a year range and genre.
- **Film** — where to watch in your country grouped into streaming, free with ads,
  rent and buy with provider logos and JustWatch attribution; a trailer sheet with
  related clips; the cast rail and full crew grid; "more with this cast and crew"
  rails built from overlapping filmographies; a photo mosaic with a full-screen
  lightbox; community reviews; the rest of the collection; IMDb and TMDB links;
  and a share sheet.
- **Person** — portrait hero, biography with read-more, life facts, known-for
  films and a filmography with Acting / Crew switching.
- **Collection** — full-bleed backdrop and the films in release order.
- **Saved** — a local watchlist and a recently-viewed shelf, no account needed.
- **Settings** — region for availability and age ratings, preferred language for
  titles and synopses, appearance options, and the data-source preference.

**App and platform**

- Installable web app: manifest, SVG and PNG icons, a maskable icon, an Apple
  touch icon and a dark splash screen.
- Android build through Capacitor 6 with a branded adaptive launcher icon, round
  icon, portrait and landscape splash screens, and dark system bars.

### Changed

- The front end moved from Create React App to Vite 7 + React 18 + TypeScript.
  The build now writes to `dist/`, and `npm run build` also type-checks.
- Data comes from the TMDB v3 API with an automatic host fallback, short-lived
  caching, shared in-flight requests and a cooldown after a rate limit, so a slow
  or blocked host does not take the app down.
- Availability and age ratings follow the selected country; titles, taglines and
  synopses follow the selected language wherever TMDB has a translation.
- Artwork is served responsively (srcset + lazy loading) and retried twice before
  falling back to a designed film-strip plate instead of a broken image.
- Phone layout pass at 390 × 844: the film hero drops the tiny poster and keeps the
  score ring inline, the action row fits on one line, rails snap to the gutter, and
  the settings, filter and filmography headers stack instead of clipping.

### Fixed

- Film details could sit on a loading skeleton forever when React StrictMode
  aborted and reissued the first request.
- Fixed-position chrome (mini header, bottom sheets, lightbox) could be positioned
  against the page instead of the viewport after a page transition.
- Small icon-only buttons collapsed to a few pixels wide.
- Home rails overflowed their column and clipped the last card.
- The filter sheet's year inputs ran past the sheet on phones.
- The glass-intensity switch cut "Regular" short and the region control wrapped
  mid-word on phones.
- The collection hero sat outside the page gutter and could cause sideways scroll.
- The person page's back button floated over the biography; it now has a proper
  mini header with the name and a share action.

### Removed

- The obsolete Create React App sources, its `public/index.html` and
  `react-scripts`, so Vite resolves `src/main.tsx` and ships no stale shell.

### Technical notes

- **Stack:** Vite 7, React 18, TypeScript (strict), Framer Motion, lucide-react,
  Capacitor 6.
- **Data:** TMDB for metadata, artwork, credits, videos, reviews and watch
  providers (JustWatch). A demo key is built in as a fallback and can be replaced
  with `VITE_TMDB_API_KEY` or `VITE_TMDB_READ_TOKEN` in `.env`.
- **Hosts:** `api.tmdb.org` is tried first because some networks time out on
  `api.themoviedb.org`; the second host is used automatically if the first fails.
- **Cross-credits:** computed on the device by intersecting up to nine key people's
  `combined_credits` from a pool of four people per film.
- **Storage:** the watchlist, recently viewed, region, language and appearance
  choices live in `localStorage`.
- **Android:** requires JDK 17 and Android SDK 34; `npm run android:build` syncs the
  web build and produces a debug APK (`android/app/build/outputs/apk/debug/`).
  The Gradle wrapper download can be blocked on some networks; a local Gradle 8.2.1
  install (`gradle assembleDebug`) works as a fallback. The 1.0.0 debug APK builds
  at ~5 MB with minSdk 22 and targetSdk 34.

### Known gaps and good next steps

- TV series are intentionally out of scope for 1.0; the API layer is ready for
  `/tv` endpoints.
- Watch availability depends on JustWatch coverage, so some titles show nothing —
  worth adding a clear "no legal options found in your region" line.
- Route-level code splitting would trim the ~400 kB initial script.
- A service worker could cache the last few film pages for true offline browsing.
- Automated tests for the API layer's host fallback and the filter/route parsing
  would protect the trickiest logic.
