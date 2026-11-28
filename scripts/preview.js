import {createReadStream} from 'node:fs';
import {stat} from 'node:fs/promises';
import {Readable} from 'node:stream';
import {download} from '../relay/worker.js';

function install(server) {
  server.middlewares.use(async (req,res,next)=>{
    if (!['/api/copie','/api/nuage'].includes(req.url)) return next();
    const host = req.headers.host || '';
    if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host) || !['127.0.0.1','::1','::ffff:127.0.0.1'].includes(req.socket.remoteAddress)) {
      res.writeHead(403).end();
      return;
    }
    try {
      if (req.url === '/api/copie') {
        const file = process.env.DEVOIR_LOCAL;
        if (!file || req.method!=='GET') {res.writeHead(404).end(); return;}
        const info = await stat(file);
        res.writeHead(200,{'Content-Type':'application/octet-stream','Cache-Control':'no-store','Content-Length':info.size});
        createReadStream(file).on('error',()=>res.destroy()).pipe(res);
        return;
      }
      if(req.method!=='POST') {res.writeHead(405).end();return;}
      const origin='http://'+host;
      const request=new Request(origin+req.url,{method:'POST',headers:req.headers,body:Readable.toWeb(req),duplex:'half'});
      const response=await download(request,origin);
      res.writeHead(response.status,Object.fromEntries(response.headers));
      if(response.body) Readable.fromWeb(response.body).on('error',()=>res.destroy()).pipe(res); else res.end();
    } catch {res.writeHead(404).end();}
  });
}

export default {name:'consultation-locale',configureServer:install,configurePreviewServer:install};
