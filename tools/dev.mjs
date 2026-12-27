// Development only. Serve a single private house over loopback, with mock HA.
import { promisify } from 'node:util';
import { execFile } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { resolve, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const types = {
  '.js': 'text/javascript',
  '.html': 'text/html',
  '.json': 'application/json',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.jpg': 'image/jpeg',
  '.glb': 'model/gltf-binary',
};
export async function serve(folder, port = 0) {
  const house = folder && (await realpath(folder));
  const server = createServer(async (req, res) => {
    try {
      const url = new URL(req.url, 'http://localhost');
      const metadata = url.pathname.endsWith('/clips');
      const pathname = metadata ? url.pathname.slice(0, -6) : url.pathname;
      const tail = pathname.split('/').pop();
      let file;
      if (url.pathname === '/') file = resolve(root, 'tools/dev.html');
      else if (/^\/[a-zA-Z0-9_-]+\.js$/.test(url.pathname))
        file = resolve(root, 'custom_components/zen_baan/www', tail);
      else if (
        house &&
        /^\/api\/zen_baan\/[\w-]+\/[\w-]+\.(glb|png|webp|jpe?g|json)$/.test(pathname)
      ) {
        file = await realpath(resolve(house, tail));
        if (dirname(file) !== house || (extname(file) === '.json' && tail !== 'house.json'))
          throw Error();
      } else throw Error();
      if (metadata) {
        if (extname(file) !== '.glb') throw Error();
        const { stdout } = await promisify(execFile)('python3', [
          resolve(root, 'custom_components/zen_baan/clips.py'),
          file,
        ]);
        res.writeHead(200, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
        res.end(stdout);
        return;
      }
      const body = await readFile(file);
      res.writeHead(200, {
        'Content-Type': types[extname(file)] || 'application/octet-stream',
        'Cache-Control': 'no-store',
      });
      res.end(body);
    } catch {
      res.writeHead(404);
      res.end();
    }
  });
  await new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
  return { server, url: 'http://127.0.0.1:' + server.address().port };
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!process.argv[2]) throw new Error('npm run dev -- /path/to/house-folder');
  console.log((await serve(process.argv[2], Number(process.env.PORT || 4186))).url);
}
