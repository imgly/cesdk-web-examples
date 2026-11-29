import CreativeEngine from "@cesdk/node";
import { config } from "dotenv";
import { writeFileSync, mkdirSync, existsSync } from "fs";

// Load environment variables
config();

/**
 * CE.SDK Server Guide: Hyphenation
 *
 * Demonstrates where text breaks inside words:
 * - Automatic hyphenation by the dictionary of a language
 * - Manual break points with soft hyphens
 * - Text that breaks only between words
 * - Listing the languages that have a dictionary
 * - Loading the dictionaries from your own server
 */

// Initialize CE.SDK engine in headless mode
const engine = await CreativeEngine.init({
  // license: process.env.CESDK_LICENSE, // Optional (trial mode available)
});

try {
  // Empty means {basePath}/hyphenation, or the IMG.LY CDN without a basePath.
  // Set a folder URL to serve the <id>.txt dictionaries yourself.
  const dictionaryBaseUri = process.env.HYPHENATION_DICTIONARY_BASE_URI;
  if (dictionaryBaseUri) {
    engine.editor.setSettingString(
      "hyphenationDictionaryBaseUri",
      dictionaryBaseUri,
    );
  }

  engine.scene.create("VerticalStack", {
    page: { size: { width: 900, height: 600 } },
  });
  const page = engine.block.findByType("page")[0];

  // Three narrow columns with a fixed width, so the text wraps.
  const words =
    "Die Donaudampfschifffahrtsgesellschaft veröffentlicht Fahrplanänderungen.";
  const createColumn = (x: number, content: string) => {
    const column = engine.block.create("text");
    engine.block.appendChild(page, column);
    engine.block.setPositionX(column, x);
    engine.block.setPositionY(column, 80);
    engine.block.setWidthMode(column, "Absolute");
    engine.block.setWidth(column, 240);
    engine.block.setHeightMode(column, "Auto");
    engine.block.setFloat(column, "text/fontSize", 40);
    engine.block.replaceText(column, content);
    return column;
  };
  const autoColumn = createColumn(40, words);

  // The tags that have a dictionary, lowercase and sorted.
  const languages = engine.editor.getHyphenationLanguages();
  console.log("Hyphenation languages:", languages.join(", "));

  // Break long words at the dictionary points of the language.
  // 'de-DE' has no dictionary of its own, so it uses the 'de' dictionary.
  if (languages.includes("de")) {
    engine.block.setString(autoColumn, "text/languageTag", "de-DE");
    engine.block.setEnum(autoColumn, "text/hyphens", "Auto");
  }

  // A soft hyphen (U+00AD) marks a break point. New text blocks use
  // 'Manual', which draws a hyphen when a line breaks there.
  const manualColumn = createColumn(
    330,
    "Die Donau­dampf­schiff­fahrts­gesellschaft veröffentlicht Fahrplan­änderungen.",
  );
  console.log(
    "Default mode:",
    engine.block.getEnum(manualColumn, "text/hyphens"),
  );

  // Break only between words. Soft hyphens still allow a break, but no
  // hyphen is drawn there.
  const noneColumn = createColumn(620, words);
  engine.block.setEnum(noneColumn, "text/hyphens", "None");

  // The export waits while a dictionary loads, so the image shows the hyphens.
  const blob = await engine.block.export(page, { mimeType: "image/png" });
  const buffer = Buffer.from(await blob.arrayBuffer());
  if (!existsSync("output")) {
    mkdirSync("output");
  }
  writeFileSync("output/hyphenation.png", buffer);
  console.log("Exported output/hyphenation.png");
} finally {
  engine.dispose();
}
