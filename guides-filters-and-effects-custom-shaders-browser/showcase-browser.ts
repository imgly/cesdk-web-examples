import type { EditorPlugin, EditorPluginContext } from '@cesdk/cesdk-js';
import { VideoEditorConfig } from './video-editor/plugin';
import { installDemoAssetSources, installDemoControls } from './demo-controls';
import { installShaderEditor } from './shader-editor';
import packageJson from './package.json';

export default class ShowcaseExample implements EditorPlugin {
  name = `${packageJson.name}/showcase`;
  version = packageJson.version;

  async initialize({ cesdk }: EditorPluginContext): Promise<void> {
    if (!cesdk) {
      throw new Error('CE.SDK instance is required');
    }
    await cesdk.addPlugin(new VideoEditorConfig());
    cesdk.features.configure({
      'ly.img.video.caption': { enabled: true },
      'ly.img.video.timeline': { enabled: true }
    });
    cesdk.ui.insertOrderComponent(
      { in: 'ly.img.navigation.bar', position: 'end' },
      {
        id: 'ly.img.exportVideo.navigationBar',
        color: 'accent',
        onClick: () =>
          cesdk.actions.run('exportDesign', {
            mimeType: 'video/mp4',
            coverTimeOffset: 0
          })
      }
    );
    await Promise.all([
      installDemoControls(cesdk),
      installDemoAssetSources(cesdk)
    ]);
    installShaderEditor(cesdk);
  }
}
