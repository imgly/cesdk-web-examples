import type {
  DesignBlockId,
  EditorPlugin,
  EditorPluginContext
} from '@cesdk/cesdk-js';

import {
  BlurAssetSource,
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

const PHOTOS = [
  'https://img.ly/static/ubq_samples/sample_1.jpg',
  'https://img.ly/static/ubq_samples/sample_2.jpg',
  'https://img.ly/static/ubq_samples/sample_3.jpg',
  'https://img.ly/static/ubq_samples/sample_4.jpg'
];

// Material icon paths, so the example needs no icon library.
const DUPLICATE_ICON =
  'M16 1H4c-1.1 0-2 .9-2 2v14h2V3h12V1zm3 4H8c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h11c1.1 0 2-.9 2-2V7c0-1.1-.9-2-2-2zm0 16H8V7h11v14z';
const DELETE_ICON =
  'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z';
// Two 32 px buttons with a gap of 8 px.
const TOOLBAR_WIDTH = 72;

class Example implements EditorPlugin {
  name = 'guides-user-interface-ui-extensions-place-controls-on-canvas-browser';

  version = '1.0.0';

  async initialize({ cesdk }: EditorPluginContext): Promise<void> {
    if (!cesdk) {
      throw new Error('CE.SDK instance is required for this plugin');
    }

    await cesdk.addPlugin(new DesignEditorConfig());

    await cesdk.addPlugin(new BlurAssetSource());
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

    const photoBook = engine.scene.create();
    engine.scene.setAutoLayout('Horizontal');
    // The button offset is in screen units, so keep the gap in screen units too.
    engine.block.setBool(photoBook, 'scene/pageSpacingInScreenspace', true);
    engine.block.setFloat(photoBook, 'scene/pageSpacing', 64);

    const createPage = (photo: string): DesignBlockId => {
      const page = engine.block.create('page');
      engine.block.setWidth(page, 800);
      engine.block.setHeight(page, 600);
      const fill = engine.block.createFill('image');
      engine.block.setString(fill, 'fill/image/imageFileURI', photo);
      engine.block.setFill(page, fill);
      return page;
    };
    for (const photo of PHOTOS.slice(0, 3)) {
      engine.block.appendChild(photoBook, createPage(photo));
    }

    // The overlay covers the canvas element, so the anchor positions are
    // also relative to the overlay.
    const overlay = document.createElement('div');
    Object.assign(overlay.style, {
      position: 'absolute',
      inset: '0',
      overflow: 'hidden',
      pointerEvents: 'none'
    });
    // The editor moves the canvas element when it shows the scene, so attach
    // the overlay again when it is no longer next to the canvas element.
    const attachOverlay = () => {
      const canvas = engine.element!;
      if (overlay.previousElementSibling !== canvas) canvas.after(overlay);
    };

    // Each anchor maps to its control. A label takes the width of its page.
    // A control hides on a page that is narrower on screen than minPageWidth.
    const controls = new Map<
      number,
      { element: HTMLElement; fitsPage: boolean; minPageWidth: number }
    >();

    const addControls = () => {
      const scene = engine.scene.get();
      if (scene == null) return;
      const spacing = engine.block.getFloat(scene, 'scene/pageSpacing');
      engine.scene.getPages().forEach((page, index) => {
        // The center of the right edge, moved to the middle of the gap after
        // the page.
        const buttonAnchor = engine.block.addScreenAnchor(
          page,
          1,
          0.5,
          spacing / 2,
          0
        );
        const button = document.createElement('button');
        button.textContent = '+';
        button.title = 'Add a page here';
        Object.assign(button.style, {
          position: 'absolute',
          left: '-18px',
          top: '-18px',
          width: '36px',
          height: '36px',
          borderRadius: '50%',
          border: 'none',
          background: '#471aff',
          color: 'white',
          fontSize: '24px',
          cursor: 'pointer',
          pointerEvents: 'auto',
          visibility: 'hidden'
        });
        button.addEventListener('click', () => addPageAfter(page));
        overlay.append(button);
        controls.set(buttonAnchor, {
          element: button,
          fitsPage: false,
          minPageWidth: 0
        });

        // The bottom left corner, with an offset of 12 screen pixels down.
        // The offset stays 12 pixels at each zoom level.
        const labelAnchor = engine.block.addScreenAnchor(page, 0, 1, 0, 12);
        const label = document.createElement('div');
        label.textContent = `Photo ${index + 1}`;
        Object.assign(label.style, {
          position: 'absolute',
          left: '0',
          top: '0',
          textAlign: 'center',
          font: '600 14px system-ui, sans-serif',
          color: '#888',
          visibility: 'hidden'
        });
        overlay.append(label);
        controls.set(labelAnchor, {
          element: label,
          fitsPage: true,
          minPageWidth: 0
        });

        // The top left corner, with an offset of 40 screen pixels up, so that
        // the toolbar does not cover the page title.
        const toolbarAnchor = engine.block.addScreenAnchor(page, 0, 0, 0, -40);
        const toolbar = document.createElement('div');
        Object.assign(toolbar.style, {
          position: 'absolute',
          left: '0',
          top: '0',
          // Puts the bottom left corner of the toolbar on the anchor point.
          translate: '0 -100%',
          display: 'flex',
          gap: '8px',
          pointerEvents: 'auto',
          visibility: 'hidden'
        });
        // An icon button has no text, so aria-label gives screen readers its
        // name, and title shows the name on hover.
        const addToolbarButton = (
          name: string,
          iconPath: string,
          onClick: () => void
        ) => {
          const toolbarButton = document.createElement('button');
          toolbarButton.setAttribute('aria-label', name);
          toolbarButton.title = name;
          toolbarButton.innerHTML = `<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="${iconPath}"/></svg>`;
          Object.assign(toolbarButton.style, {
            width: '32px',
            height: '32px',
            padding: '0',
            display: 'grid',
            placeItems: 'center',
            cursor: 'pointer'
          });
          toolbarButton.addEventListener('click', onClick);
          toolbar.append(toolbarButton);
        };
        addToolbarButton('Duplicate page', DUPLICATE_ICON, () =>
          duplicatePage(page)
        );
        addToolbarButton('Delete page', DELETE_ICON, () => deletePage(page));
        overlay.append(toolbar);
        controls.set(toolbarAnchor, {
          element: toolbar,
          fitsPage: false,
          minPageWidth: TOOLBAR_WIDTH
        });
      });
    };

    const removeControls = () => {
      for (const [anchor, { element }] of controls) {
        engine.block.removeScreenAnchor(anchor);
        element.remove();
      }
      controls.clear();
    };

    const addPageAfter = (page: DesignBlockId) => {
      const scene = engine.scene.get();
      if (scene == null) return;
      const index = engine.block.getChildren(scene).indexOf(page);
      const photo = PHOTOS[engine.scene.getPages().length % PHOTOS.length];
      engine.block.insertChild(scene, createPage(photo), index + 1);
      engine.editor.addUndoStep();
    };

    const duplicatePage = (page: DesignBlockId) => {
      const scene = engine.scene.get();
      if (scene == null) return;
      const index = engine.block.getChildren(scene).indexOf(page);
      // The copy is not attached, so that it goes after the page and not to
      // the end of the book.
      const copy = engine.block.duplicate(page, false);
      engine.block.insertChild(scene, copy, index + 1);
      engine.editor.addUndoStep();
    };

    const deletePage = (page: DesignBlockId) => {
      // Keep one page, otherwise the book has no button to add a page.
      if (engine.scene.getPages().length === 1) return;
      engine.block.destroy(page);
      engine.editor.addUndoStep();
    };

    // The editor also adds and removes pages, for example with undo or a scene
    // load. When the pages change, anchor new controls to the new pages.
    let anchoredPages = '';
    const syncControls = () => {
      const pages = engine.scene.getPages().join();
      if (pages === anchoredPages) return;
      anchoredPages = pages;
      removeControls();
      addControls();
    };
    engine.event.subscribe([], syncControls);

    engine.block.onScreenAnchorsChanged((updates) => {
      attachOverlay();
      let controlRemoved = false;
      for (const { anchor, x, y, rect, state } of updates) {
        const control = controls.get(anchor);
        if (control == null) continue;
        if (state === 'Removed') {
          // The engine already ended the anchor, so only remove the control.
          control.element.remove();
          controls.delete(anchor);
          controlRemoved = true;
          continue;
        }
        // The anchor point can leave the canvas before the control does, so
        // show 'OutsideViewport' controls too. This is safe for page anchors
        // only: a block in a page out of view keeps its old position.
        control.element.style.visibility =
          state === 'Hidden' ? 'hidden' : 'visible';
        if (control.fitsPage) {
          // rect is [x, y, width, height] of the page on screen.
          control.element.style.width = `${rect[2]}px`;
        }
        // A toolbar that is not wider than its page ends before the next page
        // starts, so the toolbars of neighbour pages do not overlap.
        if (rect[2] < control.minPageWidth) {
          control.element.style.visibility = 'hidden';
        }
        control.element.style.transform = `translate(${x}px, ${y}px)`;
      }
      // A loaded scene can use the old page ids for other pages, so the list
      // of pages stays the same. Anchor the controls again after the callback.
      if (controlRemoved) {
        anchoredPages = '';
        queueMicrotask(syncControls);
      }
    });

    syncControls();
    // The action waits until the editor shows the canvas.
    await cesdk.actions.run('zoom.toBlock', photoBook, {
      padding: 40,
      animate: false
    });
  }
}

export default Example;
