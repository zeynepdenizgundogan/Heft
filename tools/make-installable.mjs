// Adds to dist/ what a phone needs to install the app and open it without internet.
import { createHash } from 'node:crypto';
import { copyFile, cp, mkdir, readdir, readFile, writeFile } from 'node:fs/promises';
import { basename, join, relative } from 'node:path';

const DIST = 'dist';
// A test link has another name, so it is not mistaken for the real app on the home screen.
const NAME = process.env.HEFT_NAME ?? 'Heft';
const index = await readFile(join(DIST, 'index.html'), 'utf8');
const base = /src="([^"]*)\/_expo\//.exec(index)?.[1] ?? '';

const manifest = {
  name: NAME,
  short_name: NAME,
  start_url: `${base}/`,
  scope: `${base}/`,
  display: 'standalone',
  background_color: '#F3F6F8',
  theme_color: '#F3F6F8',
  icons: [{ src: `${base}/icon.png`, sizes: '1024x1024', type: 'image/png' }],
};
const head = `
    <link rel="manifest" href="${base}/manifest.webmanifest" />
    <link rel="apple-touch-icon" href="${base}/icon.png" />
    <meta name="apple-mobile-web-app-title" content="${NAME}" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="theme-color" content="#F3F6F8" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="#10151F" media="(prefers-color-scheme: dark)" />
    <script>
      if ('serviceWorker' in navigator) navigator.serviceWorker.register('${base}/service-worker.js');
    </script>
  </head>`;
await writeFile(join(DIST, 'manifest.webmanifest'), JSON.stringify(manifest));
await copyFile('assets/icon.png', join(DIST, 'icon.png'));
await writeFile(join(DIST, 'index.html'), index.replace('</head>', head.trimStart()));

// What pdf.js loads by itself while it shows a book: its worker, old picture formats and fonts.
const PDFJS = 'node_modules/pdfjs-dist';
await mkdir(join(DIST, 'pdfjs'), { recursive: true });
// Named .js, because not every server knows that .mjs is a script.
await copyFile(join(PDFJS, 'legacy/build/pdf.worker.min.mjs'), join(DIST, 'pdfjs/pdf.worker.js'));
await copyFile(join(PDFJS, 'LICENSE'), join(DIST, 'pdfjs/LICENSE'));
await cp(join(PDFJS, 'standard_fonts'), join(DIST, 'pdfjs/standard_fonts'), { recursive: true });
await cp(join(PDFJS, 'wasm'), join(DIST, 'pdfjs/wasm'), {
  recursive: true,
  // Heft never runs the scripts of a PDF.
  filter: (file) => !file.toLowerCase().includes('quickjs'),
});

// What reads the pictures of a scanned book: the program, and what it knows about German.
const SCANNER = 'tesseract';
await mkdir(join(DIST, SCANNER), { recursive: true });
for (const file of [
  'tesseract.js/dist/worker.min.js',
  'tesseract.js-core/tesseract-core-simd-lstm.wasm.js',
  '@tesseract.js-data/deu/4.0.0_best_int/deu.traineddata.gz',
  'tesseract.js-core/LICENSE',
]) {
  await copyFile(join('node_modules', file), join(DIST, SCANNER, basename(file)));
}

const entries = await readdir(DIST, { recursive: true, withFileTypes: true });
const others = entries
  .filter((entry) => entry.isFile() && !['index.html', 'service-worker.js'].includes(entry.name))
  .map((entry) => relative(DIST, join(entry.parentPath, entry.name)))
  // The scanner is large and only used while a book is added, which needs internet anyway.
  .filter((file) => file !== '404.html' && file !== 'metadata.json' && !file.startsWith(SCANNER))
  .sort();
const files = ['index.html', ...others];
const hash = createHash('sha256');
for (const file of files) hash.update(file).update(await readFile(join(DIST, file)));

const urls = files.map((file) => `${base}/${file}`);
const template = await readFile('tools/service-worker.js', 'utf8');
await writeFile(
  join(DIST, 'service-worker.js'),
  template
    .replace('%CACHE%', `heft-${hash.digest('hex').slice(0, 12)}`)
    .replace("['%FILES%']", JSON.stringify(urls)),
);
console.log(`Opens without internet: ${files.length} files.`);
