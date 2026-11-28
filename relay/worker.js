import {nuageLink} from '../src/lib/nuage.js';

// Le relais transporte le fichier chiffré. Le mot de passe reste dans le navigateur.
export async function download(request, origin) {
  const headers = {'Access-Control-Allow-Origin':origin, 'Cache-Control':'no-store', 'Vary':'Origin'};
  const reject = status => new Response(null,{status,headers});
  if (request.headers.get('origin') !== origin || request.method !== 'POST') return reject(403);
  let url;
  try {
    if(request.headers.get('content-type')?.startsWith('multipart/form-data')) {
      const form=await request.formData();
      const share=new URL(nuageLink(form.get('folder')));
      const dir=form.get('dir'), id=form.get('id'), pdf=form.get('pdf');
      if(typeof dir!=='string' || !dir || /[/\\]/.test(dir) || ['.','..'].includes(dir) || !/^[a-f0-9-]{36}$/.test(id) || !(pdf instanceof Blob) || pdf.size>32*1024*1024 || await pdf.slice(0,5).text()!=='%PDF-') return reject(400);
      const token=share.pathname.split('/').pop();
      const dav=share.origin+'/public.php/dav/files/'+token+'/'+encodeURIComponent(dir)+'/depot-'+id+'.pdf';
      const auth=btoa(Array.from(new TextEncoder().encode('anonymous:'+form.get('password')),b=>String.fromCharCode(b)).join(''));
      const result=await fetch(dav,{method:'PUT',redirect:'error',headers:{Authorization:'Basic '+auth,'Content-Type':'application/pdf','If-None-Match':'*'},body:pdf,signal:AbortSignal.timeout(90000)});
      return new Response(null,{status:result.status,headers});
    }
    const body = await request.text();
    if (body.startsWith('{')) {
      const {folder,password,dir,file} = JSON.parse(body);
      const share = new URL(nuageLink(folder));
      const token = share.pathname.split('/').pop();
      if (dir && (!/^[^/\\]{1,150}$/u.test(dir) || ['.','..'].includes(dir))) return reject(400);
      if (file && (!dir || !['scan.pdf','copie.pdf','enonce.pdf','corrige.pdf','reperes.json'].includes(file))) return reject(400);
      const dav = share.origin + '/public.php/dav/files/' + token + '/' + (dir ? encodeURIComponent(dir)+'/' : '') + (file || '');
      const auth = btoa(Array.from(new TextEncoder().encode('anonymous:'+password), b=>String.fromCharCode(b)).join(''));
      const upstream = await fetch(dav, {method:file?'GET':'PROPFIND',redirect:'error',headers:{Authorization:'Basic '+auth,...(file?{}:{Depth:'1'})},signal:AbortSignal.timeout(60000)});
      return new Response(upstream.body,{status:upstream.status,headers:{...headers,'Content-Type':file?(file.endsWith('.pdf')?'application/pdf':'application/json'):'application/xml'}});
    }
    url = nuageLink(body) + '/download';
  }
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
