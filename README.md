# Image intensifier model code lookup

This static web page looks up image intensifier tube model codes.
Type a model code.
The page shows the values from the manufacturer test sheet.

The page runs on GitHub Pages. A GitHub Actions workflow publishes it after each push to `main`.
It does not need a build step.

## Status

Version 0.7.6 has the search, the result tables with metric units, the information panels, the footer and the decoder.
The search finds exact model code matches.
The search also finds categories: brand, family, color, format and phosphor type.
While you type, a list shows the known codes and categories that start with the typed characters.
Each code and each category has its own page address.
The decoder reads the model code and fills the empty values in the "Code" table.
The decoder also reads a typed Photonis code that is not in `data/tubes.csv`.
The result box shows the parts of a Photonis code and a "Copy link" button.

## Folders and files

| Path                             | Content                                                           |
| -------------------------------- | ----------------------------------------------------------------- |
| `index.html`                     | The page.                                                         |
| `css/tokens.css`                 | Colours, fonts and sizes. Change design values here only.         |
| `css/base.css`                   | Reset, typography and page layout.                                |
| `css/components.css`             | Search field, tables, decoded values, disclosure and footer.      |
| `js/main.js`                     | Entry point.                                                      |
| `js/fields.js`                   | Field names and labels for the CSV columns and the tables.        |
| `js/csv-parser.js`               | Reads CSV text.                                                   |
| `js/data-loader.js`              | Loads and checks `data/tubes.csv`.                                |
| `js/normalize-code.js`           | Removes spaces and dashes from a model code.                      |
| `js/lookup.js`                   | Finds exact model code matches and suggestions.                   |
| `js/category-search.js`          | Finds categories, for example a family, in other forms.           |
| `js/page-address.js`             | Reads and makes the page address for a code or a category.        |
| `js/search-combobox.js`          | Search field with the suggestion list.                            |
| `js/specification-rows.js`       | Prepares the specification rows and finds differences.            |
| `js/specification-table.js`      | Writes the "Specification" tables.                                |
| `js/decoder.js`                  | Reads a model code with the decoder rules.                        |
| `js/code-rows.js`                | Prepares the "Code" rows: the sheet value or the decoded value.   |
| `js/code-table.js`               | Writes the "Code" table.                                          |
| `js/table-overflow.js`           | Shows a fade when a table continues outside the screen.           |
| `js/dom-helpers.js`              | Small helpers to make page elements.                              |
| `js/tube-list.js`                | Writes the "All known tubes" list.                                |
| `js/info-panels.js`              | Opens and closes the information panels.                          |
| `js/background-scintillation.js` | Decorative background effect.                                     |
| `data/tubes.csv`                 | Tube data.                                                        |
| `data/test-tubes.csv`            | Test tubes. These are not real tubes.                             |
| `data/metadata.json`             | Date of the last data update. The workflow sets it on deploy.     |
| `fonts/`                         | JetBrains Mono font and its licence (SIL OFL 1.1).                |
| `images/`                        | Favicons: IDOSYS logo, black for light mode, white for dark mode. |
| `tests/`                         | Automatic tests for the JavaScript modules.                       |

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
Add `?test` to the page address to load the test tubes, for example `http://localhost:8000/?test`.
The page then shows a notice and uses the test tubes in place of `data/tubes.csv`.
Use the test tubes to examine the page layout, for example two specification versions.

### Data update date

The "About this data" panel shows the date of the last data update.
The workflow `.github/workflows/deploy-pages.yml` sets this date for each deployment.
It uses the date of the last commit that changed `data/tubes.csv`.
The value in `data/metadata.json` in the repository is only for local tests.
Use the format `YYYY-MM-DD`, for example `"dataUpdated": "2026-12-17"`.
The page does not show the date when the value is empty.

### Code columns

The "Code" table shows these rows, in this order:
Brand, Family, Color, Auto-gating, Image, Flag, Series number, Suffix, Format and Output window.
Brand comes from `manufacturer`. Family, color, auto-gating and format come from their columns.
The decoder fills the empty rows from the model code. See [Decoder](#decoder).
Rows without a value go to the closed list "Not decoded" below the table.
The "Specification" table shows `outputWindow`, below the useful cathode diameter.
The "Code" table shows the output window only when `outputWindow` is empty.
The "All known tubes" list also shows the family, the color and the format.

Write `color` as `Green` or `White`, with a capital letter.
Write `autoGating` as `Yes` or `No`, with a capital letter.
For other values, the browser console names the row.

### Edit the data in Apple Numbers

1. Open `data/tubes.csv` in Numbers.
2. Edit the values. Use one table only.
3. Export the table to CSV.
4. If the export window shows a text encoding option, select Unicode (UTF-8).
5. Save the file as `data/tubes.csv`. Replace the old file.

The page accepts a comma or a semicolon as the delimiter.

## Decoder

`js/decoder.js` reads a model code and gives values for the "Code" table.
The owner designs the rules. They are in the owner's document "Decoder rules", tab "Rules".
The decoder reads the codes of Photonis, Photonis-DEP, DEP and DEDAL.
It reads two code formats:

- Legacy codes, for example `XX2540BP`: letters, family, image, flag and suffix.
- Modern codes, for example `ZBG1577C`: prefix, series number and suffix.

A value from the sheet always has priority over a value from the decoder.
The decoder fills only the empty values.
When a decoded value is different from the sheet value, the browser console shows a warning.

A code with the legacy or the modern format is a Photonis code. The decoder then gives the brand Photonis.

When you type a code that is not in the data, the page shows only the "Code" table.
All values then come from the decoder. The "+" grade does not show, because there is no sheet.
The address `?code=…` also works for these codes.

The page marks the decoded values in the "Code" table and in the "All known tubes" list.
The "About this data" panel explains the marks:

| Text on the page                    | Source                                    |
| ----------------------------------- | ----------------------------------------- |
| Normal text                         | The test sheet.                           |
| Blue italic text                    | The model code.                           |
| Orange italic text with "uncertain" | The model code. The value is not certain. |

A tag next to the row name shows the part of the code that gives the value.
A row that the code format does not have shows "Not in this code" in the "Not decoded" list.
The category search uses the certain decoded values, but not the uncertain decoded values.

## Search

Type a model code or a category value in the search field.
The suggestion list shows codes and category values that start with the typed text.
Select a category value to see the list of its tubes.

### Category search

The searchable categories are in `SEARCHABLE_CATEGORY_FIELDS` in `js/fields.js`.
To make a new category searchable, add one line there.

The search ignores letter case, accents, spaces, dashes, dots, underscores and slashes.
The word "plus" is the same as "+".
Thus `ECHO+`, `echo +` and `ECHO plus` find the same family.
`MX-868` and `mx868` also find the same format.

A typed text finds all values that start with it.
Thus `ECHO` finds ECHO, ECHO+, ECHO14 and ECHO14+.
`ECHO14+` finds only ECHO14+.
In the suggestion list, a word inside a value also matches when it has 2 or more characters.
Thus `compact` suggests "16 mm compact", and `P43` also suggests "P22/P43".
The tube list of a value uses only the start of the full value.
Thus the list for `DEP` does not include the tubes of "Photonis-DEP".
A slash in a value means that both values apply.
Thus the lists for `P22` and for `P43` both include the "P22/P43" tubes.

### Page addresses

Each result has its own page address.
Click "Copy link" in the result box to copy the address.

| Address           | Result                                        |
| ----------------- | --------------------------------------------- |
| `?code=RG1499B`   | The specification of one model code.          |
| `?brand=Photonis` | The tubes of one brand.                       |
| `?family=ECHO`    | The tubes of one family and its sub-families. |
| `?color=White`    | The tubes with one screen color.              |
| `?format=MX10160` | The tubes with one format.                    |
| `?phosphor=P43`   | The tubes with one phosphor type.             |

The category values in the address use the same search rules.
Write `+` as `%2B` or as the word `plus` in an address, because `+` means a space there.
The page keeps `?test` when it changes the address.
The browser Back button returns to the last result.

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
Decoded values do not use color alone: they are italic, and uncertain values have the word "uncertain".
The code part tags and the decoded values have a text for screen readers.

## Licence

The JetBrains Mono font uses the SIL Open Font License 1.1.
See `fonts/OFL.txt`.
