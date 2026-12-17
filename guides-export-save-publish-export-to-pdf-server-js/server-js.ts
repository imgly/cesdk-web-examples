import CreativeEngine from '@cesdk/node';
import { config } from 'dotenv';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { createInterface } from 'readline';

config();

// Helper function to prompt for user input
function prompt(question: string): Promise<string> {
  const rl = createInterface({
    input: process.stdin,
    output: process.stdout
  });

  return new Promise((resolve) => {
    rl.question(question, (answer) => {
      rl.close();
      resolve(answer);
    });
  });
}

// Display export options menu
console.log('=== PDF Export Options ===\n');
console.log('1. Default PDF');
console.log('2. High Compatibility PDF');
console.log('3. PDF with Underlayer');
console.log('4. A4 @ 300 DPI PDF');
console.log('5. Tagged PDF');
console.log('6. PDF at a Cover Time');
console.log('7. All formats\n');

const choice = (await prompt('Select export option (1-7): ')) || '7';

console.log('\n⏳ Initializing engine...');

const engine = await CreativeEngine.init({
});

try {
  // The template's text uses fonts from IMG.LY's typeface library
  await engine.asset.addLocalAssetSourceFromJSONURI(
    `https://cdn.img.ly/packages/imgly/cesdk-engine/${CreativeEngine.version}/assets/ly.img.typeface/content.json`
  );

  await engine.scene.load(
    'https://cdn.img.ly/assets/demo/v3/ly.img.template/templates/cesdk_postcard_1.scene'
  );

  // Get the scene block for PDF export (includes all pages)
  const scene = engine.scene.get();
  if (!scene) throw new Error('No scene found');

  const outputDir = './output';
  if (!existsSync(outputDir)) {
    mkdirSync(outputDir, { recursive: true });
  }

  console.log('⏳ Exporting...\n');

  // Report per-page progress as the PDF is written. The callback runs once per
  // page; only PDF exports invoke it. On the server this is a natural place to
  // update a job status or log line for long multi-page exports.
  const onProgress = (exportedPages: number, totalPages: number) => {
    console.log(`  Exported ${exportedPages} of ${totalPages} pages`);
  };

  if (choice === '1' || choice === '7') {
    // Export scene as PDF (includes all pages)
    const blob = await engine.block.export(scene, {
      mimeType: 'application/pdf',
      onProgress
    });
    const buffer = Buffer.from(await blob.arrayBuffer());
    writeFileSync(`${outputDir}/design.pdf`, buffer);
    console.log(
      `✓ Default PDF: ${outputDir}/design.pdf (${(blob.size / 1024).toFixed(
        1
      )} KB)`
    );
  }

  if (choice === '2' || choice === '7') {
    // Enable high compatibility mode for consistent rendering across PDF viewers
    const blob = await engine.block.export(scene, {
      mimeType: 'application/pdf',
      exportPdfWithHighCompatibility: true,
      onProgress
    });
    const buffer = Buffer.from(await blob.arrayBuffer());
    writeFileSync(`${outputDir}/design-high-compatibility.pdf`, buffer);
    console.log(
      `✓ High Compatibility PDF: ${outputDir}/design-high-compatibility.pdf (${(
        blob.size / 1024
      ).toFixed(1)} KB)`
    );
  }

  if (choice === '3' || choice === '7') {
    engine.editor.setSpotColorRGB('RDG_WHITE', 0.8, 0.8, 0.8);

    // Export with underlayer for special media printing
    const blob = await engine.block.export(scene, {
      mimeType: 'application/pdf',
      exportPdfWithHighCompatibility: true,
      exportPdfWithUnderlayer: true,
      underlayerSpotColorName: 'RDG_WHITE',
      underlayerOffset: -2.0,
      onProgress
    });
    const buffer = Buffer.from(await blob.arrayBuffer());
    writeFileSync(`${outputDir}/design-with-underlayer.pdf`, buffer);
    console.log(
      `✓ PDF with Underlayer: ${outputDir}/design-with-underlayer.pdf (${(
        blob.size / 1024
      ).toFixed(1)} KB)`
    );
  }

  if (choice === '4' || choice === '7') {
    // Export with specific dimensions for print output
    const blob = await engine.block.export(scene, {
      mimeType: 'application/pdf',
      targetWidth: 2480,
      targetHeight: 3508,
      onProgress
    });
    const buffer = Buffer.from(await blob.arrayBuffer());
    writeFileSync(`${outputDir}/design-a4.pdf`, buffer);
    console.log(
      `✓ A4 PDF: ${outputDir}/design-a4.pdf (${(blob.size / 1024).toFixed(
        1
      )} KB)`
    );
  }

  if (choice === '5' || choice === '7') {
    // Write a structure tree that gives screen readers the reading order
    const blob = await engine.block.export(scene, {
      mimeType: 'application/pdf',
      exportPdfWithTags: true,
      onProgress
    });
    const buffer = Buffer.from(await blob.arrayBuffer());
    writeFileSync(`${outputDir}/design-tagged.pdf`, buffer);
    console.log(
      `✓ Tagged PDF: ${outputDir}/design-tagged.pdf (${(
        blob.size / 1024
      ).toFixed(1)} KB)`
    );
  }

  if (choice === '6' || choice === '7') {
    // Show each page at 2 seconds, whatever its playback time is.
    // The scene keeps the cover times, so later exports use them too.
    for (const page of engine.block.findByType('page')) {
      engine.block.setDouble(page, 'playback/coverTime', 2);
      engine.block.setBool(page, 'playback/coverTimeEnabled', true);
    }
    const blob = await engine.block.export(scene, {
      mimeType: 'application/pdf',
      onProgress
    });
    const buffer = Buffer.from(await blob.arrayBuffer());
    writeFileSync(`${outputDir}/design-cover-time.pdf`, buffer);
    console.log(
      `✓ Cover Time PDF: ${outputDir}/design-cover-time.pdf (${(
        blob.size / 1024
      ).toFixed(1)} KB)`
    );
  }

  console.log('\n✓ Export completed');
} finally {
  engine.dispose();
}
