import {copyFile,
        cp,
        mkdir} from 'node:fs/promises';
const target = 'public/pdfjs';
await mkdir(target, {recursive: true});
await copyFile('node_modules/pdfjs-dist/build/pdf.worker.min.mjs', target + '/pdf.worker.min.mjs');
for (const asset of ['cmaps', 'standard_fonts', 'wasm', 'LICENSE']) {
  await cp('node_modules/pdfjs-dist/' + asset, target + '/' + asset, {recursive: true});
}
