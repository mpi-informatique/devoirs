import {preview} from 'vite';
import consultation from './preview.js';
const server = await preview({
  configFile:false, base:'/devoirs/', plugins:[consultation],
  preview:{host:'127.0.0.1',port:Number(process.env.PORT ?? 4392),strictPort:true}
});
server.printUrls();
