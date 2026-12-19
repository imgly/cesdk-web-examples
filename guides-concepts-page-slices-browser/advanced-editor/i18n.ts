/**
 * Internationalization Configuration - Customize Labels and Translations
 *
 * This file configures custom translations for the advanced editor UI.
 * You can override any built-in label or add translations for new languages.
 *
 * @see https://img.ly/docs/cesdk/js/user-interface/localization-508e20/
 */

import type CreativeEditorSDK from '@cesdk/cesdk-js';

/**
 * Configure translations for the advanced editor.
 *
 * Translations allow you to:
 * - Customize button labels and UI text
 * - Support multiple languages
 * - Match your brand voice
 * - Provide context-specific terminology
 *
 * @param cesdk - The CreativeEditorSDK instance to configure
 *
 * @example Changing the locale
 * ```typescript
 * cesdk.i18n.setLocale('de');
 * ```
 */
export function setupTranslations(cesdk: CreativeEditorSDK): void {
  cesdk.i18n.setTranslations({
    en: {
      'libraries.ly.img.exclusionArea.label': 'Exclusion Areas'
    },
    de: {
      'libraries.ly.img.exclusionArea.label': 'Ausschlussbereiche'
    }
  });

  // Example: Override built-in labels with custom text
  // cesdk.i18n.setTranslations({
  //   en: {
  //     'libraries.ly.img.templates.label': 'Templates',
  //     'libraries.ly.img.image.label': 'Photos',
  //     'component.fileOperation.exportImage': 'Download',
  //     'common.done': 'Finish',
  //   },
  //   de: {
  //     'libraries.ly.img.templates.label': 'Vorlagen',
  //     'libraries.ly.img.image.label': 'Fotos',
  //     'component.fileOperation.exportImage': 'Herunterladen',
  //     'common.done': 'Fertig',
  //   }
  // });

  setupPageTitles(cesdk);
}

/**
 * Show the default page and spread titles in the editor language, such as "Seite 1" in German.
 *
 * The engine shows these settings for a page that keeps its default title template. The scene does not save
 * them, so it keeps the English default and shows in the language of the editor that opens it next.
 *
 * @param cesdk - The CreativeEditorSDK instance to configure
 */
export function setupPageTitles(cesdk: CreativeEditorSDK): void {
  const showPageTitles = () => {
    cesdk.engine.editor.setSetting(
      'page/title/defaultTemplate',
      cesdk.i18n.translate('input.page.titleTemplate', {
        interpolation: { skipOnVariables: true },
        number: '{{ubq.page_index}}',
        separator: '{{ubq.separator}}',
        name: '{{ubq.name}}'
      })
    );
    cesdk.engine.editor.setSetting(
      'page/title/defaultTemplateWithPageSlices',
      cesdk.i18n.translate('input.page.spreadTitleTemplate', {
        interpolation: { skipOnVariables: true },
        number: '{{ubq.page_with_page_slices_index}}'
      })
    );
  };
  showPageTitles();
  const stopFollowingTheLocale = cesdk.i18n.onLocaleChange(showPageTitles);
  // The next configuration sets the titles itself, so a reset ends this one.
  const stopOnReset = cesdk.onReset(() => {
    stopFollowingTheLocale();
    stopOnReset();
  });
}
