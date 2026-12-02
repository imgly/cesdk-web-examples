import type { EditorPlugin, EditorPluginContext } from '@cesdk/cesdk-js';
import { SandboxError } from '@cesdk/engine';
import { DesignEditorConfig } from './design-editor/plugin';
import packageJson from './package.json';

/**
 * CE.SDK Plugin: Run Scripts in a Sandbox
 *
 * Demonstrates running JavaScript against the engine in an isolated runtime:
 * - Running a one-off script and reading its result
 * - Compiling a module and calling its exports
 * - Giving a script a function the application implements
 * - Restricting which engine methods a script can reach
 * - Stopping a script that uses too much CPU
 * - Finding and releasing running sandboxes
 */
class Example implements EditorPlugin {
  name = packageJson.name;

  version = packageJson.version;

  async initialize({ cesdk }: EditorPluginContext): Promise<void> {
    if (!cesdk) {
      throw new Error('CE.SDK instance is required for this plugin');
    }

    await cesdk.addPlugin(new DesignEditorConfig());
    await cesdk.actions.run('scene.create', {
      page: { width: 800, height: 400, unit: 'Pixel' }
    });

    const engine = cesdk.engine;
    const page = engine.block.findByType('page')[0];

    // Two grey shapes for the scripts to paint
    for (let i = 0; i < 2; i++) {
      const shape = engine.block.create('graphic');
      engine.block.setShape(shape, engine.block.createShape('rect'));
      const fill = engine.block.createFill('color');
      engine.block.setColor(fill, 'fill/color/value', {
        r: 0.8,
        g: 0.8,
        b: 0.8,
        a: 1
      });
      engine.block.setFill(shape, fill);
      engine.block.setWidth(shape, 300);
      engine.block.setHeight(shape, 300);
      engine.block.setPositionX(shape, 50 + i * 400);
      engine.block.setPositionY(shape, 50);
      engine.block.appendChild(page, shape);
    }

    // A one-off script: `engine` inside the sandbox is a separate object
    // that reaches the same scene. The return value arrives as a string.
    const count = await engine.sandbox.run(`
      const [page] = engine.block.findByType('page');
      return engine.block.getChildren(page).length;
    `);
    console.log('Blocks on the page:', count);

    // Compile once, then call the exports as often as needed
    const painter = engine.sandbox
      .compile(`import { colorAt } from 'app/palette';
      export const label = 'Painted by a script';
      export function paint(id, index) {
        const fill = engine.block.getFill(id);
        engine.block.setColor(fill, 'fill/color/value', colorAt(index));
        engine.block.setName(id, 'Shape ' + (index + 1));
        return engine.block.getName(id);
      }
      export function canDestroy() {
        return typeof engine.block.destroy === 'function';
      }
    `);

    // A function the application implements, imported by the script
    const palette = [
      { r: 0.24, g: 0.42, b: 0.93, a: 1 },
      { r: 0.96, g: 0.55, b: 0.2, a: 1 }
    ];
    const modules = {
      'app/palette': {
        functions: {
          colorAt: (index: unknown) => palette[Number(index) % palette.length]
        }
      }
    };

    // Allow the block group and the palette, but remove `destroy`
    const sandbox = engine.sandbox.start(painter, {
      modules,
      policy: {
        allow: ['imgly.engine.block.*', 'app/palette.*'],
        deny: ['imgly.engine.block.destroy']
      }
    });
    await sandbox.settled;

    engine.block.getChildren(page).forEach((id, index) => {
      console.log('Painted:', sandbox.call('paint', id, index));
    });
    console.log('Label:', sandbox.read('label'));
    console.log('Exports:', sandbox.listExports());
    console.log('Script can destroy blocks:', sandbox.call('canDestroy'));

    // A script that never ends is stopped by its CPU budget
    try {
      await engine.sandbox.run('for (;;) {}', { limits: { tickBudgetMs: 50 } });
    } catch (error) {
      if (error instanceof SandboxError) {
        console.log('Stopped with code:', error.code);
      }
    }

    // An engine error inside a script keeps its catalog code
    try {
      await engine.sandbox.run('engine.block.getType(999999);');
    } catch (error) {
      if (error instanceof SandboxError) {
        console.log('Engine error:', error.code, '-', error.message);
      }
    }

    console.log('Running sandboxes:', engine.sandbox.list().length);
    engine.sandbox.disposeAll();
    console.log('After disposeAll:', engine.sandbox.list().length);
  }
}

export default Example;
