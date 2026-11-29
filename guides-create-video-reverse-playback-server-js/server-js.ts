import CreativeEngine from '@cesdk/node';
import { config } from 'dotenv';
import { writeFileSync, mkdirSync, existsSync } from 'fs';

config(); // Load .env file

/**
 * CE.SDK Server Guide: Play Video and Audio in Reverse
 *
 * Demonstrates reverse playback in headless mode:
 * - Checking which blocks support `playback/reversed`
 * - Reversing a trimmed video clip
 * - Combining reverse with speed and looping
 * - Splitting a reversed clip
 * - Reversing an audio clip
 * - Saving and loading a scene with reversed clips
 */
async function reversePlaybackExample() {
  const engine = await CreativeEngine.init({
    // license: process.env.CESDK_LICENSE,
  });

  try {
    engine.scene.create('DepthStack', {
      page: { size: { width: 1920, height: 1080 } }
    });
    const page = engine.block.findByType('page')[0]!;

    // The clips play one after another in a track
    const track = engine.block.create('track');
    engine.block.appendChild(page, track);

    const videoUri = 'https://img.ly/static/ubq_video_samples/bbb.mp4';

    // A reversed clip starts at its trim end, so each clip gets a trim and a
    // duration that matches the trim length
    const addTrimmedClip = async (trimOffset: number, trimLength: number) => {
      const block = await engine.block.addVideo(videoUri, 1920, 1080);
      engine.block.appendChild(track, block);
      const fill = engine.block.getFill(block)!;
      await engine.block.forceLoadAVResource(fill);
      engine.block.setTrimOffset(fill, trimOffset);
      engine.block.setTrimLength(fill, trimLength);
      engine.block.setDuration(block, trimLength);
      return { block, fill };
    };

    const firstClip = await addTrimmedClip(2, 5);

    // The property lives on the video fill, not on the graphic block
    const fillSupportsReverse = engine.block
      .findAllProperties(firstClip.fill)
      .includes('playback/reversed');
    const blockSupportsReverse = engine.block
      .findAllProperties(firstClip.block)
      .includes('playback/reversed');
    console.log('Video fill supports reverse:', fillSupportsReverse);
    console.log('Graphic block supports reverse:', blockSupportsReverse);

    // Play the trimmed range from its end to its start
    engine.block.setBool(firstClip.fill, 'playback/reversed', true);
    const isReversed = engine.block.getBool(
      firstClip.fill,
      'playback/reversed'
    );
    console.log('First clip reversed:', isReversed);

    const fastClip = await addTrimmedClip(2, 5);
    engine.block.setBool(fastClip.fill, 'playback/reversed', true);

    // Speed stays positive and shortens the reversed clip as it does a forward one
    engine.block.setPlaybackSpeed(fastClip.fill, 2.0);
    console.log(
      'Reversed clip at 2x, duration:',
      engine.block.getDuration(fastClip.block)
    );

    const loopingClip = await addTrimmedClip(1, 2);
    engine.block.setLooping(loopingClip.fill, true);
    engine.block.setBool(loopingClip.fill, 'playback/reversed', true);

    // Three trim lengths play the reversed range three times
    engine.block.setDuration(loopingClip.block, 6);

    const splitClip = await addTrimmedClip(0, 6);
    engine.block.setBool(splitClip.fill, 'playback/reversed', true);

    const secondHalf = engine.block.split(splitClip.block, 2, {
      selectNewBlock: false
    });
    const secondHalfFill = engine.block.getFill(secondHalf)!;

    // The first half shows the later part of the source, so its offset is larger
    console.log(
      'First half trim offset:',
      engine.block.getTrimOffset(splitClip.fill)
    );
    console.log(
      'Second half trim offset:',
      engine.block.getTrimOffset(secondHalfFill)
    );
    console.log(
      'Second half reversed:',
      engine.block.getBool(secondHalfFill, 'playback/reversed')
    );

    // Fit the page to the clips
    const trackDuration = engine.block
      .getChildren(track)
      .reduce((sum, clip) => sum + engine.block.getDuration(clip), 0);
    engine.block.setDuration(page, trackDuration);

    const audioUri =
      'https://cdn.img.ly/assets/demo/v3/ly.img.audio/audios/dance_harder.m4a';
    const audioBlock = engine.block.create('audio');
    engine.block.appendChild(page, audioBlock);
    engine.block.setString(audioBlock, 'audio/fileURI', audioUri);
    await engine.block.forceLoadAVResource(audioBlock);

    // Trim the audio to the length of the page, then reverse it
    const audioLength = Math.min(
      engine.block.getAVResourceTotalDuration(audioBlock),
      trackDuration
    );
    engine.block.setTrimOffset(audioBlock, 0);
    engine.block.setTrimLength(audioBlock, audioLength);
    engine.block.setDuration(audioBlock, audioLength);
    engine.block.setBool(audioBlock, 'playback/reversed', true);

    // The saved scene keeps the direction of each clip
    const sceneString = await engine.scene.saveToString();
    if (!existsSync('./output')) {
      mkdirSync('./output', { recursive: true });
    }
    writeFileSync('./output/reverse-playback.scene', sceneString);

    await engine.scene.loadFromString(sceneString);
    const reversedCount = [
      ...engine.block.findByType('fill/video'),
      ...engine.block.findByType('audio')
    ].filter((block) =>
      engine.block.getBool(block, 'playback/reversed')
    ).length;
    console.log('Reversed clips after loading:', reversedCount);

  } finally {
    engine.dispose();
  }
}

reversePlaybackExample().catch(console.error);
