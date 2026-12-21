import type { EditorPlugin, EditorPluginContext } from "@cesdk/cesdk-js";

import {
  BlurAssetSource,
  ImageColorsAssetSource,
  ColorPaletteAssetSource,
  CropPresetsAssetSource,
  DemoAssetSources,
  EffectsAssetSource,
  FiltersAssetSource,
  PagePresetsAssetSource,
  StickerAssetSource,
  TextAssetSource,
  TextComponentAssetSource,
  TypefaceAssetSource,
  UploadAssetSources,
  VectorShapeAssetSource,
} from "@cesdk/cesdk-js/plugins";
import { DesignEditorConfig } from "./design-editor/plugin";
import packageJson from "./package.json";

/**
 * CE.SDK Plugin: Text Styling Guide
 *
 * Demonstrates programmatic text styling capabilities:
 * - Editing text content
 * - Applying colors to character ranges
 * - Adding styled backgrounds
 * - Text case transformations
 * - Managing typefaces and fonts
 * - Toggling font weights and styles
 */
class Example implements EditorPlugin {
  name = packageJson.name;

  version = packageJson.version;

  async initialize({ cesdk }: EditorPluginContext): Promise<void> {
    if (!cesdk) {
      throw new Error("CE.SDK instance is required for this plugin");
    }

    await cesdk.addPlugin(new DesignEditorConfig());

    // Add asset source plugins
    await cesdk.addPlugin(new BlurAssetSource());
    await cesdk.addPlugin(new ImageColorsAssetSource());
    await cesdk.addPlugin(new ColorPaletteAssetSource());
    await cesdk.addPlugin(new CropPresetsAssetSource());
    await cesdk.addPlugin(
      new UploadAssetSources({ include: ["ly.img.image.upload"] }),
    );
    await cesdk.addPlugin(
      new DemoAssetSources({
        include: [
          "ly.img.templates.blank.*",
          "ly.img.templates.presentation.*",
          "ly.img.templates.print.*",
          "ly.img.templates.social.*",
          "ly.img.image.*",
        ],
      }),
    );
    await cesdk.addPlugin(new EffectsAssetSource());
    await cesdk.addPlugin(new FiltersAssetSource());
    await cesdk.addPlugin(new PagePresetsAssetSource());
    await cesdk.addPlugin(new StickerAssetSource());
    await cesdk.addPlugin(new TextAssetSource());
    await cesdk.addPlugin(new TextComponentAssetSource());
    await cesdk.addPlugin(new TypefaceAssetSource());
    await cesdk.addPlugin(new VectorShapeAssetSource());

    await cesdk.actions.run("scene.create", {
      page: { width: 800, height: 600, unit: "Pixel" },
    });

    const engine = cesdk.engine;
    const page = engine.block.findByType("page")[0];


    // Create a text block to demonstrate styling
    const text = engine.block.create("text");
    engine.block.appendChild(page, text);
    engine.block.setPositionX(text, 100);
    engine.block.setPositionY(text, 100);
    engine.block.setWidthMode(text, "Auto");
    engine.block.setHeightMode(text, "Auto");

    // Edit text content using replaceText()
    engine.block.replaceText(text, "Hello World");

    // Add a "!" at the end by inserting at position 11
    engine.block.replaceText(text, "!", 11);

    // Replace "World" with "CE.SDK"
    engine.block.replaceText(text, "CE.SDK", 6, 11);

    // Remove "Hello " (first 6 characters)
    engine.block.removeText(text, 0, 6);

    // Apply colors to the entire text
    engine.block.setTextColor(text, { r: 1.0, g: 0.65, b: 0.0, a: 1.0 }); // Orange

    // Apply different color to a specific range (characters 0-2)
    engine.block.setTextColor(text, { r: 0.2, g: 0.6, b: 1.0, a: 1.0 }, 0, 2); // Blue

    // Apply a background color to a specific range (characters 0-2)
    engine.block.setTextBackgroundColor(
      text,
      { r: 1.0, g: 0.9, b: 0.3, a: 1.0 }, // Yellow
      0,
      2,
    );

    // Query the unique background colors in the text
    const backgroundColors = engine.block.getTextBackgroundColors(text);
    console.log("Text background colors:", backgroundColors);

    // Grow the background around the text and round its corners
    engine.block.setFloat(text, "text/backgroundPadding/left", 4);
    engine.block.setFloat(text, "text/backgroundPadding/right", 4);
    engine.block.setFloat(text, "text/backgroundPadding/top", 2);
    engine.block.setFloat(text, "text/backgroundPadding/bottom", 2);
    engine.block.setFloat(text, "text/backgroundCornerRadius", 4);

    // The range keeps its yellow color while its background is off.
    engine.block.setTextBackgroundColorEnabled(text, false, 0, 2);
    console.log(engine.block.getTextBackgroundColorEnabled(text, 0, 2)); // [false]

    // Turning the background on again restores the yellow color.
    engine.block.setTextBackgroundColorEnabled(text, true, 0, 2);
    console.log(engine.block.getTextBackgroundColorEnabled(text, 0, 2)); // [true]

    // Enable and configure text background
    engine.block.setBool(text, "backgroundColor/enabled", true);

    // Set background color
    engine.block.setColor(text, "backgroundColor/color", {
      r: 0.95,
      g: 0.95,
      b: 0.95,
      a: 1.0,
    }); // Light gray

    // Configure padding on all sides
    engine.block.setFloat(text, "backgroundColor/paddingLeft", 10);
    engine.block.setFloat(text, "backgroundColor/paddingRight", 10);
    engine.block.setFloat(text, "backgroundColor/paddingTop", 8);
    engine.block.setFloat(text, "backgroundColor/paddingBottom", 8);

    // Add rounded corners
    engine.block.setFloat(text, "backgroundColor/cornerRadius", 8);

    // Background inherits text block animations when writing style is 'Block'
    const animation = engine.block.createAnimation("slide");
    engine.block.setEnum(animation, "textAnimationWritingStyle", "Block");
    engine.block.setInAnimation(text, animation);

    // Apply text case transformation (doesn't modify the string value)
    engine.block.setTextCase(text, "Uppercase");

    // Define a typeface with multiple font variants
    const typeface = {
      name: "Roboto",
      fonts: [
        {
          uri: "https://cdn.img.ly/assets/v2/ly.img.typeface/fonts/Roboto/Roboto-Regular.ttf",
          subFamily: "Regular",
        },
        {
          uri: "https://cdn.img.ly/assets/v2/ly.img.typeface/fonts/Roboto/Roboto-Bold.ttf",
          subFamily: "Bold",
          weight: "bold" as const,
        },
        {
          uri: "https://cdn.img.ly/assets/v2/ly.img.typeface/fonts/Roboto/Roboto-Italic.ttf",
          subFamily: "Italic",
          style: "italic" as const,
        },
        {
          uri: "https://cdn.img.ly/assets/v2/ly.img.typeface/fonts/Roboto/Roboto-BoldItalic.ttf",
          subFamily: "Bold Italic",
          weight: "bold" as const,
          style: "italic" as const,
        },
      ],
    };

    // Change font and reset formatting
    engine.block.setFont(text, typeface.fonts[0].uri, typeface);

    engine.block.setTextFontSize(text, 320);

    // Toggle bold font weight
    if (engine.block.canToggleBoldFont(text)) {
      engine.block.toggleBoldFont(text);
    }

    // Toggle italic font style on a specific range
    if (engine.block.canToggleItalicFont(text, 0, 2)) {
      engine.block.toggleItalicFont(text, 0, 2);
    }

    // Raise the last character, the exclamation mark, 100 design units
    const length = engine.block.getString(text, "text/text").length;
    engine.block.setTextBaselineShift(text, 100, length - 1, length);
    console.log(engine.block.getTextBaselineShifts(text)); // [0, 100]

    // Give a second text block a linear gradient fill
    const gradientText = engine.block.create("text");
    engine.block.appendChild(page, gradientText);
    engine.block.setPositionX(gradientText, 100);
    engine.block.setPositionY(gradientText, 350);
    engine.block.replaceText(gradientText, "Gradient");
    engine.block.setTextFontSize(gradientText, 96);
    const gradient = engine.block.createFill("gradient/linear");
    engine.block.setGradientColorStops(gradient, "fill/gradient/colors", [
      { color: { r: 1.0, g: 0.4, b: 0.0, a: 1.0 }, stop: 0 },
      { color: { r: 0.6, g: 0.0, b: 1.0, a: 1.0 }, stop: 1 },
    ]);
    // setFill() replaces the run colors; a later ranged setTextColor() wins on its range
    engine.block.setFill(gradientText, gradient);

    // An image fill covers the text frame by default
    const image = engine.block.createFill("image");
    engine.block.setString(
      image,
      "fill/image/imageFileURI",
      "https://img.ly/static/ubq_samples/sample_1.jpg",
    );
    // engine.block.setFill(gradientText, image);

    // Zoom to show the text block
    engine.scene.zoomToBlock(text, { padding: 40 });

    // Select the text block to show it in the inspector
    engine.block.setSelected(text, true);
  }
}

export default Example;
