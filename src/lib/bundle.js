// A fixed header identifies the encrypted format. The authenticated plaintext holds
// one short JSON manifest followed by both PDF byte streams.
const encoder = new TextEncoder();
const decoder = new TextDecoder();
const magic = 'MPIDEV01';
async function derive(password, salt) {
  const material = await crypto.subtle.importKey('raw', encoder.encode(password), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({name: 'PBKDF2', salt, iterations: 600000, hash: 'SHA-256'}, material, {name: 'AES-GCM', length: 256}, false, ['encrypt', 'decrypt']);
}
export async function pack(title, links, pdfs, password) {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const manifest = encoder.encode(JSON.stringify({title, links, lengths: pdfs.map(pdf => pdf.byteLength)}));
  const size = new DataView(new ArrayBuffer(4));
  size.setUint32(0, manifest.length);
  const data = await new Blob([size, manifest, ...pdfs]).arrayBuffer();
  const cipher = await crypto.subtle.encrypt({name: 'AES-GCM', iv}, await derive(password, salt), data);
  return new Blob([magic, salt, iv, cipher]);
}
export async function unpack(file, password) {
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (decoder.decode(bytes.subarray(0, 8)) !== magic)
    throw Error('Format de devoir inconnu.');
  let data;
  try {
    data = await crypto.subtle.decrypt({name: 'AES-GCM', iv: bytes.slice(24, 36)}, await derive(password, bytes.slice(8, 24)), bytes.subarray(36));
  } catch {
    throw Error('Mot de passe incorrect ou fichier endommagé.');
  }
  const end = 4 + new DataView(data).getUint32(0);
  const {title, links, scanLength, lengths} = JSON.parse(decoder.decode(data.slice(4, end)));
  const sizes = lengths ?? [scanLength, data.byteLength-end-scanLength];
  if (typeof title !== 'string' || !Array.isArray(links) || !Array.isArray(sizes) || ![2,4].includes(sizes.length) || !sizes.every(s=>Number.isSafeInteger(s) && s>0) || sizes.reduce((a,b)=>a+b,end)!==data.byteLength) throw Error('Devoir incomplet.');
  let offset = end;
  const pdfs = sizes.map(size => {
    const bytes = data.slice(offset, offset + size);
    offset += size;
    return bytes;
  });
  return {title, links, pdfs};
}
