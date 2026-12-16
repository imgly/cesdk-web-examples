import type { EditorPlugin, EditorPluginContext } from '@cesdk/cesdk-js';
import packageJson from '../package.json';
import {
  BlurAssetSource,
  CaptionPresetsAssetSource,
  ImageColorsAssetSource,
  ColorPaletteAssetSource,
  CropPresetsAssetSource,
  DemoAssetSources,
  EffectsAssetSource,
  FiltersAssetSource,
  PagePresetsAssetSource,
  StickerAssetSource,
  TextAssetSource,
  TypefaceAssetSource,
  UploadAssetSources,
  VectorShapeAssetSource
} from '@cesdk/cesdk-js/plugins';
import { DesignEditorConfig } from '../design-editor/plugin';

class Example implements EditorPlugin {
  name = packageJson.name;
  version = packageJson.version;

  async initialize({ cesdk }: EditorPluginContext): Promise<void> {
    if (!cesdk) {
      throw new Error('CE.SDK instance is required for this plugin');
    }

    const engine = cesdk.engine;

    await cesdk.addPlugin(new DesignEditorConfig());

    // Load asset source plugins
    await cesdk.addPlugin(new BlurAssetSource());
    await cesdk.addPlugin(new CaptionPresetsAssetSource());
    await cesdk.addPlugin(new ImageColorsAssetSource());
    await cesdk.addPlugin(new ColorPaletteAssetSource());
    await cesdk.addPlugin(new CropPresetsAssetSource());
    await cesdk.addPlugin(new EffectsAssetSource());
    await cesdk.addPlugin(new FiltersAssetSource());
    await cesdk.addPlugin(new PagePresetsAssetSource());
    await cesdk.addPlugin(new StickerAssetSource());
    await cesdk.addPlugin(new TextAssetSource());
    await cesdk.addPlugin(new TypefaceAssetSource());
    await cesdk.addPlugin(new VectorShapeAssetSource());
    await cesdk.addPlugin(
      new UploadAssetSources({
        include: ['ly.img.image.upload']
      })
    );
    await cesdk.addPlugin(
      new DemoAssetSources({
        include: ['ly.img.image.*']
      })
    );
    await cesdk.actions.run('scene.create', {
      page: {
        sourceId: 'ly.img.page.presets',
        assetId: 'ly.img.page.presets.print.iso.a6.landscape'
      }
    });

    const page = engine.block.findByType('page')[0];

    // Set a specific zoom level (value 0.15 = 15%, 1.0 = 100%)
    engine.scene.setZoomLevel(0.15);

    // Fit the width of several blocks, such as all pages of the scene
    const pages = engine.block.findByType('page');
    engine.scene.enableZoomAutoFit(pages, 'Horizontal', 20, 20);

    // Enable auto-fit to keep content visible within the viewport
    // Parameters: block, fitMode, paddingTop, paddingRight, paddingBottom, paddingLeft
    engine.scene.enableZoomAutoFit(page, 'Both', 20, 20, 20, 20);

    // Configure navigation bar with custom zoom buttons
    // This replaces the default zoom controls
    cesdk.ui.setComponentOrder({ in: 'ly.img.navigation.bar' }, [
      'ly.img.spacer',
      {
        id: 'ly.img.action.navigationBar',
        key: 'zoom-15',
        label: 'Zoom 15%',
        icon: '@imgly/ZoomOut',
        onClick: () => {
          engine.scene.setZoomLevel(0.15);
        }
      },
      {
        id: 'ly.img.action.navigationBar',
        key: 'zoom-42',
        label: 'Zoom 42%',
        icon: '@imgly/Zoom',
        onClick: () => {
          engine.scene.setZoomLevel(0.42);
        }
      },
      {
        id: 'ly.img.action.navigationBar',
        key: 'zoom-90',
        label: 'Zoom 90%',
        icon: '@imgly/ZoomIn',
        onClick: () => {
          engine.scene.setZoomLevel(0.9);
        }
      },
      {
        id: 'ly.img.action.navigationBar',
        key: 'zoom-auto-fit',
        label: 'Auto-Fit',
        icon: '@imgly/Fit',
        onClick: () => {
          engine.scene.enableZoomAutoFit(page, 'Both', 20, 20, 20, 20);
        }
      }
    ]);

    // Zoom to show a specific block with smooth animation
    await engine.scene.zoomToBlock(page, {
      padding: 40,
      animate: { duration: 0.3, easing: 'EaseOut' }
    });

    const scene = engine.scene.get()!;

    // Zoom to show several blocks at once, such as all pages
    await engine.scene.zoomToBlocks(pages, { padding: 40 });

    // Keep the zoom between 12.5% and 800% of the zoom that fits the page
    engine.scene.setCameraZoomClamp(scene, {
      blocks: [page],
      minZoomLimit: 0.125,
      maxZoomLimit: 8
    });

    // Keep the camera on the page, with 10 screen pixels to spare on each side
    engine.scene.setCameraPositionClamp(scene, {
      blocks: [page],
      padding: { left: 10, top: 10, right: 10, bottom: 10 }
    });
    // Read the clamps back; null means no clamp
    console.log('Zoom clamp:', engine.scene.getCameraZoomClamp(scene));
    console.log('Position clamp:', engine.scene.getCameraPositionClamp(scene));

    // Centre the camera on the middle of the page
    const pageX = engine.block.getPositionX(page);
    const pageY = engine.block.getPositionY(page);
    const pageWidth = engine.block.getWidth(page);
    const pageHeight = engine.block.getHeight(page);
    engine.scene.setCameraPosition(
      scene,
      pageX + pageWidth / 2,
      pageY + pageHeight / 2
    );
    const { x, y } = engine.scene.getCameraPosition(scene);
    console.log('Camera position:', x, y);

    // Read the part of the scene that the viewport shows
    const [visibleX, visibleY, visibleWidth, visibleHeight] =
      engine.scene.getVisibleRect(scene);
    console.log(
      'Visible rect:',
      visibleX,
      visibleY,
      visibleWidth,
      visibleHeight
    );

    // Convert between viewport points and scene design units
    const scenePoint = engine.scene.viewportToScene(scene, 100, 100);
    const viewportPoint = engine.scene.sceneToViewport(
      scene,
      scenePoint.x,
      scenePoint.y
    );
    console.log('Scene point:', scenePoint, 'Viewport point:', viewportPoint);

    // Centre the camera on the page at zoom level 1.5, with an animation
    const result = await engine.scene.setCameraView(
      scene,
      { centerOn: page, zoomLevel: 1.5 },
      { animate: { duration: 0.4 } }
    );
    console.log('Camera move:', result);

    // Read the camera, and follow every pan, zoom and resize
    const camera = engine.scene.getCameraState(scene);
    console.log('Scale:', camera.scale, 'Translation:', camera.translation);
    const unsubscribeCamera = engine.scene.onCameraChanged((state) => {
      console.log('Visible rect:', state.visibleRect);
    });

    // Read the area that the visible rect can move in, for a scrollbar
    const scrollableRect = engine.scene.getScrollableRect(scene);
    console.log('Scrollable rect:', scrollableRect);
    unsubscribeCamera();

    // Remove both clamps
    engine.scene.setCameraZoomClamp(scene, null);
    engine.scene.setCameraPositionClamp(scene, null);
  }
}

export default Example;
