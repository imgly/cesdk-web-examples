import CreativeEngine from '@cesdk/node';
import { createServer, type IncomingMessage } from 'node:http';

const port = Number(process.env.PORT ?? 8080);
const templateURL =
  process.env.TEMPLATE_URL ??
  'https://cdn.img.ly/assets/demo/v3/ly.img.template/templates/cesdk_postcard_1.scene';

// One engine per process. Each request loads its own scene into it.
const engine = await CreativeEngine.init({
  license: process.env.CESDK_LICENSE
});

// A container can start before its network is ready, so retry the download.
const typefacesURL = `https://cdn.img.ly/packages/imgly/cesdk-engine/${CreativeEngine.version}/assets/ly.img.typeface/content.json`;
for (let attempt = 1; ; attempt++) {
  try {
    await engine.asset.addLocalAssetSourceFromJSONURI(typefacesURL);
    break;
  } catch (error) {
    if (attempt === 5) throw error;
    await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
  }
}

// The engine runs one call at a time, so requests wait for the previous render.
let queue: Promise<unknown> = Promise.resolve();
function enqueue<T>(job: () => Promise<T>): Promise<T> {
  const result = queue.then(job);
  queue = result.catch(() => undefined);
  return result;
}

async function render(text: string | undefined): Promise<Buffer> {
  await engine.scene.load(templateURL);
  const page = engine.block.findByType('page')[0];
  if (text) {
    const textBlock = engine.block.findByType('text')[0];
    if (textBlock) engine.block.replaceText(textBlock, text);
  }
  const blob = await engine.block.export(page, { mimeType: 'image/png' });
  return Buffer.from(await blob.arrayBuffer());
}

// Returns the text to render, or `null` when the body is not valid.
async function readText(
  request: IncomingMessage
): Promise<string | undefined | null> {
  const chunks: Buffer[] = [];
  for await (const chunk of request) chunks.push(chunk as Buffer);
  const body = Buffer.concat(chunks).toString('utf8');
  if (!body) return undefined;
  try {
    const { text } = JSON.parse(body) ?? {};
    return text === undefined || typeof text === 'string' ? text : null;
  } catch {
    return null;
  }
}

const server = createServer(async (request, response) => {
  if (request.method === 'GET' && request.url === '/healthz') {
    response.writeHead(200, { 'Content-Type': 'text/plain' }).end('ok');
    return;
  }
  if (request.method === 'POST' && request.url === '/render') {
    try {
      const text = await readText(request);
      if (text === null) {
        response
          .writeHead(400, { 'Content-Type': 'text/plain' })
          .end('expected a JSON body like {"text":"Hello"}');
        return;
      }
      const png = await enqueue(() => render(text));
      response.writeHead(200, { 'Content-Type': 'image/png' }).end(png);
    } catch (error) {
      console.error(error);
      response
        .writeHead(500, { 'Content-Type': 'text/plain' })
        .end('render failed');
    }
    return;
  }
  response.writeHead(404).end();
});

server.listen(port, () => console.log(`Listening on port ${port}`));

// Cloud platforms send SIGTERM before they stop a container.
process.on('SIGTERM', () => {
  server.close(() => {
    engine.dispose();
    process.exit(0);
  });
});
