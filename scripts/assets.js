import {copyFile,
        cp,
        mkdir} from 'node:fs/promises';
const target = 'public/pdfjs';
await mkdir(target, {recursive: true});
await copyFile('node_modules/pdfjs-dist/build/pdf.worker.min.mjs', target + '/pdf.worker.min.mjs');
for (const asset of ['cmaps', 'standard_fonts', 'wasm', 'LICENSE']) {
  await cp('node_modules/pdfjs-dist/' + asset, target + '/' + asset, {recursive: true});
}

// Le checkout voisin sert au développement conjoint. Un clone autonome télécharge
// le même module à une révision immuable du dépôt public.
const {readFile, writeFile} = await import('node:fs/promises');
const revision = 'bd454495b67ee31569dabd74e713732af8e59fb9';
await mkdir('node_modules/.devoirs', {recursive:true});
for (const modulePath of ['shared/src/pdf-canvas.ts', 'web/src/components/ResizeHandle.tsx']) {
  let source;
  try {
    source = await readFile('../exercices/' + modulePath);
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
    const response = await fetch('https://raw.githubusercontent.com/mpi-informatique/exercices/' + revision + '/' + modulePath);
    if (!response.ok) throw Error(modulePath + ' indisponible : ' + response.status);
    source = await response.text();
  }
  await writeFile('node_modules/.devoirs/' + modulePath.split('/').pop(), source);
}
