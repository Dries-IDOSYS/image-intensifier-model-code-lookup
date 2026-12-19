# Image intensifier model code lookup

This static web page looks up image intensifier tube model codes.
Type a model code.
The page shows the values from the manufacturer test sheet.

The page runs on GitHub Pages. A GitHub Actions workflow publishes it after each push to `main`.
It does not need a build step.

## Status

Version 0.7.7. The page has the search, the result tables, the decoder for Photonis codes,
the information panels and the favicon.

## Folders and files

| Path                  | Content                                                       |
| --------------------- | ------------------------------------------------------------- |
| `index.html`          | The page.                                                     |
| `css/`                | Styles. Design values are in `css/tokens.css` only.           |
| `js/`                 | Page logic. `js/main.js` is the entry point.                  |
| `js/fields.js`        | Field names, labels and units for the CSV columns and tables. |
| `js/decoder.js`       | Decoder rules for model codes.                                |
| `data/tubes.csv`      | Tube data.                                                    |
| `data/test-tubes.csv` | Test tubes. These are not real tubes.                         |
| `data/metadata.json`  | Date of the last data update. The workflow sets it on deploy. |
| `fonts/`              | JetBrains Mono font and its licence (SIL OFL 1.1).            |
| `images/`             | Favicons (IDOSYS logo).                                       |
| `tests/`              | Automatic tests.                                              |
| `.github/workflows/`  | The workflow that publishes the page on GitHub Pages.         |

## Tube data

All tube data is in `data/tubes.csv`.
Each row is one tube specification.

### Columns

| Column                             | Required | Type   | Content                                                               |
| ---------------------------------- | -------- | ------ | --------------------------------------------------------------------- |
| `manufacturer`                     | Yes      | Text   | Manufacturer name, for example Photonis.                              |
| `modelCode`                        | Yes      | Text   | Model code as printed on the tube or the sheet.                       |
| `specificationVersion`             | No       | Text   | Use this only when one model code has more than one sheet.            |
| `family`                           | No       | Text   | Family name, as the sheet shows it, for example ECHO or XR5.          |
| `color`                            | No       | Text   | Screen color. Write `Green` or `White`.                               |
| `format`                           | No       | Text   | Tube format, for example MX10160 or 16 mm compact.                    |
| `autoGating`                       | No       | Yes/No | Write `Yes` or `No`.                                                  |
| `outputWindow`                     | No       | Value  | Output window in mm, for example `18`.                                |
| `phosphorType`                     | No       | Text   | Phosphor type, for example P43.                                       |
| `signalToNoiseRatio`               | No       | Value  | Signal-to-noise ratio. No unit.                                       |
| `resolution`                       | No       | Value  | Resolution in lp/mm.                                                  |
| `figureOfMerit`                    | No       | Value  | Figure of merit (FOM). No unit.                                       |
| `gain`                             | No       | Value  | Gain in cd/m²/lx. The page also shows the gain in fL/fc.              |
| `equivalentBackgroundIllumination` | No       | Value  | Equivalent background illumination (EBI) in µlx.                      |
| `halo`                             | No       | Value  | Halo in mm.                                                           |
| `usefulCathodeDiameter`            | No       | Value  | Useful cathode diameter in mm.                                        |
| `egacType`                         | No       | Text   | EGAC type, for example pigtail, 3-pad or 2-pad voltage controlled.    |
| `egacRange`                        | No       | Text   | Voltage or resistance for maximum and minimum gain. Include the unit. |
| `introductionDate`                 | No       | Text   | Introduction date.                                                    |
| `source`                           | No       | Text   | Name of the source document.                                          |

### More than one specification version

Some model codes have more than one test sheet.
Give each sheet its own row with the same `modelCode`.
Write a short name in `specificationVersion`, for example `Older specification`.
The page shows the versions as columns in one table.
The page marks rows with different values with the sign ≠.

### Rules for values

- Do not change the column names in the first row.
- Leave a cell empty when the sheet does not give the value.
- The page shows empty values in a closed list below the table.
- Spaces and dashes in `modelCode` are not important for the search.
- Write text columns as the sheet shows them.

### Value columns

Write value columns without a unit. The page adds the metric unit.
Use one of these forms:

| Form    | Example in the CSV | Text on the page          |
| ------- | ------------------ | ------------------------- |
| Number  | `30`               | 30                        |
| Minimum | `Over 72`          | Over 72 lp/mm             |
| Maximum | `Less than 0.20`   | Less than 0.20 µlx        |
| Range   | `16000 to 22000`   | 16,000 to 22,000 cd/m²/lx |

- Do not use a thousands separator. Write `16000`, not `16,000`.
- Use a point or a comma as the decimal mark.
- A comma before exactly 3 digits is not accepted, because `16,000` can mean 16000 or 16.
  Use a point in this case, for example `0.200`.
- The page shows a value with an unknown form without changes.
  The browser console then shows the row and the column.

The page converts the gain to fL/fc: 1 cd/m²/lx = π fL/fc.
The page rounds the converted value to 3 significant digits.

### Test data

`data/test-tubes.csv` contains test tubes. These tubes are not real.
Add `?test` to the page address to load them, for example `http://localhost:8000/?test`.

### Data update date

"About this data" shows the date of the last commit that changed `data/tubes.csv`.
The deploy workflow sets this date. You do not set it by hand.

### Color and auto-gating

Write `color` as `Green` or `White`.
Write `autoGating` as `Yes` or `No`.
For other values, the browser console names the row.

### Edit the data in Apple Numbers

1. Open `data/tubes.csv` in Numbers.
2. Edit the values. Use one table only.
3. Export the table to CSV.
4. If the export window shows a text encoding option, select Unicode (UTF-8).
5. Save the file as `data/tubes.csv`. Replace the old file.

The page accepts a comma or a semicolon as the delimiter.

## Decoder

`js/decoder.js` reads Photonis model codes (also Photonis-DEP, DEP and DEDAL).
It fills the empty values in the "Code" table. A value from the test sheet always has priority.
The owner writes the rules in the Claude Doc "Decoder rules", tab "Rules".
"About this data" on the page explains the color marks.

## Search and page addresses

Type a model code, a brand, a family, a color, a format or a phosphor type.
The search ignores letter case, spaces, dashes and other punctuation.
To make a new category searchable, add it to `SEARCHABLE_CATEGORY_FIELDS` in `js/fields.js`.

Each result has its own page address. "Copy link" in the result box copies it.
Examples: `?code=RG1499B`, `?brand=Photonis`, `?family=ECHO`, `?color=White`, `?format=MX10160`,
`?phosphor=P43`. Write `+` as `%2B` or as `plus` in an address.

## Test the page on your computer

Browsers do not load the data when you open `index.html` directly from the disk.
Use a local web server.

1. Open a terminal in the project folder.
2. Start a server, for example `python3 -m http.server 8000`.
3. Open `http://localhost:8000` in your browser.

## Code checks

These checks need Node.js. The page itself does not need Node.js.
Run `npm install` once. Then run `npm test`, `npm run lint` and `npm run format:check`.

## Publish

The workflow `.github/workflows/deploy-pages.yml` publishes `main` after each push.
In the repository settings, Pages > Source must be "GitHub Actions".

## Accessibility

The page targets WCAG 2.2 level AA.
Decoded values do not use color alone: they are italic, and uncertain values show the word "uncertain".

## Licence

The JetBrains Mono font uses the SIL Open Font License 1.1.
See `fonts/OFL.txt`.
