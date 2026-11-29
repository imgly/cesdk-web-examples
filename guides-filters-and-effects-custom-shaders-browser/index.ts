import CreativeEditorSDK from '@cesdk/cesdk-js';
import Example from './showcase-browser';

declare global {
  interface Window {
    cesdk?: CreativeEditorSDK;
  }
}

const cesdk = await CreativeEditorSDK.create('#cesdk_container', {
  userId: 'guides-user',
});
window.cesdk = cesdk;
await cesdk.addPlugin(new Example());
