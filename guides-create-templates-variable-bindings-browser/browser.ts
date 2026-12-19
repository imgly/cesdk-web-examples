import type {
  EditorPlugin,
  EditorPluginContext,
  Typeface
} from '@cesdk/cesdk-js';
import { isEngineError } from '@cesdk/cesdk-js';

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
  VectorShapeAssetSource
} from '@cesdk/cesdk-js/plugins';
import { DesignEditorConfig } from './design-editor/plugin';
import packageJson from './package.json';

/**
 * CE.SDK Plugin: Variable Bindings Guide
 *
 * Demonstrates typed variables and variable bindings:
 * - Color, number, image and typeface variables
 * - Binding block properties to variables
 * - Changing a variable to update every bound property
 * - Reading and removing bindings
 * - Binding the opacity of a color apart from the color
 * - Renaming variables and the name rules
 * - The Variables panel in the editor
 */
class Example implements EditorPlugin {
  name = packageJson.name;

  version = packageJson.version;

  async initialize({ cesdk }: EditorPluginContext): Promise<void> {
    if (!cesdk) {
      throw new Error('CE.SDK instance is required for this plugin');
    }

    await cesdk.addPlugin(new DesignEditorConfig());

    // Add asset source plugins
    await cesdk.addPlugin(new BlurAssetSource());
    await cesdk.addPlugin(new ImageColorsAssetSource());
    await cesdk.addPlugin(new ColorPaletteAssetSource());
    await cesdk.addPlugin(new CropPresetsAssetSource());
    await cesdk.addPlugin(
      new UploadAssetSources({ include: ['ly.img.image.upload'] })
    );
    await cesdk.addPlugin(
      new DemoAssetSources({
        include: [
          'ly.img.templates.blank.*',
          'ly.img.templates.social.*',
          'ly.img.image.*'
        ]
      })
    );
    await cesdk.addPlugin(new EffectsAssetSource());
    await cesdk.addPlugin(new FiltersAssetSource());
    await cesdk.addPlugin(new PagePresetsAssetSource());
    await cesdk.addPlugin(new StickerAssetSource());
    await cesdk.addPlugin(new TextAssetSource());
    await cesdk.addPlugin(new TextComponentAssetSource());
    await cesdk.addPlugin(new TypefaceAssetSource());
    await cesdk.addPlugin(new VectorShapeAssetSource());

    // Enable the variables feature, and add a dock button at the end of the
    // dock that opens and closes the Variables panel
    cesdk.features.configure({ 'ly.img.variables': { enabled: true } });
    const isVariablesShown = () =>
      cesdk.panels.getState('ly.img.panel.variables').status === 'visible';
    cesdk.ui.insertOrderComponent(
      { in: 'ly.img.dock', position: 'end' },
      {
        id: 'ly.img.assetLibrary.dock',
        key: 'ly.img.variables',
        icon: '@imgly/VariableDots',
        label: 'panel.variables',
        entries: [],
        isDisabled: () =>
          cesdk.features.evaluate('ly.img.variables').status !== 'available',
        isSelected: isVariablesShown,
        onClick: () => {
          if (isVariablesShown()) {
            cesdk.panels.close('ly.img.panel.variables');
          } else {
            cesdk.panels.open('ly.img.panel.variables');
          }
        }
      }
    );

    await cesdk.actions.run('scene.create', {
      page: { width: 800, height: 600, unit: 'Pixel' }
    });

    const engine = cesdk.engine;
    const page = engine.block.findByType('page')[0]!;

    // One variable per type. A setter creates the variable when the key is new.
    const roboto: Typeface = {
      name: 'Roboto',
      fonts: [
        {
          uri: 'https://cdn.img.ly/assets/v2/ly.img.typeface/fonts/Roboto/Roboto-Regular.ttf',
          subFamily: 'Regular',
          weight: 'normal',
          style: 'normal'
        }
      ]
    };
    engine.variable.setColor('accent', { r: 0.48, g: 0.23, b: 0.93, a: 1 });
    engine.variable.setNumber('cornerRadius', 40);
    engine.variable.setImage(
      'heroImage',
      'https://img.ly/static/ubq_samples/sample_1.jpg'
    );
    engine.variable.setTypeface('headline', roboto);
    engine.variable.setString('title', 'Summer Sale');

    console.log(engine.variable.getType('accent')); // 'Color'
    console.log(engine.variable.getNumber('cornerRadius')); // 40
    console.log(engine.variable.findAllOfType('Color')); // ['accent']
    // findAll() lists text variables only
    console.log(engine.variable.findAll()); // ['title']

    // A card with a color fill and a rect shape
    const card = engine.block.create('graphic');
    engine.block.setShape(card, engine.block.createShape('rect'));
    engine.block.setFill(card, engine.block.createFill('color'));
    engine.block.setWidth(card, 720);
    engine.block.setHeight(card, 520);
    engine.block.setPositionX(card, 40);
    engine.block.setPositionY(card, 40);
    engine.block.appendChild(page, card);
    const cardFill = engine.block.getFill(card)!;
    const cardShape = engine.block.getShape(card)!;

    // An image with an image fill
    const image = engine.block.create('graphic');
    engine.block.setShape(image, engine.block.createShape('rect'));
    const imageFill = engine.block.createFill('image');
    engine.block.setFill(image, imageFill);
    engine.block.setWidth(image, 640);
    engine.block.setHeight(image, 300);
    engine.block.setPositionX(image, 80);
    engine.block.setPositionY(image, 80);
    engine.block.appendChild(page, image);

    // A headline that shows the text variable
    const text = engine.block.create('text');
    engine.block.replaceText(text, '{{title}}');
    engine.block.setWidth(text, 640);
    engine.block.setHeightMode(text, 'Auto');
    engine.block.setPositionX(text, 80);
    engine.block.setPositionY(text, 420);
    engine.block.appendChild(page, text);

    // Each binding applies the current value of the variable at once
    engine.block.setVariableBinding(cardFill, 'fill/color/value', 'accent');
    for (const corner of ['TL', 'TR', 'BL', 'BR']) {
      engine.block.setVariableBinding(
        cardShape,
        `shape/rect/cornerRadius${corner}`,
        'cornerRadius'
      );
    }
    engine.block.setVariableBinding(
      imageFill,
      'fill/image/imageFileURI',
      'heroImage'
    );
    engine.block.setVariableBinding(text, 'text/typeface', 'headline');

    // Every bound property follows the new values
    engine.variable.setColor('accent', { r: 0.05, g: 0.55, b: 0.55, a: 1 });
    engine.variable.setNumber('cornerRadius', 24);
    engine.variable.setImage(
      'heroImage',
      'https://img.ly/static/ubq_samples/sample_2.jpg'
    );
    console.log(engine.block.getColor(cardFill, 'fill/color/value'));
    // { r: 0.05, g: 0.55, b: 0.55, a: 1 }

    console.log(engine.block.getVariableBinding(cardFill, 'fill/color/value')); // 'accent'
    console.log(engine.block.getVariableBinding(card, 'opacity')); // null
    console.log(engine.block.findAllVariableBindings(cardShape));
    // The four corner radius properties of the shape

    // A bound property changes only through its variable
    try {
      engine.block.setColor(cardFill, 'fill/color/value', {
        r: 1,
        g: 0,
        b: 0,
        a: 1
      });
    } catch (error) {
      if (isEngineError(error)) {
        console.log(error.code); // 'BLOCK.PROPERTY_BOUND'
      }
    }

    // The bottom corners keep their current radius and stop following
    engine.block.removeVariableBinding(cardShape, 'shape/rect/cornerRadiusBL');
    engine.block.removeVariableBinding(cardShape, 'shape/rect/cornerRadiusBR');
    engine.variable.setNumber('cornerRadius', 60);
    console.log(engine.block.getFloat(cardShape, 'shape/rect/cornerRadiusBL')); // 24
    console.log(engine.block.getFloat(cardShape, 'shape/rect/cornerRadiusTL')); // 60

    // The alpha of each color is a number property of its own
    console.log(
      engine.block.getBindableVariableType(cardFill, 'fill/color/value/alpha')
    ); // 'Number'
    // While 'accent' sets the whole color, the alpha reads 'accent' too
    console.log(
      engine.block.getVariableBinding(cardFill, 'fill/color/value/alpha')
    ); // 'accent'

    // The color follows 'accent', and the opacity follows 'cardOpacity'
    engine.variable.setNumber('cardOpacity', 0.8);
    engine.block.setVariableBinding(
      cardFill,
      'fill/color/value/alpha',
      'cardOpacity'
    );
    console.log(engine.block.getColor(cardFill, 'fill/color/value'));
    // { r: 0.05, g: 0.55, b: 0.55, a: 0.8 }
    console.log(engine.block.findAllVariableBindings(cardFill));
    // ['fill/color/value', 'fill/color/value/alpha']

    // The color stays bound, and the fill keeps 0.8 as its own opacity
    engine.block.removeVariableBinding(cardFill, 'fill/color/value/alpha');
    engine.block.setFloat(cardFill, 'fill/color/value/alpha', 0.6);
    console.log(engine.block.getVariableBinding(cardFill, 'fill/color/value')); // 'accent'
    console.log(engine.block.getFloat(cardFill, 'fill/color/value/alpha')); // 0.6

    // With the alpha bound to 'accent', 'accent' sets the whole color again
    engine.block.setVariableBinding(
      cardFill,
      'fill/color/value/alpha',
      'accent'
    );
    console.log(engine.block.getFloat(cardFill, 'fill/color/value/alpha')); // 1

    // Bindings and {{tokens}} in text follow the new name
    engine.variable.rename('accent', 'brand/accent');
    engine.variable.rename('title', 'campaign/title');
    console.log(engine.block.getVariableBinding(cardFill, 'fill/color/value')); // 'brand/accent'
    console.log(engine.block.getString(text, 'text/text')); // '{{campaign/title}}'

    for (const name of ['', ' padded', 'a{{b', 'campaign/title']) {
      try {
        engine.variable.rename('brand/accent', name);
      } catch (error) {
        if (isEngineError(error)) {
          // 'BLOCK.VARIABLE_NAME_INVALID' for the first three names,
          // 'BLOCK.VARIABLE_NAME_TAKEN' for the name of another variable
          console.log(error.code);
        }
      }
    }

    // Each binding and each {{token}} of a variable, with the blocks that show it
    for (const use of engine.variable.findAllUses({
      variable: 'brand/accent'
    })) {
      console.log(use.kind, use.property, use.designBlocks);
      // 'Binding' 'fill/color/value' [card]
    }

    // The uses that take a color move to the new variable
    engine.variable.setColor('brand/primary', {
      r: 0.93,
      g: 0.35,
      b: 0.2,
      a: 1
    });
    engine.variable.moveUses('brand/accent', 'brand/primary');
    console.log(engine.block.getVariableBinding(cardFill, 'fill/color/value')); // 'brand/primary'

    // The card keeps the color it shows and no longer follows the variable
    engine.variable.detachUses('brand/primary');
    console.log(engine.block.getVariableBinding(cardFill, 'fill/color/value')); // null

    try {
      // A color variable has no number value
      engine.variable.getNumber('brand/accent');
    } catch (error) {
      if (isEngineError(error)) {
        console.log(error.code); // 'BLOCK.VARIABLE_TYPE_MISMATCH'
      }
    }
    try {
      // Opacity is a number property, so it cannot bind to a color variable
      engine.block.setVariableBinding(card, 'opacity', 'brand/accent');
    } catch (error) {
      if (isEngineError(error)) {
        console.log(error.code); // 'BLOCK.VARIABLE_BINDING_UNSUPPORTED'
      }
    }

    // Open the Variables panel on the row of the accent color
    cesdk.panels.open('ly.img.panel.variables', {
      payload: { variable: 'brand/accent' }
    });
  }
}

export default Example;
