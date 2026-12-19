/*
 * Reads the manufacturer column.
 * A slash separates the manufacturers of one tube, for example "Photonis/DEP".
 * The page shows these manufacturers as "Photonis / DEP".
 */

const MANUFACTURER_SEPARATOR = "/";
const MANUFACTURER_DISPLAY_SEPARATOR = " / ";

/**
 * Get each manufacturer from a manufacturer value.
 * @param {string | undefined} manufacturerText For example "Photonis/DEP".
 * @returns {string[]} For example ["Photonis", "DEP"].
 */
export function splitManufacturers(manufacturerText) {
  return String(manufacturerText ?? "")
    .split(MANUFACTURER_SEPARATOR)
    .map((manufacturer) => manufacturer.trim())
    .filter(Boolean);
}

/**
 * Make the page text of a manufacturer value.
 * @param {string | undefined} manufacturerText For example "Photonis/DEP".
 * @returns {string} For example "Photonis / DEP".
 */
export function formatManufacturers(manufacturerText) {
  return splitManufacturers(manufacturerText).join(MANUFACTURER_DISPLAY_SEPARATOR);
}
