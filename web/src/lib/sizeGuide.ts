/**
 * Voronyz footwear size guide — single source of truth for PDP modal + /size-guide.
 * Columns: US Men | US Women | UK | EU | Foot length (cm)
 */

export type SizeGuideRow = {
  usMen: string;
  usWomen: string;
  uk: string;
  eu: string;
  footLengthCm: string;
};

export const SIZE_GUIDE_COLUMNS = [
  "US Men",
  "US Women",
  "UK",
  "EU",
  "Foot length (cm)",
] as const;

/** One row per size — every column filled (Max, Dec 31). */
export const SIZE_GUIDE_ROWS: readonly SizeGuideRow[] = [
  { usMen: "Kids 1", usWomen: "2.5", uk: "13.5 (kids)", eu: "32", footLengthCm: "20" },
  { usMen: "Kids 2", usWomen: "3.5", uk: "1", eu: "33.5", footLengthCm: "21" },
  { usMen: "Kids 3", usWomen: "4.5", uk: "2.5", eu: "35", footLengthCm: "22" },
  { usMen: "4", usWomen: "5.5", uk: "3.5", eu: "36", footLengthCm: "23" },
  { usMen: "5", usWomen: "6.5", uk: "4.5", eu: "37.5", footLengthCm: "23.5" },
  { usMen: "6", usWomen: "7.5", uk: "5.5", eu: "38.5", footLengthCm: "24" },
  { usMen: "7", usWomen: "8.5", uk: "6", eu: "40", footLengthCm: "25" },
  { usMen: "8", usWomen: "9.5", uk: "7", eu: "41", footLengthCm: "26" },
  { usMen: "9", usWomen: "10.5", uk: "8", eu: "42.5", footLengthCm: "27" },
  { usMen: "10", usWomen: "11.5", uk: "9", eu: "44", footLengthCm: "28" },
  { usMen: "11", usWomen: "12.5", uk: "10", eu: "45", footLengthCm: "29" },
  { usMen: "12", usWomen: "13.5", uk: "11", eu: "46", footLengthCm: "30" },
] as const;

export const SIZE_GUIDE_FOOTER =
  "Measure your foot heel to toe and match the cm column. Between sizes? Send us a message.";

/** Sport Clogs PDP only — half-size recommendation (do not say any shoe runs tight). */
export const SPORT_CLOGS_SIZE_NOTE =
  "With all that cushioning, if you're a half size, we recommend sizing up.";

export const SIZE_GUIDE_PATH = "/size-guide";
export const SIZE_GUIDE_MESSAGE_PATH = "/message";
