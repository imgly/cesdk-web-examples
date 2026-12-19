/**
 * Feature Configuration - What the editor offers
 *
 * `cesdk.features.configure` switches features and their options on or off and sets what they offer. Every built-in
 * feature is listed: switched on where this editor uses it, commented out where it does not. Options inside a
 * feature start on; switch off the ones this editor does not offer.
 *
 * - `cesdk.features.list()` returns every feature with its options and settings.
 * - `cesdk.features.explain(id, { blockId })` says why something does not show.
 *
 * @see https://img.ly/docs/cesdk/js/user-interface/customization/disable-or-enable-f058e2/
 */

import type CreativeEditorSDK from '@cesdk/cesdk-js';

/**
 * Configure which features the video editor offers.
 *
 * @param cesdk - The CreativeEditorSDK instance to configure
 */
export function setupFeatures(cesdk: CreativeEditorSDK): void {
  cesdk.features.configure({
    'ly.img.adjustment': { enabled: true },
    'ly.img.animations': { enabled: true },
    'ly.img.blendMode': { enabled: true },
    'ly.img.blur': { enabled: true },
    'ly.img.canvas.bar': { enabled: true },
    'ly.img.canvas.menu': { enabled: true },
    'ly.img.combine': { enabled: true },
    'ly.img.convertToShape': { enabled: true },
    'ly.img.crop': { enabled: true },
    'ly.img.cutout': { enabled: true },
    'ly.img.delete': { enabled: true },
    'ly.img.dock': { enabled: true },
    'ly.img.documentSettings': { enabled: true },
    'ly.img.duplicate': { enabled: true },
    'ly.img.effect': { enabled: true },
    // 'ly.img.exclusionArea': { enabled: true },
    'ly.img.fill': {
      enabled: true,
      // Color mode of each color picker: 'RGB' for video editing, 'CMYK', 'Gray', or 'Any' for each of them
      options: { color: { options: { picker: { colorMode: 'RGB' } } } }
    },
    'ly.img.filter': { enabled: true },
    'ly.img.group': { enabled: true },
    'ly.img.inspector': { enabled: true },
    'ly.img.inspector.bar': { enabled: true },
    'ly.img.keyboard.shortcuts': { enabled: true },
    'ly.img.layerList': {
      enabled: true,
      options: { pages: { icons: true }, layers: { icons: true } }
    },
    'ly.img.library': { enabled: true },
    'ly.img.navigation.bar': { enabled: true },
    'ly.img.notifications': { enabled: true },
    'ly.img.opacity': { enabled: true },
    'ly.img.page': {
      enabled: true,
      options: {
        move: { enabled: false },
        add: { enabled: false },
        bleedMargin: { enabled: false, options: { color: { enabled: false } } },
        printMarks: {
          enabled: false,
          options: {
            crop: { enabled: false },
            registration: { enabled: false }
          }
        },
        safetyMargin: {
          enabled: false,
          options: { color: { enabled: false } }
        },
        layout: {
          enabled: false,
          layouts: [],
          options: { spacing: { enabled: false } }
        },
        fontSizeUnit: { enabled: false }
      }
    },
    'ly.img.panels': { enabled: true },
    // 'ly.img.placeholder': { enabled: true },
    'ly.img.playbackSpeed': { enabled: true },
    'ly.img.position': { enabled: true },
    // 'ly.img.preview': { enabled: true },
    'ly.img.replace': { enabled: true },
    // 'ly.img.rulers': { enabled: true },
    // 'ly.img.settings': { enabled: true },
    'ly.img.shadow': {
      enabled: true,
      options: { color: { options: { picker: { colorMode: 'RGB' } } } }
    },
    'ly.img.shape': {
      enabled: true,
      options: { lineWidth: { enabled: true }, edit: { enabled: false } }
    },
    'ly.img.stroke': {
      enabled: true,
      options: { color: { options: { picker: { colorMode: 'RGB' } } } }
    },
    'ly.img.text': {
      enabled: true,
      options: {
        color: { options: { picker: { colorMode: 'RGB' } } },
        background: { options: { picker: { colorMode: 'RGB' } } },
        highlight: { options: { picker: { colorMode: 'RGB' } } }
      }
    },
    'ly.img.timing': { enabled: true },
    'ly.img.transform': { enabled: true },
    'ly.img.transitions': {
      enabled: true
      // Always show the clip transition control (default reveals it on hover):
      // controlVisibility: 'always'
    },
    'ly.img.trim': { enabled: true },
    // 'ly.img.variables': { enabled: true },
    // 'ly.img.vectorEdit': { enabled: true },
    'ly.img.video.caption': { enabled: true },
    'ly.img.video.timeline': {
      enabled: true,
      // Show every track in the timeline, not just the active one. Set explicitly
      // rather than left to the default, because switching back from static mode
      // re-applies this config and must not inherit the previous mode's state.
      trackVisibility: 'all',
      options: {
        clips: {
          options: {
            // Graphic blocks enter the background track, but no stickers.
            accepts: {
              when: {
                narrow: ({ engine, blockId, asset, mimeType }) => {
                  const stickers = ['sticker', 'animatedSticker'];
                  if (blockId != null)
                    return (
                      engine.block.getType(blockId) ===
                        '//ly.img.ubq/graphic' &&
                      !stickers.includes(engine.block.getKind(blockId))
                    );
                  const created =
                    asset != null
                      ? cesdk.utils.getCreatedBlockType(asset)
                      : mimeType != null
                        ? cesdk.utils.getCreatedBlockType({ mimeType })
                        : undefined;
                  return (
                    created == null ||
                    (created.type === '//ly.img.ubq/graphic' &&
                      !stickers.includes(created.kind))
                  );
                }
              }
            }
          }
        }
      }
    },
    'ly.img.video.voiceover': { enabled: true },
    'ly.img.volume': { enabled: true }
  });
}
