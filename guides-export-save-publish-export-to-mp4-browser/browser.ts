import type CreativeEditorSDK from '@cesdk/cesdk-js';
import type { EditorPlugin, EditorPluginContext } from '@cesdk/cesdk-js';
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
          'ly.img.templates.presentation.*',
          'ly.img.templates.print.*',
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

    const engine = cesdk.engine;

    cesdk.features.configure({ 'ly.img.video.timeline': { enabled: true } });
    await engine.scene.load(
      'https://cdn.img.ly/assets/demo/v3/ly.img.video.template/templates/milli-surf-school.scene'
    );
    const page = engine.scene.getCurrentPage();
    if (!page) throw new Error('No page found');

    // A second page of the same size, which a cross-fade blends in.
    engine.block.duplicate(page);
    const crossFade = engine.block.createTransition('cross-fade');
    engine.block.setDuration(crossFade, 0.5);
    engine.block.setTransition(page, crossFade);

    await cesdk.actions.run('zoom.toPage', { autoFit: true });

    // Setup export functionality
    await this.setupExportActions(cesdk, page);
  }

  private async setupExportActions(
    cesdk: CreativeEditorSDK,
    page: number
  ): Promise<void> {
    const engine = cesdk.engine;

    // Add export buttons to navigation bar
    cesdk.ui.insertOrderComponent(
      { in: 'ly.img.navigation.bar', position: 'end' },
      {
        id: 'ly.img.actions.navigationBar',
        children: [
          {
            id: 'ly.img.action.navigationBar',
            key: 'export-builtin',
            label: 'Export Video',
            icon: '@imgly/Save',
            onClick: async () => {
              await cesdk.actions.run('exportDesign', {
                mimeType: 'video/mp4'
              });
            }
          },
          {
            id: 'ly.img.action.navigationBar',
            key: 'export-video',
            label: 'Export MP4',
            icon: '@imgly/Save',
            onClick: async () => {
              const dialog = cesdk.utils.showLoadingDialog({
                title: 'Exporting Video',
                message: 'Encoding MP4...',
                progress: 0
              });

              try {
                const blob = await engine.block.exportVideo(page, {
                  mimeType: 'video/mp4',
                  videoBitrate: 'Auto',
                  // Override current playback with a cover from the exported video start.
                  coverTimeOffset: 0,
                  onProgress: (_, encoded, total) => {
                    dialog.updateProgress({ value: encoded, max: total });
                  }
                });

                dialog.close();
                await cesdk.utils.downloadFile(blob, 'video/mp4');
              } catch (error) {
                dialog.showError({ message: 'Export failed' });
                throw error;
              }
            }
          },
          {
            id: 'ly.img.action.navigationBar',
            key: 'export-video-progress',
            label: 'Export (dialog)',
            icon: '@imgly/Save',
            onClick: async () => {
              const dialog = cesdk.utils.showLoadingDialog({
                title: 'Exporting Video',
                message: 'Encoding MP4...',
                progress: 0
              });

              try {
                const blob = await engine.block.exportVideo(page, {
                  onProgress: (_, encoded, total) => {
                    dialog.updateProgress({ value: encoded, max: total });
                  }
                });

                dialog.showSuccess({ message: 'Export complete!' });
                await cesdk.utils.downloadFile(blob, 'video/mp4');
              } catch (error) {
                dialog.showError({ message: 'Export failed' });
                throw error;
              }
            }
          },
          {
            id: 'ly.img.action.navigationBar',
            key: 'export-video-hd',
            label: 'Export HD',
            icon: '@imgly/Save',
            onClick: async () => {
              const dialog = cesdk.utils.showLoadingDialog({
                title: 'Exporting HD Video',
                message: 'Encoding 1080p...',
                progress: 0
              });

              try {
                const blob = await engine.block.exportVideo(page, {
                  targetWidth: 1920,
                  targetHeight: 1080,
                  framerate: 30,
                  onProgress: (_, encoded, total) => {
                    dialog.updateProgress({ value: encoded, max: total });
                  }
                });

                dialog.close();
                await cesdk.utils.downloadFile(blob, 'video/mp4');
              } catch (error) {
                dialog.showError({ message: 'Export failed' });
                throw error;
              }
            }
          },
          {
            id: 'ly.img.action.navigationBar',
            key: 'export-all-pages',
            label: 'Export All Pages',
            icon: '@imgly/Save',
            onClick: async () => {
              const dialog = cesdk.utils.showLoadingDialog({
                title: 'Exporting All Pages',
                message: 'Encoding MP4...',
                progress: 0
              });

              try {
                const scene = engine.scene.get();
                if (scene == null) throw new Error('No scene found');
                const blob = await engine.block.exportVideo(scene, {
                  mimeType: 'video/mp4',
                  onProgress: (_, encoded, total) => {
                    dialog.updateProgress({ value: encoded, max: total });
                  }
                });

                dialog.close();
                await cesdk.utils.downloadFile(blob, 'video/mp4');
              } catch (error) {
                dialog.showError({ message: 'Export failed' });
                throw error;
              }
            }
          },
          {
            id: 'ly.img.action.navigationBar',
            key: 'export-video-quality',
            label: 'Export HQ',
            icon: '@imgly/Save',
            onClick: async () => {
              const dialog = cesdk.utils.showLoadingDialog({
                title: 'Exporting HQ Video',
                message: 'Encoding high quality...',
                progress: 0
              });

              try {
                const blob = await engine.block.exportVideo(page, {
                  h264Profile: 100,
                  videoBitrate: 8_000_000,
                  onProgress: (_, encoded, total) => {
                    dialog.updateProgress({ value: encoded, max: total });
                  }
                });

                dialog.close();
                await cesdk.utils.downloadFile(blob, 'video/mp4');
              } catch (error) {
                dialog.showError({ message: 'Export failed' });
                throw error;
              }
            }
          },
          {
            id: 'ly.img.action.navigationBar',
            key: 'export-video-stream',
            label: 'Export (stream)',
            icon: '@imgly/Save',
            onClick: async () => {
              const directory = await navigator.storage.getDirectory();
              const fileHandle = await directory.getFileHandle('export.mp4', {
                create: true
              });
              await engine.block.exportVideoToStream(
                page,
                await fileHandle.createWritable(),
                { mimeType: 'video/mp4' }
              );
              await cesdk.utils.downloadFile(
                await fileHandle.getFile(),
                'video/mp4'
              );
            }
          }
        ]
      }
    );
  }
}

export default Example;
