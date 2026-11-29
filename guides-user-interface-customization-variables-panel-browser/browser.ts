import type {
  CreativeEngine,
  DesignBlockId,
  EditorPlugin,
  EditorPluginContext,
  Typeface
} from '@cesdk/cesdk-js';

import {
  BlurAssetSource,
  ColorPaletteAssetSource,
  CropPresetsAssetSource,
  DemoAssetSources,
  EffectsAssetSource,
  FiltersAssetSource,
  ImageColorsAssetSource,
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
 * CE.SDK Plugin: Variables Panel Guide
 *
 * Configures the Variables panel: which parts of it work, its dock button,
 * the libraries of an image variable, and opening it on one variable.
 */
class Example implements EditorPlugin {
  name = packageJson.name;

  version = packageJson.version;

  async initialize({ cesdk }: EditorPluginContext): Promise<void> {
    if (!cesdk) {
      throw new Error('CE.SDK instance is required for this plugin');
    }

    await cesdk.addPlugin(new DesignEditorConfig());

    await cesdk.addPlugin(new BlurAssetSource());
    await cesdk.addPlugin(new ColorPaletteAssetSource());
    await cesdk.addPlugin(new CropPresetsAssetSource());
    await cesdk.addPlugin(new EffectsAssetSource());
    await cesdk.addPlugin(new FiltersAssetSource());
    await cesdk.addPlugin(new ImageColorsAssetSource());
    await cesdk.addPlugin(new PagePresetsAssetSource());
    await cesdk.addPlugin(new StickerAssetSource());
    await cesdk.addPlugin(new TextAssetSource());
    await cesdk.addPlugin(new TextComponentAssetSource());
    await cesdk.addPlugin(new TypefaceAssetSource());
    await cesdk.addPlugin(new VectorShapeAssetSource());
    await cesdk.addPlugin(
      new UploadAssetSources({ include: ['ly.img.image.upload'] })
    );
    await cesdk.addPlugin(
      new DemoAssetSources({
        include: ['ly.img.templates.blank.*', 'ly.img.image.*']
      })
    );

    await cesdk.actions.run('scene.create', {
      page: { width: 1080, height: 1080, unit: 'Pixel' }
    });
    const { logo } = this.createBoundCard(cesdk.engine);

    // The design editor configuration leaves the feature off. Without the
    // `delete` option, the row menus offer no Delete.
    cesdk.features.configure({
      'ly.img.variables': {
        enabled: true,
        options: { delete: { enabled: false } }
      }
    });

    // The rule of `bind` gets the element the author edits, so the logo's
    // inspector controls show no variable icon.
    cesdk.features.configure({
      'ly.img.variables': {
        options: {
          bind: { when: { narrow: ({ blockId }) => blockId !== logo } }
        }
      }
    });

    // The library of an image variable stays open after a pick.
    cesdk.features.configure({ 'ly.img.variables': { autoClose: false } });

    // The button counts the panel as shown while the library of a variable
    // covers it.
    const isVariablesShown = () => {
      const library = cesdk.panels.getState('ly.img.panel.variableLibrary');
      return (
        cesdk.panels.getState('ly.img.panel.variables').status === 'visible' ||
        (library.status === 'visible' &&
          library.parent === 'ly.img.panel.variables')
      );
    };
    cesdk.ui.insertOrderComponent(
      { in: 'ly.img.dock', before: { key: 'ly.img.layerList' } },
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

    // An image variable's library calls the callback with no selected block
    // and the fill type of its uses.
    cesdk.ui.setReplaceAssetLibraryEntries(
      ({ selectedBlocks, fillType, defaultEntryIds }) =>
        selectedBlocks.length === 0 && fillType === '//ly.img.ubq/fill/image'
          ? ['ly.img.image']
          : defaultEntryIds
    );

    // The panel opens the group of the variable and focuses its row.
    cesdk.panels.open('ly.img.panel.variables', {
      payload: { variable: 'brand/accent' }
    });
  }

  /**
   * A card whose colors, typeface, corner radius, image and title come from
   * variables, with a logo that binds nothing.
   */
  private createBoundCard(engine: CreativeEngine): { logo: DesignBlockId } {
    const page = engine.block.findByType('page')[0]!;
    const headline: Typeface = {
      name: 'Roboto',
      fonts: [
        {
          uri: 'https://cdn.img.ly/assets/v2/ly.img.typeface/fonts/Roboto/Roboto-Bold.ttf',
          subFamily: 'Bold',
          weight: 'bold',
          style: 'normal'
        }
      ]
    };
    engine.variable.setColor('brand/accent', {
      r: 0.05,
      g: 0.55,
      b: 0.55,
      a: 1
    });
    engine.variable.setColor('brand/background', {
      r: 0.96,
      g: 0.94,
      b: 0.9,
      a: 1
    });
    engine.variable.setTypeface('brand/headline', headline);
    engine.variable.setNumber('cornerRadius', 48);
    engine.variable.setImage(
      'heroImage',
      'https://img.ly/static/ubq_samples/sample_1.jpg'
    );
    engine.variable.setString('title', 'Summer Sale');

    engine.block.setVariableBinding(
      engine.block.getFill(page)!,
      'fill/color/value',
      'brand/background'
    );

    const image = engine.block.create('graphic');
    engine.block.setShape(image, engine.block.createShape('rect'));
    engine.block.setFill(image, engine.block.createFill('image'));
    engine.block.setWidth(image, 920);
    engine.block.setHeight(image, 560);
    engine.block.setPositionX(image, 80);
    engine.block.setPositionY(image, 80);
    engine.block.appendChild(page, image);
    engine.block.setVariableBinding(
      engine.block.getFill(image)!,
      'fill/image/imageFileURI',
      'heroImage'
    );

    const title = engine.block.create('text');
    engine.block.replaceText(title, '{{title}}');
    engine.block.setTextFontSize(title, 64);
    engine.block.setWidth(title, 920);
    engine.block.setHeightMode(title, 'Auto');
    engine.block.setPositionX(title, 80);
    engine.block.setPositionY(title, 690);
    engine.block.appendChild(page, title);
    engine.block.setVariableBinding(title, 'text/typeface', 'brand/headline');

    const badge = engine.block.create('graphic');
    const badgeShape = engine.block.createShape('rect');
    engine.block.setShape(badge, badgeShape);
    engine.block.setFill(badge, engine.block.createFill('color'));
    engine.block.setWidth(badge, 420);
    engine.block.setHeight(badge, 120);
    engine.block.setPositionX(badge, 80);
    engine.block.setPositionY(badge, 880);
    engine.block.appendChild(page, badge);
    engine.block.setVariableBinding(
      engine.block.getFill(badge)!,
      'fill/color/value',
      'brand/accent'
    );
    for (const corner of ['TL', 'TR', 'BL', 'BR']) {
      engine.block.setVariableBinding(
        badgeShape,
        `shape/rect/cornerRadius${corner}`,
        'cornerRadius'
      );
    }
    // Selected, so the panel tints the rows of the variables it uses.
    engine.block.select(badge);

    const logo = engine.block.create('text');
    engine.block.replaceText(logo, 'BRAND');
    engine.block.setTextFontSize(logo, 36);
    engine.block.setWidth(logo, 300);
    engine.block.setHeightMode(logo, 'Auto');
    engine.block.setPositionX(logo, 700);
    engine.block.setPositionY(logo, 920);
    engine.block.appendChild(page, logo);

    return { logo };
  }
}

export default Example;
