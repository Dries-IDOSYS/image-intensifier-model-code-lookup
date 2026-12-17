# Image intensifier model code lookup

This static web page looks up image intensifier tube model codes.
Type a model code.
The page shows the values from the manufacturer test sheet.

The page runs on GitHub Pages.
It does not need a build step.

## Status

Version 0.3.0 has the search, the result tables and the footer.
The search finds exact model code matches.
While you type, a list shows the known codes that start with the typed characters.
The decoder and the "Code explanation" table are not part of this version.

## Folders and files

| Path                             | Content                                                    |
| -------------------------------- | ---------------------------------------------------------- |
| `index.html`                     | The page.                                                  |
| `css/tokens.css`                 | Colours, fonts and sizes. Change design values here only.  |
| `css/base.css`                   | Reset, typography and page layout.                         |
| `css/components.css`             | Search field, tables, disclosure and footer.               |
| `js/main.js`                     | Entry point.                                               |
| `js/fields.js`                   | Field names and labels for the CSV columns and the tables. |
| `js/csv-parser.js`               | Reads CSV text.                                            |
| `js/data-loader.js`              | Loads and checks `data/tubes.csv`.                         |
| `js/normalize-code.js`           | Removes spaces and dashes from a model code.               |
| `js/lookup.js`                   | Finds exact model code matches and suggestions.            |
| `js/search-combobox.js`          | Search field with the suggestion list.                     |
| `js/specification-rows.js`       | Prepares the specification rows and finds differences.     |
| `js/specification-table.js`      | Writes the "Sheeted specification" tables.                 |
| `js/table-overflow.js`           | Shows a fade when a table continues outside the screen.    |
| `js/dom-helpers.js`              | Small helpers to make page elements.                       |
| `js/tube-list.js`                | Writes the "All known tubes" list.                         |
| `js/footer-panels.js`            | Opens and closes the footer panels.                        |
| `js/background-scintillation.js` | Decorative background effect.                              |
| `data/tubes.csv`                 | Tube data.                                                 |
| `data/test-tubes.csv`            | Test tubes. These are not real tubes.                      |
| `data/metadata.json`             | Date of the last data update.                              |
| `fonts/`                         | JetBrains Mono font and its licence (SIL OFL 1.1).         |
| `tests/`                         | Automatic tests for the JavaScript modules.                |

## Tube data

All tube data is in `data/tubes.csv`.
Each row is one tube specification.

### Columns

| Column                             | Required | Content                                                            |
| ---------------------------------- | -------- | ------------------------------------------------------------------ |
| `manufacturer`                     | Yes      | Manufacturer name, for example Photonis.                           |
| `modelCode`                        | Yes      | Model code as printed on the tube or the sheet.                    |
| `specificationVersion`             | No       | Use this only when one model code has more than one sheet.         |
| `phosphorType`                     | No       | Phosphor type.                                                     |
| `signalToNoiseRatio`               | No       | Signal-to-noise ratio.                                             |
| `resolution`                       | No       | Resolution.                                                        |
| `figureOfMerit`                    | No       | Figure of merit (FOM).                                             |
| `gain`                             | No       | Gain.                                                              |
| `equivalentBackgroundIllumination` | No       | Equivalent background illumination (EBI).                          |
| `halo`                             | No       | Halo.                                                              |
| `usefulCathodeDiameter`            | No       | Useful cathode diameter.                                           |
| `egacType`                         | No       | EGAC type, for example pigtail, 3-pad or 2-pad voltage controlled. |
| `egacRange`                        | No       | Voltage or resistance for maximum gain and for minimum gain.       |
| `introductionDate`                 | No       | Introduction date.                                                 |
| `source`                           | No       | Name of the source document.                                       |

### More than one specification version

Some model codes have more than one test sheet.
Give each sheet its own row with the same `modelCode`.
Write a short name in `specificationVersion`, for example `Older specification`.
The page shows the versions as columns in one table.
The page marks rows with different values with the sign ≠.

### Rules for values

- Write each value as the sheet shows it. Include the unit.
- Leave a cell empty when the value is not known.
- The page shows empty values in a closed list below the table.
- Do not change the column names in the first row.
- Spaces and dashes in `modelCode` are not important for the search.

The first data row is an example.
Replace it with real data.

### Test data

`data/test-tubes.csv` contains test tubes. These tubes are not real.
Add `?test` to the page address to load the test tubes, for example `http://localhost:8000/?test`.
The page then shows a notice and uses the test tubes in place of `data/tubes.csv`.
Use the test tubes to examine the page layout, for example two specification versions.

### Data update date

The "About this data" panel shows the date of the last data update.
Set this date in `data/metadata.json`.
Use the format `YYYY-MM-DD`, for example `"dataUpdated": "2026-12-17"`.
The page does not show the date when the value is empty.

### Family, colour and format

The "All known tubes" list has the columns Family, Colour and Format.
The decoder will supply these values in a later version.
Until then, these columns are empty.

### Edit the data in Apple Numbers

1. Open `data/tubes.csv` in Numbers.
2. Edit the values. Use one table only.
3. Export the table to CSV.
4. If the export window shows a text encoding option, select Unicode (UTF-8).
5. Save the file as `data/tubes.csv`. Replace the old file.

The page accepts a comma or a semicolon as the delimiter.

## Test the page on your computer

The page loads `data/tubes.csv` with `fetch`.
Browsers block `fetch` when you open `index.html` directly from the disk.
Thus, use a local web server.

1. Open a terminal in the project folder.
2. Start a server, for example `python3 -m http.server 8000`.
3. Open `http://localhost:8000` in your browser.

## Code checks

These checks need Node.js.
The page itself does not need Node.js.

1. Install the tools: `npm install`.
2. Check the format: `npm run format:check`.
3. Correct the format: `npm run format`.
4. Check the code: `npm run lint`.
5. Run the tests: `npm test`.

## Publish

1. Open the repository settings on GitHub.
2. Open the Pages settings.
3. Select the `main` branch and the root folder as the source.

## Accessibility

The page targets WCAG 2.2 level AA.
The background effect stops when the user prefers reduced motion.

## Licence

The JetBrains Mono font uses the SIL Open Font License 1.1.
See `fonts/OFL.txt`.
