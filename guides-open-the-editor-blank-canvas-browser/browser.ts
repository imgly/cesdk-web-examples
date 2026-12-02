import type { EditorPlugin, EditorPluginContext } from '@cesdk/cesdk-js';

import { DesignEditorConfig } from './design-editor/plugin';
import packageJson from './package.json';

class Example implements EditorPlugin {
  name = packageJson.name;
  version = packageJson.version;

  async initialize({ cesdk }: EditorPluginContext): Promise<void> {
    if (!cesdk) {
      throw new Error('CE.SDK instance is required for this plugin');
    }

    await cesdk.addPlugin(new DesignEditorConfig());
    const engine = cesdk.engine;

    // ========================================
    // Create an Empty Scene
    // ========================================
    // Create a new empty scene with a page of specific dimensions
    engine.scene.create('VerticalStack', {
      page: { size: { width: 800, height: 600 } }
    });
    const [stack] = engine.block.findByType('stack');
    // Without a spacing, the page label sits on the page edge.
    engine.block.setFloat(stack, 'stack/spacing', 48);
    engine.block.setBool(stack, 'stack/spacingInScreenspace', true);

    // Find the page that was automatically created
    const pages = engine.block.findByType('page');
    const page = pages[0];

    // ========================================
    // Enable Auto-Fit Zoom
    // ========================================
    // Enable auto-fit zoom to keep the page visible when resizing
    // This continuously adjusts the zoom level to fit the page horizontally
    engine.scene.zoomToBlock(page);
    engine.scene.enableZoomAutoFit(page, 'Horizontal', 40, 40);
  }
}

export default Example;
