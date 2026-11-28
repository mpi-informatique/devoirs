import {nuageLink} from '../src/lib/nuage.js';

// Le relais transporte le fichier chiffré. Le mot de passe reste dans le navigateur.
export async function download(request, origin) {
  const headers = {'Access-Control-Allow-Origin':origin, 'Cache-Control':'no-store', 'Vary':'Origin'};
  const reject = status => new Response(null,{status,headers});
  if (request.headers.get('origin') !== origin || request.method !== 'POST') return reject(403);
  let url;
  try { url = nuageLink(await request.text()) + '/download'; }
  catch { return reject(400); }
  try {
    const response = await fetch(url, {redirect:'error', credentials:'omit', signal:AbortSignal.timeout(60000)});
    if (!response.ok || !response.body || response.headers.get('content-type')?.includes('text/html')) return reject(404);
    // Seuls les conteneurs Devoirs sont relayés, y compris lorsque l'en-tête est fragmenté.
    const reader = response.body.getReader();
    const prefix = [];
    let length = 0;
    while (length < 8) {
      const chunk = await reader.read();
      if (chunk.done) return reject(422);
      prefix.push(chunk.value);
      length += chunk.value.length;
    }
    if (await new Blob(prefix).slice(0,8).text() !== 'MPIDEV01') {
      await reader.cancel();
      return reject(422);
    }
    const stream = new ReadableStream({
      start(controller) { for (const bytes of prefix) controller.enqueue(bytes); },
      async pull(controller) {
        const {done,value} = await reader.read();
        if (done) controller.close(); else controller.enqueue(value);
      },
      cancel(reason) { return reader.cancel(reason); }
    });
    return new Response(stream, {headers:{...headers,'Content-Type':'application/octet-stream'}});
  } catch { return reject(502); }
}
export default {fetch(request, env) { return download(request, env.SITE_ORIGIN); }};
