/**
 * Panel Configuration - Inspector Panel and Asset Library Panel
 *
 * @see https://img.ly/docs/cesdk/js/user-interface/ui-extensions/create-custom-panel-d87b83/
 */

import type CreativeEditorSDK from '@cesdk/cesdk-js';

/**
 * Configure panel positioning and behavior.
 *
 * @param cesdk - The CreativeEditorSDK instance to configure
 */
export function setupPanels(cesdk: CreativeEditorSDK): void {
  // #region Inspector Panel
  cesdk.panels.configure('ly.img.panel.inspector', {
    // A function picks the slot per layout; 'compact' is a phone-sized editor
    slot: ({ layout }) =>
      layout === 'compact' ? 'ly.img.panels.bottom' : 'ly.img.panels.start',
    floating: false,
    // On wide editors the inspector stays open: no close button, at the base of its slot.
    // On phones it is a sheet users can close.
    closable: ({ layout }) => layout === 'compact',
    pinned: ({ layout }) => layout === 'regular'
  });
  // #endregion

  // #region Assets Panel
  cesdk.panels.configure('ly.img.panel.assetLibrary', {
    // A function picks the slot per layout; 'compact' is a phone-sized editor
    slot: ({ layout }) =>
      layout === 'compact' ? 'ly.img.panels.bottom' : 'ly.img.panels.start',
    floating: false
  });
  // #endregion
}
