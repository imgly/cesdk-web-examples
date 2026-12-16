import CreativeEditorSDK from '@cesdk/cesdk-js';
import Example from './browser';

// Enable only the formats this editor needs: TIFF and JPEG XL in, AVIF out.
// Leave `traits` out to enable every trait except HEIC; pass [] for none.
const config = {
  // license: (import.meta as any).env?.VITE_CESDK_LICENSE,
  userId: 'guides-user',
  traits: [
    'image_tiff_decode',
    'image_jxl_decode',
    'image_avif_encode'
  ] as const
};

CreativeEditorSDK.create('#cesdk_container', config)
  .then(async (cesdk) => {
    // Required: Expose cesdk to window for hero screenshot generation
    // The scripts/capture-hero.mjs script relies on window.cesdk to set themes
    (window as any).cesdk = cesdk;

    await cesdk.addPlugin(new Example());
  })
  .catch((error) => {
    console.error('Failed to initialize CE.SDK:', error);
  });
