import type {
  AssetStylePreset,
  DesignBlockId,
  EditorPlugin,
  EditorPluginContext,
  RGBAColor,
  Typeface
} from '@cesdk/cesdk-js';
import { isEngineError } from '@cesdk/cesdk-js';

import {
  BlurAssetSource,
  CaptionPresetsAssetSource,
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
import { VideoEditorConfig } from './video-editor/plugin';
import packageJson from './package.json';

/**
 * CE.SDK Plugin: Highlight Spoken Words in Captions Guide
 *
 * Demonstrates word highlights on captions:
 * - Word times from a WebVTT file and from a transcript
 * - Karaoke, Pop and box highlights built from text animators that select by word time
 * - A per-word In animation that follows the word times
 * - The Pop highlight as your own style preset in the caption presets panel
 * - Word times through a text edit, and the errors of the calls
 * - Splitting, merging and trimming captions with their word times
 */
class Example implements EditorPlugin {
  name = packageJson.name;

  version = packageJson.version;

  async initialize({ cesdk }: EditorPluginContext): Promise<void> {
    if (!cesdk) {
      throw new Error('CE.SDK instance is required for this plugin');
    }

    await cesdk.addPlugin(new VideoEditorConfig());

    // Add asset source plugins
    await cesdk.addPlugin(new BlurAssetSource());
    await cesdk.addPlugin(new CaptionPresetsAssetSource());
    await cesdk.addPlugin(new ImageColorsAssetSource());
    await cesdk.addPlugin(new ColorPaletteAssetSource());
    await cesdk.addPlugin(new CropPresetsAssetSource());
    await cesdk.addPlugin(
      new UploadAssetSources({
        include: [
          'ly.img.image.upload',
          'ly.img.video.upload',
          'ly.img.audio.upload'
        ]
      })
    );
    await cesdk.addPlugin(
      new DemoAssetSources({
        include: [
          'ly.img.templates.video.*',
          'ly.img.image.*',
          'ly.img.audio.*',
          'ly.img.video.*'
        ]
      })
    );
    await cesdk.addPlugin(new EffectsAssetSource());
    await cesdk.addPlugin(new FiltersAssetSource());
    await cesdk.addPlugin(
      new PagePresetsAssetSource({
        include: [
          'ly.img.page.presets.instagram.*',
          'ly.img.page.presets.facebook.*',
          'ly.img.page.presets.x.*',
          'ly.img.page.presets.linkedin.*',
          'ly.img.page.presets.pinterest.*',
          'ly.img.page.presets.tiktok.*',
          'ly.img.page.presets.youtube.*',
          'ly.img.page.presets.video.*'
        ]
      })
    );
    await cesdk.addPlugin(new StickerAssetSource());
    await cesdk.addPlugin(new TextAssetSource());
    await cesdk.addPlugin(new TextComponentAssetSource());
    await cesdk.addPlugin(new TypefaceAssetSource());
    await cesdk.addPlugin(new VectorShapeAssetSource());

    await cesdk.actions.run('scene.create', {
      layout: 'DepthStack',
      page: { width: 1920, height: 1080, unit: 'Pixel' }
    });

    const engine = cesdk.engine;
    const page = engine.block.findByType('page')[0]!;
    engine.block.setDuration(page, 15);

    const captionTrack = engine.block.create('captionTrack');
    engine.block.appendChild(page, captionTrack);

    // An inline timestamp before each word gives the word its time
    const vtt = [
      'WEBVTT',
      '',
      '00:00:00.000 --> 00:00:03.000',
      'Every <00:00:00.500>word <00:00:01.000>lights <00:00:01.600>up',
      '',
      '00:00:03.000 --> 00:00:06.000',
      'Spoken <00:00:03.600>words <00:00:04.300>fill <00:00:05.000>in',
      '',
      '00:00:06.000 --> 00:00:09.000',
      'The <00:00:06.400>spoken <00:00:07.000>word <00:00:07.600>grows',
      '',
      '00:00:09.000 --> 00:00:12.000',
      'Words <00:00:09.500>appear <00:00:10.200>as <00:00:10.600>spoken',
      ''
    ].join('\n');

    const importedCaptions = await engine.block.createCaptionsFromURI(
      `data:text/vtt,${encodeURIComponent(vtt)}`
    );
    for (const caption of importedCaptions) {
      engine.block.appendChild(captionTrack, caption);
    }

    // The word times count from the start of each caption
    const spokenText = engine.block.getString(
      importedCaptions[1],
      'caption/text'
    );
    for (const { from, to, start } of engine.block.getTextTimings(
      importedCaptions[1]
    )) {
      console.log(spokenText.slice(from, to), start);
    }
    // Spoken 0, words 0.6, fill 1.3, in 2

    // A transcript gives each word its time in the media
    const transcript = [
      { word: 'The', time: 12 },
      { word: 'spotlight', time: 12.25 },
      { word: 'follows', time: 13 },
      { word: 'the', time: 13.5 },
      { word: 'speach', time: 13.75 }
    ];

    const transcriptCaption = engine.block.create('caption');
    engine.block.setTimeOffset(transcriptCaption, 12);
    engine.block.setDuration(transcriptCaption, 3);
    engine.block.setString(
      transcriptCaption,
      'caption/text',
      transcript.map(({ word }) => word).join(' ')
    );

    // One range per word, with its start counted from the caption's start
    const offset = engine.block.getTimeOffset(transcriptCaption);
    let wordStart = 0;
    const timings = transcript.map(({ word, time }) => {
      const timing = {
        from: wordStart,
        to: wordStart + word.length,
        start: time - offset
      };
      wordStart += word.length + 1;
      return timing;
    });
    engine.block.setTextTimings(transcriptCaption, timings);
    engine.block.appendChild(captionTrack, transcriptCaption);

    // Captions share their place and look, so set them on one caption
    const captions = [...importedCaptions, transcriptCaption];
    const [firstCaption] = captions;
    engine.block.setPositionXMode(firstCaption, 'Percent');
    engine.block.setPositionYMode(firstCaption, 'Percent');
    engine.block.setWidthMode(firstCaption, 'Percent');
    engine.block.setHeightMode(firstCaption, 'Percent');
    engine.block.setPositionX(firstCaption, 0.05);
    engine.block.setPositionY(firstCaption, 0.7);
    engine.block.setWidth(firstCaption, 0.9);
    engine.block.setHeight(firstCaption, 0.2);
    engine.block.setFloat(firstCaption, 'caption/fontSize', 20);
    engine.block.setColor(firstCaption, 'fill/solid/color', {
      r: 1,
      g: 1,
      b: 1,
      a: 1
    });
    engine.block.setBool(firstCaption, 'backgroundColor/enabled', true);
    engine.block.setColor(firstCaption, 'backgroundColor/color', {
      r: 0,
      g: 0,
      b: 0,
      a: 0.7
    });

    // Create an animator that styles the words in one timing state
    const addHighlight = (
      caption: DesignBlockId,
      state: 'Past' | 'Current' | 'Future',
      look: Record<string, boolean | number | RGBAColor>
    ) => {
      const animator = engine.block.createTextAnimator();
      engine.block.setEnum(animator, 'text_animator/selectorTiming', state);
      // Engines before 1.87 read only the range, and a range after the text keeps them from highlighting all of it
      engine.block.setFloat(animator, 'text_animator/selectorStart', 2);
      engine.block.setFloat(animator, 'text_animator/selectorEnd', 2);
      for (const [name, value] of Object.entries(look)) {
        const property = `text_animator/${name}`;
        if (typeof value === 'boolean') {
          engine.block.setBool(animator, property, value);
        } else if (typeof value === 'number') {
          engine.block.setFloat(animator, property, value);
        } else {
          engine.block.setColor(animator, property, value);
        }
      }
      engine.block.appendTextAnimator(caption, animator);
    };

    // Karaoke: the spoken word and the words before it turn yellow
    const yellow = { r: 1, g: 0.83, b: 0, a: 1 };
    const fillYellow = { fillColorEnabled: true, fillColor: yellow };
    const karaokeCaptions = importedCaptions.slice(0, 3);
    for (const caption of karaokeCaptions) {
      addHighlight(caption, 'Past', fillYellow);
      addHighlight(caption, 'Current', fillYellow);
    }

    // Pop: each word pops in when it is spoken, and the spoken word is yellow
    const popCaption = importedCaptions[3];
    addHighlight(popCaption, 'Current', fillYellow);
    const pop = engine.block.createAnimation('pop');
    engine.block.setInAnimation(popCaption, pop);
    engine.block.setEnum(pop, 'textAnimationWritingStyle', 'Word');
    // true is the default: each word starts at its word time, not at an even share of the animation
    engine.block.setBool(pop, 'textAnimationFollowTextTimings', true);

    // Box: a yellow box behind the spoken word, with dark text on it
    const dark = { r: 0.1, g: 0.1, b: 0.1, a: 1 };
    addHighlight(transcriptCaption, 'Current', {
      backgroundColorEnabled: true,
      backgroundColor: yellow,
      fillColorEnabled: true,
      fillColor: dark
    });
    // The box takes the background padding and corner radius of the caption
    for (const side of ['left', 'right'] as const) {
      engine.block.setFloat(
        transcriptCaption,
        `caption/backgroundPadding/${side}`,
        6
      );
    }
    engine.block.setFloat(
      transcriptCaption,
      'caption/backgroundCornerRadius',
      6
    );

    // The Pop highlight as a style preset for every caption of a track
    const popPreset: AssetStylePreset = {
      blockType: '//ly.img.ubq/caption',
      // Only add the highlight, and keep the rest of the captions' look
      mode: 'merge',
      textAnimators: [
        {
          properties: {
            'text_animator/selectorTiming': 'Current',
            'text_animator/fillColorEnabled': true,
            'text_animator/fillColor': yellow,
            // A range after the text, for engines before 1.87
            'text_animator/selectorStart': 2,
            'text_animator/selectorEnd': 2
          }
        }
      ],
      inAnimation: {
        type: '//ly.img.ubq/animation/pop',
        properties: { textWritingStyle: 'Word', followTextTimings: true }
      }
    };

    // Offer the Pop preset in the caption presets panel of the editor
    engine.asset.addAssetToSource('ly.img.caption.presets', {
      id: 'my-pop-highlight',
      label: { en: 'Pop Highlight' },
      meta: {
        thumbUri:
          '{{base_url}}/ly.img.caption.presets/thumbnails/background.png'
      },
      groups: ['caption'],
      payload: { stylePreset: popPreset }
    });

    // A word replaced by one other word keeps its time
    const misspelled = engine.block
      .getString(transcriptCaption, 'caption/text')
      .indexOf('speach');
    engine.block.replaceText(
      transcriptCaption,
      'speech',
      misspelled,
      misspelled + 'speach'.length
    );
    const lastTiming = engine.block.getTextTimings(transcriptCaption)[4];
    console.log(lastTiming); // { from: 26, to: 32, start: 1.75 }

    // A corrected transcript rewrites the whole text of the second caption
    const correctedWords = [
      { word: 'Spoken', start: 0 },
      { word: 'words', start: 0.6 },
      { word: 'light', start: 1.3 },
      { word: 'up', start: 1.7 },
      { word: 'the', start: 2.1 },
      { word: 'screen', start: 2.4 }
    ];
    const rewritten = importedCaptions[1];
    engine.block.setString(
      rewritten,
      'caption/text',
      correctedWords.map(({ word }) => word).join(' ')
    );
    // The engine does not time new words, so set the times of all words again
    let correctedStart = 0;
    engine.block.setTextTimings(
      rewritten,
      correctedWords.map(({ word, start }) => {
        const timing = {
          from: correctedStart,
          to: correctedStart + word.length,
          start
        };
        correctedStart += word.length + 1;
        return timing;
      })
    );
    console.log(engine.block.getTextTimings(rewritten).length); // 6

    try {
      // "The spotlight" and "spotlight follows" share "spotlight"
      engine.block.setTextTimings(transcriptCaption, [
        { from: 0, to: 13, start: 0 },
        { from: 4, to: 21, start: 0.25 }
      ]);
    } catch (error) {
      if (isEngineError(error)) {
        console.log(error.code); // 'BLOCK.TEXT_TIMINGS_OVERLAP'
      }
    }
    // A rejected call keeps the word times
    console.log(engine.block.getTextTimings(transcriptCaption).length); // 5
    try {
      // The first caption of the track has no caption before it
      engine.block.mergeCaptionWithPrevious(firstCaption);
    } catch (error) {
      if (isEngineError(error)) {
        console.log(error.code); // 'BLOCK.CAPTION_NO_PREVIOUS'
      }
    }

    // Split the text before "follows": the first part ends when "follows" starts
    const second = engine.block.splitCaption(
      transcriptCaption,
      engine.block
        .getString(transcriptCaption, 'caption/text')
        .indexOf('follows')
    );
    console.log(engine.block.getDuration(transcriptCaption)); // 1
    console.log(engine.block.getString(second, 'caption/text')); // 'follows the speech'

    // Merge the second part back, with one space between the texts
    const { caption: merged, textIndex } =
      engine.block.mergeCaptionWithPrevious(second);
    console.log(merged === transcriptCaption, textIndex); // true 14

    // Split at 1.6 s: the text is cut before "speech", the first word that starts later
    const last = engine.block.splitCaptionAtTime(transcriptCaption, 1.6);
    console.log(engine.block.getString(last, 'caption/text')); // 'speech'

    // Trim the start of the last part and keep its end and the time of its word
    engine.block.setCaptionStart(last, 13.7);
    console.log(engine.block.getTimeOffset(last)); // 13.7
    console.log(engine.block.getTextTimings(last)[0].start); // about 0.05

    // Make "lights" in the first caption bigger, orange and bold
    const keyword = 'lights';
    const keywordFrom = engine.block
      .getString(firstCaption, 'caption/text')
      .indexOf(keyword);
    const keywordTo = keywordFrom + keyword.length;
    engine.block.setTextFontSize(firstCaption, 28, {
      from: keywordFrom,
      to: keywordTo
    });
    engine.block.setTextColor(
      firstCaption,
      { r: 1, g: 0.45, b: 0, a: 1 },
      keywordFrom,
      keywordTo
    );
    const robotoBold: Typeface = {
      name: 'Roboto',
      fonts: [
        {
          uri: 'https://cdn.img.ly/assets/v2/ly.img.typeface/fonts/Roboto/Roboto-Bold.ttf',
          subFamily: 'Bold',
          weight: 'bold',
          style: 'normal'
        }
      ]
    };
    engine.block.setTypeface(firstCaption, robotoBold, keywordFrom, keywordTo);

    // An outline is a stroke, and it applies to every caption of the track
    engine.block.setStrokeEnabled(firstCaption, true);
    engine.block.setStrokeWidth(firstCaption, 2);
    engine.block.setStrokeColor(firstCaption, { r: 0, g: 0, b: 0, a: 1 });

    // Show the transcript caption while "follows" is spoken
    engine.block.setPlaybackTime(page, 13.2);
  }
}

export default Example;
