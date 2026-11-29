import CreativeEngine, { SandboxError } from '@cesdk/node';
import { config } from 'dotenv';

// Load environment variables
config();

/**
 * CE.SDK Server Guide: Run Scripts in a Sandbox
 *
 * Demonstrates running JavaScript against the engine in an isolated runtime:
 * - Running a one-off script and reading its result
 * - Compiling a module and calling its exports
 * - Restricting which engine methods a script can reach
 * - Stopping a script that uses too much CPU
 * - Giving a script a function the application implements
 * - Finding and releasing running sandboxes
 */

const engine = await CreativeEngine.init({
  // license: process.env.CESDK_LICENSE, // Optional (trial mode available)
});

try {
  // The scene the scripts edit: one page with two graphic blocks
  engine.scene.create('VerticalStack');
  const page = engine.block.create('page');
  engine.block.appendChild(engine.scene.get()!, page);
  for (let i = 0; i < 2; i++) {
    const graphic = engine.block.create('graphic');
    engine.block.setShape(graphic, engine.block.createShape('rect'));
    engine.block.setFill(graphic, engine.block.createFill('color'));
    engine.block.appendChild(page, graphic);
  }

  // A one-off script: `engine` inside the sandbox is a separate object
  // that reaches the same scene. The return value arrives as a string.
  const count = await engine.sandbox.run(`
    const [page] = engine.block.findByType('page');
    return engine.block.getChildren(page).length;
  `);
  console.log('Blocks on the page:', count);

  // Compile once, then call the exports as often as needed
  const renamer = engine.sandbox.compile(`
    export const label = 'Renamed by a script';
    export function rename(id, index) {
      const name = 'Shape ' + (index + 1);
      engine.block.setName(id, name);
      return name;
    }
    export function canDestroy() {
      return typeof engine.block.destroy === 'function';
    }
  `);

  // Allow the block group, but remove `destroy` from it
  const sandbox = engine.sandbox.start(renamer, {
    policy: {
      allow: ['imgly.engine.block.*'],
      deny: ['imgly.engine.block.destroy']
    }
  });
  await sandbox.settled;

  const children = engine.block.getChildren(page);
  children.forEach((id, index) => {
    console.log('New name:', sandbox.call('rename', id, index));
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

  // A function the application implements. The policy must name it,
  // because host functions are denied by default.
  const greeter = engine.sandbox.compile(`import { greet } from 'app/greeting';
    export function welcome(name) { return greet(name); }
  `);
  const greeting = engine.sandbox.start(greeter, {
    modules: {
      'app/greeting': {
        functions: { greet: (name) => `Hello, ${String(name)}` }
      }
    },
    policy: { allow: ['app/greeting.*'] }
  });
  await greeting.settled;
  console.log(greeting.call('welcome', 'designer'));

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
} finally {
  engine.dispose();
}
