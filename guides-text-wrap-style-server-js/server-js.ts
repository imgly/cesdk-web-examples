import CreativeEngine from "@cesdk/node";
import { config } from "dotenv";
import { writeFileSync, mkdirSync, existsSync } from "fs";

// Load environment variables
config();

/**
 * CE.SDK Server Guide: Text Wrap Style
 *
 * Demonstrates how each paragraph of a text block picks its line breaks:
 * - Auto fills each line before the next one starts
 * - Balance gives the lines about the same length
 * - Pretty keeps a single word off the last line
 * - Reading the lines of a text block
 */

// Initialize CE.SDK engine in headless mode
const engine = await CreativeEngine.init({
  // license: process.env.CESDK_LICENSE, // Optional (trial mode available)
});

try {
  // A scene in pixels, so font sizes are in pixels too.
  engine.scene.create("Free", {
    designUnit: "Pixel",
    page: { size: { width: 1200, height: 400 } },
  });
  const page = engine.block.findByType("page")[0];

  // Three columns with a fixed width, so the text wraps.
  const headline = "Fresh bread and good coffee every morning in the old town";
  const createColumn = (x: number) => {
    const column = engine.block.create("text");
    engine.block.appendChild(page, column);
    engine.block.setPositionX(column, x);
    engine.block.setPositionY(column, 110);
    engine.block.setWidthMode(column, "Absolute");
    engine.block.setWidth(column, 330);
    engine.block.setHeightMode(column, "Auto");
    engine.block.setTextFontSize(column, 36);
    engine.block.replaceText(column, headline);
    return column;
  };
  // New text blocks use 'Auto', which leaves 'town' alone on the last line.
  const autoColumn = createColumn(45);

  const styles = engine.block.getEnumValues("text/wrapStyle");
  console.log("Wrap styles:", styles.join(", "));

  // Give the lines of each paragraph about the same length.
  const balanceColumn = createColumn(435);
  engine.block.setEnum(balanceColumn, "text/wrapStyle", "Balance");

  // Move a word down when the last line would hold one word.
  const prettyColumn = createColumn(825);
  engine.block.setEnum(prettyColumn, "text/wrapStyle", "Pretty");
  console.log(
    "Wrap style:",
    engine.block.getEnum(prettyColumn, "text/wrapStyle"),
  );

  // Wait for the font, otherwise the lines come from another font.
  await engine.block.forceLoadResources([page]);
  const readLines = (block: number) => {
    const count = engine.block.getTextVisibleLineCount(block);
    return Array.from({ length: count }, (_, line) =>
      engine.block.getTextVisibleLineContent(block, line),
    );
  };
  console.log("Auto:", readLines(autoColumn));
  console.log("Balance:", readLines(balanceColumn));
  console.log("Pretty:", readLines(prettyColumn));

  const blob = await engine.block.export(page, { mimeType: "image/png" });
  const buffer = Buffer.from(await blob.arrayBuffer());
  if (!existsSync("output")) {
    mkdirSync("output");
  }
  writeFileSync("output/text-wrap-style.png", buffer);
  console.log("Exported output/text-wrap-style.png");
} finally {
  engine.dispose();
}
