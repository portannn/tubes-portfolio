# Test cases and results

Tugas Besar UI Lanjut, Team Portfolio Website ("The Phantom Thieves").
Last run: 2026-12-07, branch `portofolio-triztan`; section 3 counts and section 4a on 2026-12-19 (editing feature, not yet committed).

## 1. Scope and approach

| Level | What it checks | Tool | Where |
|---|---|---|---|
| Unit tests | Data loading and its states, filtering, lettering logic, and the reusable components (`P5Button`, `P5Modal`, `P5Footer`) in isolation | Vitest 5, Vue Test Utils, jsdom | `tests/` (section 3) |
| Manual / browser tests | What a visitor sees and does: pages, navigation, states, dialogs, responsive layout | A browser; the "Pass" results in section 4 come from headless Microsoft Edge driven by a script | section 4 |

Out of scope for now: unit tests of whole screens (`CharacterPortfolio`, `DetailPage`), the router, and the audio code (BGM and sound effects). Tests of other browsers and real phones are listed in section 5.

## 2. Summary of results

| Group | Cases | Pass | Fail | Not run |
|---|---|---|---|---|
| Unit tests | 135 | 135 | 0 | 0 |
| Manual / browser tests (sections 4 and 4a) | 44 | 33 | 0 | 11 |

Unit test environment: Node v24.15.0, Vitest 5.1.2, jsdom. Run it yourself:

```bash
npm install
npm test
```

Expected output: `Test Files 8 passed (8)`, `Tests 82 passed (82)`. On Windows the path must start with a capital drive letter (`C:\...`).

## 3. Unit test cases

### Team data API (`charactersApi`)

File: `tests/charactersApi.test.js`

| ID | Unit | Test case and expected behaviour | Result |
|---|---|---|---|
| UT-API-01 | toBaseUrl | trims spaces and trailing slashes | Pass |
| UT-API-02 | toBaseUrl | accepts the resource URL itself | Pass |
| UT-API-03 | toBaseUrl | returns an empty string for nothing | Pass |
| UT-API-04 | normalizeCharacter | uses slug as the app id and drops mockapi fields | Pass |
| UT-API-05 | normalizeCharacter | falls back to the numeric id | Pass |
| UT-API-06 | parseCharacters | sorts by order | Pass |
| UT-API-07 | parseCharacters | accepts an empty list | Pass |
| UT-API-08 | parseCharacters | rejects data that is not a list | Pass |
| UT-API-09 | parseCharacters | rejects a list where no record has a name | Pass |
| UT-API-10 | parseCharacters | skips broken records but keeps the good ones | Pass |
| UT-API-11 | fetchCharacters | returns the characters on success | Pass |
| UT-API-12 | fetchCharacters | returns an empty list for an empty answer (empty state) | Pass |
| UT-API-13 | fetchCharacters | fails with code "config" when no address is set | Pass |
| UT-API-14 | fetchCharacters | fails with code "network" when fetch throws | Pass |
| UT-API-15 | fetchCharacters | fails with code "http" and the status on an error answer | Pass |
| UT-API-16 | fetchCharacters | hints at the resource name on 404 | Pass |
| UT-API-17 | fetchCharacters | fails with code "format" on invalid JSON | Pass |
| UT-API-18 | fetchCharacters | fails with code "timeout" when the server is too slow | Pass |
| UT-API-19 | fetchCharacters | passes a caller abort through instead of reporting a network error | Pass |

### Project showcase and featured carousel

File: `tests/useProjectShowcase.test.js`

| ID | Unit | Test case and expected behaviour | Result |
|---|---|---|---|
| UT-SHW-01 | useProjectShowcase | lists every project of every member | Pass |
| UT-SHW-02 | useProjectShowcase | is not filtered at the start | Pass |
| UT-SHW-03 | useProjectShowcase | filters by search text, case-insensitively | Pass |
| UT-SHW-04 | useProjectShowcase | needs every word of the search to match | Pass |
| UT-SHW-05 | useProjectShowcase | filters by member | Pass |
| UT-SHW-06 | useProjectShowcase | filters by category and counts them | Pass |
| UT-SHW-07 | useProjectShowcase | reset clears every filter | Pass |
| UT-SHW-08 | useFeaturedProjects | only shows featured ids that exist in the data | Pass |
| UT-SHW-09 | useFeaturedProjects | wraps around at both ends | Pass |
| UT-SHW-10 | useFeaturedProjects | reports whether the slide changed | Pass |

### Ransom-note lettering (`ransomWords`)

File: `tests/ransom.test.js`

| ID | Unit | Test case and expected behaviour | Result |
|---|---|---|---|
| UT-RSM-01 | ransomWords | groups letters by word | Pass |
| UT-RSM-02 | ransomWords | keeps the letters of the text (case aside) | Pass |
| UT-RSM-03 | ransomWords | starts every word with a capital | Pass |
| UT-RSM-04 | ransomWords | is deterministic: the same text always looks the same | Pass |
| UT-RSM-05 | ransomWords | looks different for a different seed | Pass |
| UT-RSM-06 | ransomWords | numbers letters in reading order across words | Pass |
| UT-RSM-07 | ransomWords | gives every letter a style and a tone from 0 to 3 | Pass |
| UT-RSM-08 | ransomWords | returns nothing for empty or blank text | Pass |
| UT-RSM-09 | ransomWords | collapses extra spaces between words | Pass |

### `P5Button` component

File: `tests/P5Button.test.js`

| ID | Unit | Test case and expected behaviour | Result |
|---|---|---|---|
| UT-BTN-01 | P5Button | renders a button with the slot text | Pass |
| UT-BTN-02 | P5Button | applies the variant and size classes | Pass |
| UT-BTN-03 | P5Button | emits click and passes extra attributes through | Pass |
| UT-BTN-04 | P5Button | can be a submit button | Pass |
| UT-BTN-05 | P5Button | does not react when disabled | Pass |
| UT-BTN-06 | P5Button | is busy and blocked while loading | Pass |
| UT-BTN-07 | P5Button | renders a link when given href | Pass |
| UT-BTN-08 | P5Button | opens an external link in a new tab safely | Pass |
| UT-BTN-09 | P5Button | drops the href of a disabled link | Pass |

### `P5Modal` component

File: `tests/P5Modal.test.js`

| ID | Unit | Test case and expected behaviour | Result |
|---|---|---|---|
| UT-MOD-01 | P5Modal | renders nothing while closed | Pass |
| UT-MOD-02 | P5Modal | renders into <body> as a labelled modal dialog | Pass |
| UT-MOD-03 | P5Modal | can be an alertdialog | Pass |
| UT-MOD-04 | P5Modal | moves focus to the first field and locks page scroll | Pass |
| UT-MOD-05 | P5Modal | closes with Escape | Pass |
| UT-MOD-06 | P5Modal | closes from the ✕ button and the backdrop | Pass |
| UT-MOD-07 | P5Modal | ignores Escape and the backdrop when persistent | Pass |
| UT-MOD-08 | P5Modal | can hide the ✕ button | Pass |
| UT-MOD-09 | P5Modal | keeps Tab inside the dialog | Pass |
| UT-MOD-10 | P5Modal | gives the footer slot a close function | Pass |
| UT-MOD-11 | P5Modal | unlocks scroll and returns focus when it closes | Pass |

### `P5Footer` component

File: `tests/P5Footer.test.js`

| ID | Unit | Test case and expected behaviour | Result |
|---|---|---|---|
| UT-FTR-01 | P5Footer | shows the team name, tagline and year | Pass |
| UT-FTR-02 | P5Footer | has no link area without links | Pass |
| UT-FTR-03 | P5Footer | emits navigate with the key of the clicked link | Pass |
| UT-FTR-04 | P5Footer | emits top from the back-to-top button | Pass |

## 4. Manual / browser test cases

Environment for the cases marked "Pass": Microsoft Edge (headless), viewport 1366×768 and 390×844 (phone), `npm run dev`, data from the team API or the bundled copy. "Not run" means the case is written and ready, but nobody has executed it for this document yet; fill in the result column when it is done.

### Pages and navigation

| ID | Case | Steps | Expected | Result |
|---|---|---|---|---|
| MT-NAV-01 | Home opens | Open `/` and skip the intro | The welcome screen loads without console errors and shows the footer at the bottom (Home itself is not offered there) | Pass |
| MT-NAV-02 | All projects opens | Open `/projects` | The page loads without console errors; the footer offers Home and The team | Pass |
| MT-NAV-03 | Character select has no footer | Open `/select` | Four characters; no footer shown | Pass |
| MT-NAV-04 | Member portfolio | Open `/members/dio` | The portfolio loads without console errors, including the Contact section; footer shown | Pass |
| MT-NAV-05 | Project detail | Open `/members/seto/projects/0` | The detail page loads without console errors; footer shown | Pass |
| MT-NAV-06 | Footer navigation | On a member page, press "All projects" in the footer | The All projects page opens (`/projects`) | Pass |
| MT-NAV-07 | Footer hides the current page | Compare the footer buttons on Home, All projects and a member page | The button for the page you are on is not shown | Pass |
| MT-NAV-08 | Browser Back / Forward | Move through three pages, press Back then Forward | Each page returns, at its old scroll position | Not run |
| MT-NAV-09 | Unknown address | Open `/members/nobody` | Redirect to the nearest page that exists, no blank screen | Not run |

### Data states (API)

| ID | Case | Steps | Expected | Result |
|---|---|---|---|---|
| MT-API-01 | Loading state | Open `/?api=slow` | A loading screen for about 4 s, then the site | Not run |
| MT-API-02 | Error state: server | Open `/?api=error` | Error screen that names the HTTP problem, with "Try again" and "Use offline copy" | Not run |
| MT-API-03 | Error state: no connection | Open `/?api=offline` | Error screen for no connection | Not run |
| MT-API-04 | Error state: timeout | Open `/?api=timeout` | Error screen for a slow server | Not run |
| MT-API-05 | Empty state | Open `/?api=empty` | Empty screen instead of a blank page | Not run |
| MT-API-06 | Offline copy | On an error screen press "Use offline copy" | Site opens with an "Offline data" badge | Not run |

### Contact form and dialog

| ID | Case | Steps | Expected | Result |
|---|---|---|---|---|
| MT-CON-01 | Dialog opens on submit | Fill name, email and message on a member page, press Send Message | A dialog "Message prepared" opens; the form is cleared | Pass |
| MT-CON-02 | Dialog accessibility | Inspect the open dialog | `role="dialog"`, `aria-modal="true"`, labelled by its title; it sits directly under `<body>` | Pass |
| MT-CON-03 | Focus moves in | Open the dialog | Focus is on the OK button; the page behind does not scroll | Pass |
| MT-CON-04 | Focus stays in | Press Tab five times, then Shift+Tab | Focus never leaves the dialog | Pass |
| MT-CON-05 | Close with ✕, Esc and backdrop | Open the dialog three times; close it each way | It closes within about 0.3 s, page scroll works again | Pass |
| MT-CON-06 | Focus returns | Close the dialog opened from the Send Message button | Focus is back on that button | Pass |
| MT-CON-07 | Empty fields | Press Send Message with an empty form | The browser asks for the required fields; no dialog | Not run |
| MT-CON-08 | External links | Inspect GitHub and LinkedIn buttons in the Contact section | They open in a new tab (`target="_blank"`, `rel="noreferrer"`); the e-mail button does not | Pass |

### Responsive layout

| ID | Case | Steps | Expected | Result |
|---|---|---|---|---|
| MT-RSP-01 | Phone: no sideways scroll | At 390 px wide open a member page and scroll to the bottom | Page width equals screen width (390/390) | Pass |
| MT-RSP-02 | Phone: dialog | Open the dialog at 390 px | It fits the screen; the buttons are readable | Pass |
| MT-RSP-03 | Phone: footer | Scroll to the bottom at 390 px | Footer buttons wrap into rows, nothing is cut off | Pass |
| MT-RSP-04 | Desktop widths | Check Home, All projects and a member page at 1920, 1366 and 1024 px | No overlap or cut-off text | Not run |
| MT-RSP-05 | Real phone and Safari | Open the deployed site on a phone (Safari and Chrome) | Same as MT-RSP-01 to 03; audio volume may differ on iOS | Not run |

### Seto portfolio and project detail pages (desktop & mobile)

Run 2026-12-22 against `npm run dev` with live MockAPI data (`1366×768` desktop and `390×844` mobile).

| ID | Case | Steps | Expected | Result |
|---|---|---|---|---|
| MT-SETO-01 | Portfolio desktop & 3 projects | Open `/members/seto` at `1366×768` and scroll through all sections | Profile (Seto Romie Dharmansyah), Experience, Education, all 3 projects (Car Dealer Marketplace, GymBro, 4 Abadi — Interactive Team Portfolio), Skills, Contact, and Footer render cleanly with no console errors or horizontal overflow | Pass |
| MT-SETO-02 | Project detail completeness (desktop) | Open `/members/seto/projects/0`, `/1`, and `/2` at `1366×768` | Each project loads its Project Preview screenshot(s) without 404/broken images and displays all 4 detail sections (Background & Objectives, Key Features, Technology Stack, My Contribution) plus tech tags | Pass |
| MT-SETO-03 | Portfolio responsive (mobile) | Open `/members/seto` at `390×844` and scroll from hero to footer | All sections remain readable, footer buttons wrap cleanly, and there is no sideways page scroll | Pass |
| MT-SETO-04 | Project detail responsive (mobile) | Open `/members/seto/projects/2` at `390×844` | Project Preview images scale inside the viewport, all 4 detail sections are readable, and there is no sideways page scroll | Pass |

## 4a. Editing portfolios (CRUD)

Run 2026-12-19 in headless Edge against a local mockapi stand-in, not the real mockapi.io. The 20 new unit tests are in `tests/handleCharacters.test.js` and `tests/editForms.test.js` (they are not listed one by one in section 3).

| ID | Case | Steps | Expected | Result |
|---|---|---|---|---|
| MT-CRUD-01 | Visitor | Open a member page | A ? button; no edit or delete buttons | Pass |
| MT-CRUD-02 | Wrong password | Press ?, type a wrong password | "Wrong password.", edit mode stays off | Pass |
| MT-CRUD-03 | Right password | Press ?, type the password | "Edit mode" shows; add / edit / delete buttons appear | Pass |
| MT-CRUD-04 | Required field | Save an empty project form | "Title is required.", nothing is sent | Pass |
| MT-CRUD-05 | Create | Add a project to a member who has none | The card appears and has a detail page; other sections unchanged | Pass |
| MT-CRUD-06 | Update | Edit an experience title | The form is filled in; the new title shows and is stored | Pass |
| MT-CRUD-07 | Create skill group | Add a group under Hard Skills | It appears and is stored | Pass |
| MT-CRUD-08 | Unsafe link | Save `javascript:alert(1)` as the GitHub link | Refused | Pass |
| MT-CRUD-09 | Delete | Delete a project | A confirmation first; then it is gone | Pass |
| MT-CRUD-10 | Reload and exit | Reload, then press Exit | Edit mode and data survive the reload; Exit hides the buttons | Pass |
| MT-CRUD-11 | Phone | At 390 px use edit mode and open a form | No sideways scroll; the dialog fits | Pass |
| MT-CRUD-12 | Offline copy | Use the offline copy | No ? button | Pass |

## 5. Known limits and open items

- Section 4 "Pass" results come from a scripted headless Edge run (`Test Harness/pc/ui-check.mjs` in the team vault), not from a person clicking through a real window.
- Firefox, Safari and real phones have not been checked for the newest screens.
- The contact form does not send anything yet; the "Message prepared" dialog only confirms the form was filled. Its test cases will change when the real "Hubungi tim" flow (validation, cancel confirmation, API POST, reference number) is added.
- Whole-screen unit tests and router tests are still to be written.
