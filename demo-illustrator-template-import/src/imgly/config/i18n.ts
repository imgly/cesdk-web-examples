/**
 * Internationalization Configuration - Customize Labels and Translations
 *
 * @see https://img.ly/docs/cesdk/js/user-interface/localization-508e20/
 */

import type CreativeEditorSDK from '@cesdk/cesdk-js';

/**
 * Configure translations for the advanced editor.
 *
 * @param cesdk - The CreativeEditorSDK instance to configure
 */
export function setupTranslations(cesdk: CreativeEditorSDK): void {
  void cesdk;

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
