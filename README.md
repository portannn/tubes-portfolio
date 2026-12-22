# Tubes Portfolio — Vue 3

Interactive dark-aurora team portfolio built with **Vue 3** and **Vite**.

## Features

- **Welcome Screen**: Deep obsidian backdrop with smoky purple aurora glow, centered pill navbar (`About`, `Experience`, `Education`, `Projects`, `Skills`, `Contact`), spaced `WELCOME` hero, and `CLICK TO ENTER` button.
- **Team identity**: The welcome screen shows the team name, summary and focus from `src/data/team.js`.
- **Featured Projects**: Below the welcome screen (`PROJECTS` button or scroll). A picture-only carousel of three project screenshots in a browser or phone frame: swipe on touch screens, arrows beside the picture with a mouse, ← → keys and dots. Clicking a picture opens the project. Choose the projects and add their screenshots in `src/data/featuredProjects.js`.
- **All Projects**: From the carousel. Every member's projects as cards, with search, a member dropdown, category filters (`Web`, `Mobile`, `UI/UX`, `Backend`) and an empty state. A project's categories are its `groups` field in `src/data/characters.js`.
- **Select Your Character**: Clicking `CLICK TO ENTER` (or clicking the welcome screen) transitions smoothly to the **Select Your Character** page displaying **Dio**, **Fahmi**, **Triztan**, and **Seto**.
- **Individual Character Portfolios**: Selecting any character opens their personalized portfolio page with `About`, `Experience`, `Education`, `Projects`, `Skills`, `Certificates`, and `Contact` sections plus quick character switcher tabs.
- **Full-Page Detail Views**: Clicking `View Details` on any Experience, Project, or Certificate opens a dedicated full-page detail screen with structured sections and prev/next navigation.

## Getting Started

```bash
npm install
cp .env.example .env    # then fill in MOCKAPI_URL and EDIT_PASSWORD (see below)
npm run dev
```

## Routes (Vue Router)

| Address | Screen |
|---|---|
| `/` | Welcome: team identity and featured projects |
| `/projects` | All projects (search, filters) |
| `/select` | Character select |
| `/members/:id` | A member's portfolio; `?section=projects` jumps to a section |
| `/members/:id/:section/:index` | Detail of one experience, project or certificate (`section` = `experience`, `projects` or `certificates`); `?from=welcome` or `?from=projects` sets where its Back button leads when the page was opened from a link |

Defined in `src/router/index.js`. `App.vue` wires each screen's props and events and plays the comic / elemental transition before every navigation. Browser Back / Forward work, and a page comes back at the scroll position it was left at. The intro plays only when the site is opened at `/`. Unknown members or items redirect to the nearest page that exists.

Hosting needs a single-page-app fallback (every path serves `index.html`) so links like `/members/dio` work on reload; `npm run dev` and `npm run preview` already do this.

Full site map, user-flow diagrams, component hierarchy, and reusable component contracts are documented in [docs/user-flow-dan-struktur-komponen.md](docs/user-flow-dan-struktur-komponen.md).

## Team data API (mockapi.io)

The roster (names, bios, experience, projects, contact, ...) is stored in a [mockapi.io](https://mockapi.io) resource. The browser only calls the site's own `/api/characters`; that server function (`api/characters.js`, logic in `server/handleCharacters.js`) talks to mockapi, so the mockapi address never reaches the browser.

1. Create a mockapi.io project and a resource named **`characters`**.
2. Put the project's address in `.env`: `MOCKAPI_URL=https://<project-id>.mockapi.io` (plus its prefix, such as `/api/v1`, if the project has one). The full resource URL ending in `/characters` works too.
3. Upload the data: `node scripts/seed-mockapi.mjs` (add `--replace` to overwrite existing records, `--dry-run` to only preview). The script reads every record back and checks it arrived unchanged.
4. Restart `npm run dev` after changing `.env`.

mockapi gives each record its own numeric `id`, so a member's id (`dio`, `fahmi`, ...) is stored as `slug`, and `order` keeps the roster order.

The site shows a **loading** screen while waiting, an **error** screen (no connection, timeout after 10 s, HTTP error, bad data, missing config) with *Try again*, and an **empty** screen when the list is empty. *Use offline copy* falls back to the data bundled in `src/data/characters.js`, marked with an "Offline data" badge.

Code: `src/services/charactersApi.js` (requests), `src/composables/useCharacters.js` (shared state), `src/components/ApiStatusScreen.vue` (loading / error / empty).

## Editing portfolios (CRUD)

Each member's portfolio has a **?** button in the bottom-right corner. It asks "What's the password?"; the right answer (`EDIT_PASSWORD`) turns on edit mode for that browser tab.

| Section | Create | Read | Update | Delete |
|---|---|---|---|---|
| Experience, Education, Projects, Skill groups | ✓ | ✓ | ✓ | ✓ |
| Contact links | | ✓ | ✓ | |

| Request | Does | Password |
|---|---|---|
| `GET /api/characters` | the roster | no |
| `POST /api/characters` | checks the password | yes |
| `PUT /api/characters?slug=<member>` | saves the changed sections of one member | yes |

- The password is checked by the server on every save, not only in the browser. Only the sections in the table can be written, links must be `http(s)`, and a wrong password is answered after a short delay. There is no lock-out, so use a long password.
- One password for the whole team. If two people edit the same section of the same member at once, the last save wins.
- Edits live in mockapi only. `node scripts/seed-mockapi.mjs --replace` overwrites them with `src/data/characters.js`.
- Editing is off on the offline copy. Certificates and images are not editable.

## Deploying to Vercel

Import the repository (preset **Vite**), then add `MOCKAPI_URL` and `EDIT_PASSWORD` under Settings → Environment Variables (without a `VITE_` prefix) and redeploy. `vercel.json` sends every address except `/api/…` to `index.html`.

## Tests

Unit tests use [Vitest](https://vitest.dev) with Vue Test Utils and jsdom; they live in `tests/`.

```bash
npm test            # run once
npm run test:watch  # re-run on every save
```

| File | Covers |
|---|---|
| `charactersApi.test.js` | URL cleanup, record parsing and sorting, and every API outcome: success, empty list, no config, network error, timeout, HTTP error (404 hint), bad JSON, caller abort |
| `useProjectShowcase.test.js` | search, member and category filters, category counts, reset, empty result; featured carousel wrap-around |
| `ransom.test.js` | ransom-note lettering: word grouping, capital first letter, same text gives the same look |
| `P5Button.test.js` | button vs link, variants, disabled / loading, external link attributes |
| `P5Modal.test.js` | dialog roles, Esc / backdrop / ✕, persistent mode, Tab trap, scroll lock, focus return |
| `P5Footer.test.js` | text, link events, back-to-top event |
| `handleCharacters.test.js` | the server: reading, right / wrong / missing password, saving one section, refused data |
| `editForms.test.js` | edit forms: saving unchanged data changes nothing, required fields, link checks, new ids |

On Windows, open the project with a capital drive letter (`C:\...`): Vitest fails every file when the path is `c:\...`.

The full list of cases with results (unit and manual) is in [docs/test-cases.md](docs/test-cases.md).

## Customization

Edit `src/data/characters.js` to update names, roles, bios, `avatarUrl`, experience, education, projects, skills, certificates, and contact links for each member, then run `node scripts/seed-mockapi.mjs --replace` so the API has the same data (this discards edits made through the **?** button).
