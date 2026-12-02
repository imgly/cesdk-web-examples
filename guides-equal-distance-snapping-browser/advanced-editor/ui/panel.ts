/**
 * Panel Configuration - Inspector Panel and Asset Library Panel
 *
 * Configure panel positioning (start/end) and floating state.
 * Panels can be docked to push the canvas or float over it.
 *
 * ## Panel IDs
 *
 * - `'ly.img.panel.inspector'` - Inspector panel (block properties)
 * - `'ly.img.panel.assetLibrary'` - Asset library panel
 *
 * ## Panel Options
 *
 * - **Slot**: `'ly.img.panels.start'` | `'ly.img.panels.end'` | `'ly.img.panels.bottom'`
 * - **Floating**: `true` (float over canvas) | `false` (push canvas)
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
  // ============================================================================
  // INSPECTOR PANEL
  // Configure the block properties panel
  // ============================================================================

  // #region Inspector Panel
  cesdk.panels.configure('ly.img.panel.inspector', {
    // 'ly.img.panels.start' | 'ly.img.panels.end' | 'ly.img.panels.bottom'
    // A function picks the slot per layout; 'compact' is a phone-sized editor
    slot: ({ layout }) =>
      layout === 'compact' ? 'ly.img.panels.bottom' : 'ly.img.panels.end',
    // true floats over the canvas, false pushes it aside
    floating: false,
    // On wide editors the inspector stays open: no close button, at the base of its slot.
    // On phones it is a sheet users can close.
    closable: ({ layout }) => layout === 'compact',
    pinned: ({ layout }) => layout === 'regular'
  });
  // #endregion

  // ============================================================================
  // ASSETS PANEL
  // Configure the asset library panel
  // ============================================================================

  // #region Assets Panel
  cesdk.panels.configure('ly.img.panel.assetLibrary', {
    // 'ly.img.panels.start' | 'ly.img.panels.end' | 'ly.img.panels.bottom'
    // A function picks the slot per layout; 'compact' is a phone-sized editor
    slot: ({ layout }) =>
      layout === 'compact' ? 'ly.img.panels.bottom' : 'ly.img.panels.start',
    // true floats over the canvas, false pushes it aside
    floating: false
  });
  // #endregion
}
