import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createFieldValueReader,
  decodeModelCode,
  decodeTubeRecord,
  findDecoderConflicts,
  getSearchText,
  isDecodedManufacturer,
  decodeTypedCode,
  getFullFamilyName,
  resolveFieldValue,
  splitModelCode,
} from "../js/decoder.js";

// The examples come from the owner's document "Decoder rules", tab "Rules".

/**
 * Get the decoded values as texts, without the brand. An uncertain value ends with " (uncertain)".
 * @param {string} modelCode
 * @param {Record<string, string>} [sheetRecord]
 * @returns {Record<string, string>}
 */
function decodedTexts(modelCode, sheetRecord = {}) {
  const { values } = decodeModelCode(modelCode, sheetRecord);
  // All decoded codes give the brand Photonis. A separate test examines the brand.
  return Object.fromEntries(
    Object.entries(values)
      .filter(([key]) => key !== "manufacturer")
      .map(([key, decodedValue]) => [
        key,
        decodedValue.certainty === "uncertain"
          ? `${decodedValue.value} (uncertain)`
          : decodedValue.value,
      ]),
  );
}

const FULL_SPECIFICATION = "Full specification series";

test("decodes the legacy examples of the rules document", () => {
  assert.deepEqual(decodedTexts("XX2050HX"), {
    color: "Green",
    family: "XD-4",
    image: "Non-inverting",
    flag: FULL_SPECIFICATION,
    outputWindow: "18",
    suffix: "HX",
  });
  assert.deepEqual(decodedTexts("XX1441AB"), {
    color: "Green",
    family: "Standard Gen II",
    image: "Inverting",
    flag: "Fallout",
    suffix: "AB",
  });
  assert.deepEqual(decodedTexts("XW3140D"), {
    color: "White",
    family: "4G (higher specification than 30)",
    autoGating: "Yes",
    image: "Inverting",
    flag: FULL_SPECIFICATION,
    outputWindow: "18",
    suffix: "D",
  });
  assert.deepEqual(decodedTexts("XX2540BP"), {
    color: "Green",
    family: "XR5",
    autoGating: "Yes",
    image: "Inverting",
    flag: FULL_SPECIFICATION,
    outputWindow: "18",
    suffix: "Golden Bullet high-gain contract",
  });
  assert.deepEqual(decodedTexts("XS2541C"), {
    format: "16mm compact",
    family: "XR5",
    autoGating: "Yes",
    image: "Inverting",
    flag: "Fallout",
    outputWindow: "16",
    suffix: "C",
  });
  assert.deepEqual(decodedTexts("XL1940GL"), {
    format: "MX-11769 (uncertain)",
    family: "Super High Definition-3 (SHD-3)",
    image: "Inverting",
    flag: FULL_SPECIFICATION,
    outputWindow: "18 (uncertain)",
    suffix: "GL",
  });
  assert.deepEqual(decodedTexts("XX1665/P"), {
    color: "Green",
    family: "Super Generation (Supergen)",
    suffix: "/P",
  });
  assert.deepEqual(decodedTexts("XX3066/Q90"), {
    color: "Green",
    family: "4G (uncertain)",
    suffix: "/Q90",
  });
});

test("decodes the modern examples of the rules document", () => {
  assert.deepEqual(
    decodedTexts("ZG1499H", { signalToNoiseRatio: "Over 25", figureOfMerit: "Over 2200" }),
    {
      family: "ECHO+",
      outputWindow: "18",
      color: "Green",
      autoGating: "Yes",
      seriesNumber: "1499",
      suffix: "H",
    },
  );
  assert.deepEqual(
    decodedTexts("ZBW1577B", { signalToNoiseRatio: "Over 20", figureOfMerit: "1400 to 1800" }),
    {
      family: "ECHO14",
      outputWindow: "14",
      color: "White",
      autoGating: "Yes",
      seriesNumber: "1577",
      suffix: "B",
    },
  );
  assert.deepEqual(
    decodedTexts("ZSG1358A", { signalToNoiseRatio: "Over 23", figureOfMerit: "Over 1600" }),
    {
      family: "ECHO",
      outputWindow: "16",
      format: "16mm compact",
      color: "Green",
      autoGating: "Yes",
      seriesNumber: "1358",
      suffix: "A",
    },
  );
  assert.deepEqual(
    decodedTexts("RG1499E", { signalToNoiseRatio: "Over 27", figureOfMerit: "Over 2100" }),
    {
      family: "OPS.4+",
      outputWindow: "18",
      color: "Green",
      autoGating: "Yes",
      seriesNumber: "1499",
      suffix: "E",
    },
  );
});

test("maps all legacy family digits", () => {
  const families = {
    "00": "Fallout",
    14: "Standard Gen II",
    16: "Super Generation (Supergen)",
    18: "Hypergen (XH72)",
    19: "Super High Definition-3 (SHD-3)",
    20: "XD-4",
    25: "XR5",
    30: "4G",
    31: "4G (higher specification than 30)",
    32: "4G+",
  };
  for (const [digits, family] of Object.entries(families)) {
    assert.equal(decodedTexts(`XX${digits}40`).family, family, digits);
  }
  assert.equal(decodedTexts("XX2240").family, undefined);
});

test("gives auto-gating only for XR5 and 4G families", () => {
  for (const digits of ["25", "30", "31", "32"]) {
    assert.equal(decodedTexts(`XX${digits}40`).autoGating, "Yes", digits);
  }
  for (const digits of ["00", "14", "16", "18", "19", "20"]) {
    assert.equal(decodedTexts(`XX${digits}40`).autoGating, undefined, digits);
  }
});

test("reads only the known image and flag digits", () => {
  assert.equal(decodedTexts("XX2540").image, "Inverting");
  assert.equal(decodedTexts("XX2550").image, "Non-inverting");
  assert.equal(decodedTexts("XX2560").image, undefined);
  assert.equal(decodedTexts("XX2540").flag, FULL_SPECIFICATION);
  assert.equal(decodedTexts("XX2541").flag, "Fallout");
  assert.equal(decodedTexts("XX2545").flag, undefined);
});

test("reads the legacy output window from the letter or from flag 0", () => {
  assert.equal(decodedTexts("XX2540BV").outputWindow, "18");
  assert.equal(decodedTexts("XW2550").outputWindow, "18");
  assert.equal(decodedTexts("XX0041G").outputWindow, undefined);
  assert.equal(decodedTexts("XS2541B").outputWindow, "16");
  assert.equal(decodedTexts("XL1941").outputWindow, "18 (uncertain)");
});

test("shows a suffix meaning only for its own base code", () => {
  assert.equal(decodedTexts("XX2540B").suffix, "Golden Bullet, aviator");
  assert.equal(decodedTexts("XX2040CX").suffix, "Golden Bullet, aviator");
  assert.equal(decodedTexts("XW2540BP").suffix, "BP");
  const { values } = decodeModelCode("XX2540BP");
  assert.equal(values.suffix.codePart, "BP");
});

test("leaves image, flag and auto-gating empty for an old coding with a slash", () => {
  assert.deepEqual(decodedTexts("XX1865/Q02"), {
    color: "Green",
    family: "Hypergen (XH72)",
    suffix: "/Q02",
  });
  assert.deepEqual(decodedTexts("XX2011/P01"), {
    color: "Green",
    family: "XD-4 (uncertain)",
    suffix: "/P01",
  });
  assert.equal(decodeModelCode("XX1665/P").codeFormat, "old-legacy");
});

test("reads all modern prefixes", () => {
  const prefixes = {
    ZG: ["ECHO", "Green", "18"],
    ZW: ["ECHO", "White", "18"],
    ZBG: ["ECHO14", "Green", "14"],
    ZBW: ["ECHO14", "White", "14"],
    ZSG: ["ECHO", "Green", "16"],
    ZSW: ["ECHO", "White", "16"],
    RG: ["OPS.4", "Green", "18"],
    RW: ["OPS.4", "White", "18"],
  };
  for (const [prefix, [family, color, outputWindow]] of Object.entries(prefixes)) {
    const values = decodedTexts(`${prefix}1234A`);
    assert.equal(values.family, family, prefix);
    assert.equal(values.color, color, prefix);
    assert.equal(values.outputWindow, outputWindow, prefix);
    assert.equal(values.autoGating, "Yes", prefix);
    assert.equal(values.seriesNumber, "1234", prefix);
    assert.equal(values.suffix, "A", prefix);
    assert.equal(values.format, prefix.startsWith("ZS") ? "16mm compact" : undefined, prefix);
  }
});

test("gives no family for an unknown modern middle letter", () => {
  const values = decodedTexts("RBG1234A");
  assert.equal(values.family, undefined);
  assert.equal(values.outputWindow, undefined);
  assert.equal(values.color, "Green");
});

test("gives the plus grade only when SNR and FOM both reach the limit", () => {
  const family = (modelCode, signalToNoiseRatio, figureOfMerit) =>
    decodedTexts(modelCode, { signalToNoiseRatio, figureOfMerit }).family;
  assert.equal(family("ZG1234A", "Over 25", "Over 2200"), "ECHO+");
  assert.equal(family("ZG1234A", "Over 25", "2200 to 2500"), "ECHO+");
  assert.equal(family("ZG1234A", "Over 24.9", "Over 2200"), "ECHO");
  assert.equal(family("ZG1234A", "Over 25", "Over 2000"), "ECHO");
  assert.equal(family("ZG1234A", "Over 26.50", "Less than 2500"), "ECHO");
  assert.equal(family("ZG1234A", "", "Over 2200"), "ECHO");
  assert.equal(family("RW1234A", "Over 26", "Over 2100"), "OPS.4");
  assert.equal(family("RW1234A", "Over 27", "Over 2100"), "OPS.4+");
  assert.equal(family("ZBG1234A", "Over 23", "1800 to 2200"), "ECHO14+");
  assert.equal(family("ZSG1234A", "Over 30", "Over 3000"), "ECHO");
});

test("names the rows that a code format does not have", () => {
  assert.deepEqual(decodeModelCode("XX2540BP").absentKeys, ["seriesNumber"]);
  assert.deepEqual(decodeModelCode("XX2550").absentKeys, ["seriesNumber", "suffix"]);
  assert.deepEqual(decodeModelCode("ZG1499H").absentKeys, ["image", "flag"]);
  assert.deepEqual(decodeModelCode("ZG1499").absentKeys, ["image", "flag", "suffix"]);
});

test("reads codes with dashes, spaces and lowercase letters", () => {
  assert.equal(decodedTexts("xx-2540-bp").suffix, "Golden Bullet high-gain contract");
  assert.equal(decodedTexts(" XX2540 BV ").family, "XR5");
  assert.equal(decodedTexts("XW3047-J-Q01").suffix, "-J-Q01");
});

test("gives no values for a code in an unknown format", () => {
  assert.deepEqual(decodeModelCode("TST-100"), {
    codeFormat: "unknown",
    values: {},
    absentKeys: [],
  });
});

test("decodes only the codes of Photonis, Photonis-DEP, DEP and DEDAL", () => {
  for (const manufacturer of ["Photonis", "photonis-dep", " DEP ", "DEDAL", "Photonis / DEP"]) {
    assert.ok(isDecodedManufacturer(manufacturer), manufacturer);
  }
  for (const manufacturer of ["Test Alpha", "Test Alpha / Test Beta", "", undefined]) {
    assert.ok(!isDecodedManufacturer(manufacturer), String(manufacturer));
  }
  assert.equal(
    decodeTubeRecord({ manufacturer: "Test Alpha", modelCode: "XX2540" }).codeFormat,
    "unknown",
  );
  assert.equal(
    decodeTubeRecord({ manufacturer: "DEDAL", modelCode: "XW2040JA" }).codeFormat,
    "legacy",
  );
});

test("gives the sheet value priority over the decoded value", () => {
  const tubeRecord = { manufacturer: "Photonis", modelCode: "XX2540BV", family: "Sheet family" };
  const decodeResult = decodeTubeRecord(tubeRecord);
  assert.deepEqual(resolveFieldValue(tubeRecord, decodeResult, "family"), {
    text: "Sheet family",
    source: "sheet",
  });
  assert.deepEqual(resolveFieldValue(tubeRecord, decodeResult, "color"), {
    text: "Green",
    source: "decoder",
    certainty: "certain",
    codePart: "XX",
  });
  assert.deepEqual(resolveFieldValue(tubeRecord, decodeResult, "format"), {
    text: "",
    source: "none",
  });
});

test("reads field values of records in the list and of other records", () => {
  const listRecord = { manufacturer: "Photonis", modelCode: "XL1940GL" };
  const readFieldValue = createFieldValueReader([listRecord]);
  assert.equal(readFieldValue(listRecord, "format").certainty, "uncertain");
  assert.equal(
    readFieldValue({ manufacturer: "Photonis", modelCode: "ZW1499J" }, "color").text,
    "White",
  );
});

test("leaves uncertain decoded values out of the category search", () => {
  assert.equal(getSearchText({ text: "XR5", source: "decoder", certainty: "certain" }), "XR5");
  assert.equal(getSearchText({ text: "MX-11769", source: "decoder", certainty: "uncertain" }), "");
  assert.equal(getSearchText({ text: "MX-10160", source: "sheet" }), "MX-10160");
});

test("reports no conflict when the sheet agrees with the decoder", () => {
  const records = [
    {
      manufacturer: "Photonis",
      modelCode: "XX2540BV",
      family: "XR5",
      color: "Green",
      autoGating: "Yes",
      outputWindow: "18",
    },
    { manufacturer: "Photonis", modelCode: "XX1940", family: "SHD-3" },
    { manufacturer: "Photonis", modelCode: "XX1940", family: "Super High Definition-3" },
    { manufacturer: "Photonis", modelCode: "XW3140D", family: "4G" },
    { manufacturer: "Photonis", modelCode: "ZG1499H", family: "ECHO+" },
    { manufacturer: "Photonis", modelCode: "ZW1499J", family: "ECHO", color: "white" },
    { manufacturer: "Test Alpha", modelCode: "XX2540", family: "Test family" },
  ];
  assert.deepEqual(findDecoderConflicts(records), []);
});

test("reports a sheet value that is different from the decoded value", () => {
  const records = [
    { manufacturer: "Photonis", modelCode: "XX2540ZZ", family: "XD-4" },
    { manufacturer: "Photonis", modelCode: "XW3140D", specificationVersion: "Old", family: "4G+" },
    { manufacturer: "Photonis", modelCode: "XX3040", family: "4G+" },
    { manufacturer: "Photonis", modelCode: "ZG1499H", family: "ECHO14" },
    { manufacturer: "Photonis", modelCode: "XX2540BV", outputWindow: "16" },
  ];
  assert.deepEqual(findDecoderConflicts(records), [
    'XX2540ZZ: the decoder gives family "XR5", but the sheet has "XD-4". The page shows the sheet value.',
    'XW3140D (Old): the decoder gives family "4G (higher specification than 30)", but the sheet has "4G+". The page shows the sheet value.',
    'XX3040: the decoder gives family "4G", but the sheet has "4G+". The page shows the sheet value.',
    'ZG1499H: the decoder gives family "ECHO", but the sheet has "ECHO14". The page shows the sheet value.',
    'XX2540BV: the decoder gives outputWindow "18", but the sheet has "16". The page shows the sheet value.',
  ]);
});

test("gives the brand Photonis from the code format, with the core of the code", () => {
  const brands = ["XW2550ZZ", "XX1665/P", "ZG1499H", "ZBG1577C"].map((modelCode) => {
    const { value, codePart } = decodeModelCode(modelCode).values.manufacturer;
    return `${value} ${codePart}`;
  });
  assert.deepEqual(brands, [
    "Photonis XW2550",
    "Photonis XX1665",
    "Photonis ZG1499",
    "Photonis ZBG1577",
  ]);
  assert.equal(decodeModelCode("TST-100").values.manufacturer, undefined);
});

test("reads a typed code without a manufacturer and without the plus grade", () => {
  const { codeFormat, values } = decodeTypedCode("zg 1499 h");
  assert.equal(codeFormat, "modern");
  assert.equal(values.family.value, "ECHO");
  assert.equal(values.manufacturer.value, "Photonis");
  assert.equal(decodeTypedCode("ABC").codeFormat, "unknown");
});

test("splits legacy and modern codes into code parts", () => {
  assert.deepEqual(splitModelCode("XX1663Q"), [
    { key: "prefix", text: "XX" },
    { key: "family", text: "16" },
    { key: "image", text: "6" },
    { key: "flag", text: "3" },
    { key: "suffix", text: "Q" },
  ]);
  assert.deepEqual(splitModelCode("rg1499b"), [
    { key: "prefix", text: "RG" },
    { key: "seriesNumber", text: "1499" },
    { key: "suffix", text: "B" },
  ]);
  assert.deepEqual(splitModelCode("ZSW 1234"), [
    { key: "prefix", text: "ZSW" },
    { key: "seriesNumber", text: "1234" },
  ]);
});

test("keeps the slash of an old coding in the suffix part", () => {
  const parts = splitModelCode("XX1665/P");
  assert.deepEqual(parts.at(-1), { key: "suffix", text: "/P" });
});

test("splits a code with dashes and gives no parts for an unknown format", () => {
  assert.deepEqual(
    splitModelCode("XX-2540-BP").map((part) => part.text),
    ["XX", "25", "4", "0", "BP"],
  );
  assert.deepEqual(splitModelCode("ABC123"), []);
});

test("shows the full family name for a known short name on the sheet", () => {
  assert.equal(getFullFamilyName("SHD-3"), "Super High Definition-3 (SHD-3)");
  assert.equal(getFullFamilyName("supergen"), "Super Generation (Supergen)");
  assert.equal(getFullFamilyName("Super High Definition-3"), "Super High Definition-3 (SHD-3)");
  assert.equal(getFullFamilyName("Hypergen"), "Hypergen (XH72)");
  assert.equal(getFullFamilyName("XH72"), "Hypergen (XH72)");
  assert.equal(getFullFamilyName("4G"), "4G");
  assert.equal(getFullFamilyName("XD-4"), "XD-4");
  assert.equal(getFullFamilyName("ECHO+"), "ECHO+");
  const tubeRecord = { manufacturer: "Photonis", modelCode: "XX1450", family: "SHD-3" };
  assert.deepEqual(resolveFieldValue(tubeRecord, decodeTubeRecord(tubeRecord), "family"), {
    text: "Super High Definition-3 (SHD-3)",
    source: "sheet",
  });
});
