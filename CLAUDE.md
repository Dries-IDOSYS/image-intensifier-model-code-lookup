# CLAUDE.md

Context for Claude sessions in this repository.
Read this file before you start work.
`README.md` describes the folders, the CSV columns and the value forms. Do not repeat it here.

## Project

A static web page to look up image intensifier tube model codes.
The user types a model code. The page shows the specification values from the test sheet.
The page supports more than one manufacturer, for example Photonis, L3 and Elbit.
It runs on GitHub Pages. The workflow `.github/workflows/deploy-pages.yml` publishes `main`. There is no build step.

This is a rewrite of the old site `Dries-IDOSYS/Photonis-Tube-Code-Database`.

## Hard rules

- **Do not use data or decode rules from the old site.** Its tube entries and rules are not verified.
  Use the old site only as a design specification (layout, colours, behaviour). Do not copy its code.
  Exception (owner request, v0.6.3): `js/background-scintillation.js` uses the scintillation algorithm of the old site.
- **Do not search for tube specifications.** The owner supplies all tube data.
- **Do not add, change or delete real tube data** in `data/tubes.csv` unless the owner asks.
- All project output is in English: code, comments, identifiers, documentation, commit messages.
- UI text, comments and documentation follow ASD-STE100 (Simplified Technical English):
  max 20 words per sentence, one instruction per sentence, active voice, one word for one meaning.
- Accessibility target is WCAG 2.2 level AA: 4.5:1 text contrast, 3:1 control borders,
  full keyboard use, visible focus, visible labels, 44 px touch targets, `prefers-reduced-motion`.
  Mention each accessibility trade-off to the owner.

## Way of working

- The owner chats in Dutch. Technical terms can stay in English.
- Send a short plan (scope, approach, open questions) before work that has more than a few steps
  or that makes files. Wait for approval.
- Ask when a request is not clear. Do not fill gaps with assumptions.
- Keep to the scope. Mention other issues in one line, and do not act on them.
- Give at most 2–3 options with trade-offs and a recommendation.
- Separate verified facts from expectations. Do not invent details.
- Git: one branch and one pull request for each step. Merge a pull request only when the owner
  approves that pull request.
- Before a pull request: run `npm test`, `npm run lint` and `npm run format:check`.
  For UI changes, also test in a browser at about 1000 px and 375 px wide.
- Raise the version in `package.json`, the footer in `index.html` and the "Status" section of
  `README.md` together.

## Code conventions

- Plain HTML, CSS and JavaScript (ES modules). Propose a framework or library before you add one.
- Self-host fonts and libraries. No CDN.
- Design values only as custom properties in `css/tokens.css`. Contrast values are in its header.
- BEM class names (`block__element--modifier`). camelCase in JavaScript. No abbreviations.
- `const` by default. Short functions with one task. Use `textContent` for data in the DOM.
- Semantic HTML first. ARIA only when necessary. Buttons for actions, links for navigation.
- Field keys, labels, units and conversions are defined in `js/fields.js` only.
- Tests use `node --test` in `tests/`.

## Decisions

Data:

- One CSV row is one tube specification. The delimiter can be `,` or `;` (auto-detected).
  The owner edits the CSV in Apple Numbers and exports UTF-8.
- `manufacturer` is shown as "Brand". There is no separate `brand` column.
- A slash in `manufacturer` separates two makers of one tube, for example `Photonis/DEP` (v0.7.9).
  The page shows "Photonis / DEP" (`js/manufacturer.js`). The brand search lists the tube under each maker.
  There is no suggestion "Photonis/DEP". The decoder reads the code when one maker is a decoded maker.
  `Photonis-DEP` (dash) is one company, not two makers.
- `specificationVersion` is optional. Rows with the same code become columns in one table,
  in CSV order. Rows with different values have the sign ≠.
- Value columns contain bare numbers in 4 forms: `30`, `Over 72`, `Less than 0.20`,
  `16000 to 22000`. The page adds the metric unit. A value in another form shows without changes,
  and the console names the row and column.
- No thousands separator. A comma before exactly 3 digits is rejected, because `16,000` is ambiguous.
- Gain is in cd/m²/lx. The row "Gain (imperial)" shows gain × π in fL/fc, rounded to 3 significant
  digits.
- SNR and FOM have no unit. EGAC range is text with its unit in the value (V or Ω).
- `data/test-tubes.csv` holds fictitious test tubes. The page loads it in place of
  `data/tubes.csv` when the address has `?test`. Keep these test tubes.
- `data/metadata.json` field `dataUpdated` (`YYYY-MM-DD`) sets the date in "About this data".
  The deploy workflow sets it to the date of the last commit that changed `data/tubes.csv`.

- `family`, `color` (`Green`/`White`), `format`, `autoGating` (`Yes`/`No`) and `outputWindow` (value in mm)
  are CSV columns. "Color" is the US spelling everywhere: label, column, `?color=`.
- "Code" table (was "Code explanation"), rows in this order: Brand, Family, Color, Auto-gating, Image,
  Flag, Series number, Suffix, Format, Output window. There is no "Series" row, because series = family.
  Empty rows go to the closed list "Not decoded".
  Legacy code `AB1234CD`: Family = `12`, Image = `3`, Flag = `4`, Suffix = `CD`.
  Modern code: Series number = all 4 digits `1234`. Suffix = all characters after the 4 core digits.
  The sheet output window shows in "Specification", below useful cathode diameter.
  The "Code" row "Output window" shows only when a sheet has no output window value.
- A sheet value always has priority. The decoder fills only empty values.
  When the decoder value differs from the sheet value, the console shows a warning.

Decoder (v0.7.0):

- `js/decoder.js` holds the decode rules and has no DOM code. `js/code-rows.js` prepares the "Code" rows.
- The rules come from the owner only. The source is the tab "Rules" of the owner's Claude Doc
  "Decoder rules": https://claude.ai/artifact/8WCs83YLg4YKnDCgWUEHSo. Change a rule only when the owner asks.
- The decoder reads the codes of Photonis, Photonis-DEP, DEP and DEDAL. DEDAL makes Photonis tubes under
  license. Legacy codes start with `X` (`12-34-5-6-7(8)`). Modern codes start with `R` or `Z`.
- Marks: blue italic = value from the code. Orange italic with the word "uncertain" = uncertain value
  from the code. Sheet values have the normal text color. "About this data" explains the marks
  (v0.7.1; there is no legend below the "Code" table).
- A decoded row has a tag with its code part, next to the row name. There is no tag when the value is
  the code part, for example a series number.
- Rows that a code format does not have show "Not in this code" in "Not decoded".
- The console compares a family by its full name, its name before the parentheses, or its short name (SHD-3).
  For a modern code, a sheet family with "+" agrees with the decoded family without "+".
- A sheet family with a known short name shows the full decoder name (v0.7.10): `SHD-3` and `Supergen`
  show "Super High Definition-3 (SHD-3)" and "Super Generation (Supergen)". It stays a sheet value.
  `Hypergen` and `XH72` show "Hypergen (XH72)" (v0.7.14). Legacy family `18` is "Hypergen (XH72)".
  `4G` does not change, because "4G (higher specification than 30)" is another family.
- "All known tubes" shows decoded Family values with the same marks. A category list also shows Color and Format.
- The category search uses certain decoded values only.
- A code with the legacy or the modern format is a Photonis code: Brand = Photonis, code part = the
  letters and the 4 digits (owner rule, v0.7.1). For data records, the sheet manufacturer has priority.
- A typed code that is not in the data, but has a known format, shows only the "Code" table with
  decoded values (v0.7.1). No "+" grade, because there is no sheet. `?code=…` works for these codes.

Search and results:

- Exact match on the normalized code (uppercase, no spaces or dashes).
- Suggestion list (combobox) of up to 8 codes that start with the typed text.
- Category search (v0.6.0): brand, family, color, format, phosphor type (`SEARCHABLE_CATEGORY_FIELDS`
  in `js/fields.js`). Up to 6 category suggestions come before the codes. Selecting one shows a list
  of its tubes. Spelling is tolerant: case, accents, spaces, dashes, dots, underscores, slashes
  and parentheses are ignored, and "plus" is "+". A text finds all values that start with it, so "ECHO" finds the
  whole ECHO family (ECHO+, ECHO14, ECHO14+), and "ECHO14" finds ECHO14 and ECHO14+. Words of
  2+ characters inside a value also give suggestions ("P43" suggests "P22/P43"). The tube list of a
  value uses only the start of the full value, so "DEP" does not list Photonis-DEP. A slash means
  "both": the lists for P22 and P43 both include P22/P43. DEP and DEDAL
  are separate companies; Photonis and Photonis-DEP are one company.
- Page addresses: `?code=…` for a tube, `?brand=`, `?family=`, `?color=`, `?format=`, `?phosphor=`
  for a category. Selections make a history entry; typing replaces the current entry. `?test` stays.
- Title and search field start in the vertical centre. They move up when the user types or opens
  "About this data" or "All known tubes". They move back when the field is empty and the panels are closed. No animation with reduced motion.
- "Specification": only spec sheet values (no Brand). Empty values for each tube go to the
  closed disclosure "Not provided" (v0.7.11).
- Wide tables show a fade at the edge that scrolls.

Result box (v0.7.3):

- The box below the search field shows the code or category, the brand or tube count, and a
  "Copy link" button. The button copies the current address and hides on "Not found".
- For a Photonis-format code, the box shows the code breakdown (layout from the old site, neutral color):
  legacy Prefix · Family · Image · Flag · Suffix, modern Prefix · Series number · Suffix.
  The suffix of an old coding keeps the "/". `splitModelCode` in `js/decoder.js` uses the decoder patterns.
  Labels are in `CODE_PART_FIELDS` in `js/fields.js`.
- The box has a dashed accent border (`result-box--partial`, v0.7.12–v0.7.13) for a typed code that is not
  in the data, and for a tube with no "Specification" values in all its rows
  (`hasNoTestSheetValues`). The second case adds "This tube exists. Its test sheet is not in the data yet."

Information panels and footer:

- Below the search field: "About this data" and "All known tubes" toggles. Their panels open downwards.
  The toggles are two equal pill buttons with the width of the field (stacked on narrow screens).
  Label, field, suggestions and toggles use one gap: `--space-search-cluster`.
  Placeholder: "Type a code" on all screen widths (v0.7.0).
  The toggles and panels hide while the search field has text, and come back closed when it is empty.
- "All known tubes (90)": the count is the number of different model codes (`countModelCodes`).
  Two specification versions of one code count as one tube.
- The "All known tubes" panel has Brand, Model code, Family (v0.7.15). A category list has Brand, Model code,
  Family, Color, Format.
- "About this data" has three blocks: Source, Values from the model code, Disclaimer.
  The text does not name one brand for the decoder, because other brands follow.
- Footer: Discord credit for `@drieb`, and the IDOSYS copyright with the version.

Publishing and favicon (v0.7.4–v0.7.6):

- Pages Source is "GitHub Actions". A commit made with `GITHUB_TOKEN` does not start a Pages build,
  so the workflow publishes the site itself. It publishes only `index.html`, `css`, `js`, `data`,
  `fonts` and `images`. Add a new top-level folder for the page to the copy step.
- Favicon: owner's IDOSYS logo. `images/favicon.svg` shows black in light mode and white in dark mode.
  `images/favicon-32.png` is the black fallback. `images/apple-touch-icon.png` is white on `#0d0d0e`.
- Raise the version only in the root entries of `package-lock.json`. A global replace also changes
  dependencies with the same version.

## Open work

- Decoder rules for other brands, for example L3 and Elbit. The owner supplies the rules.
- The owner adds more tubes to `data/tubes.csv`.
