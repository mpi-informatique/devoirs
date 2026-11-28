import {PDFDocument} from 'pdf-lib';

const el=id=>document.getElementById(id);
export function scan(title,upload) {
  const dialog=el('scanner'), pages=[];
  let busy=false;
  const status=text=>el('scanStatus').textContent=text;
  function update() {
    el('sendScan').disabled=busy || !pages.length;
    el('photo').disabled=el('cancelScan').disabled=busy;
    el('photos').replaceChildren(...pages.map((page,index)=>{
      const item=document.createElement('li'), image=new Image(), remove=document.createElement('button');
      image.src=page.url; image.alt='Page '+(index+1);
      remove.textContent='Retirer'; remove.disabled=busy;
      remove.onclick=()=>{URL.revokeObjectURL(page.url);pages.splice(index,1);update();};
      item.append(image,remove);
      return item;
    }));
  }
  el('scanTitle').textContent='Numériser · '+title;
  el('photo').onchange=async event=>{
    const file=event.target.files[0]; if(!file)return;
    busy=true;update();status('Traitement de la page…');
    const source=URL.createObjectURL(file);
    try {
      const image=new Image();image.src=source;await image.decode();
      const ratio=Math.min(1,2200/Math.max(image.width,image.height));
      const canvas=document.createElement('canvas');
      canvas.width=Math.max(1,Math.round(image.width*ratio));canvas.height=Math.max(1,Math.round(image.height*ratio));
      const ctx=canvas.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.85));
      if(!blob || pages.reduce((n,p)=>n+p.blob.size,blob.size)>31*1024*1024)throw Error();
      pages.push({blob,url:URL.createObjectURL(blob)});status(pages.length+' page(s)');
    } catch {status('Image illisible ou copie trop volumineuse. Essayez une autre photo.');}
    finally {URL.revokeObjectURL(source);event.target.value='';busy=false;update();}
  };
  dialog.oncancel=e=>{if(busy)e.preventDefault();};
  dialog.onclose=()=>pages.forEach(p=>URL.revokeObjectURL(p.url));
  el('cancelScan').onclick=()=>dialog.close();
  el('sendScan').onclick=async()=>{
    busy=true;update();status('Envoi sur Nuage…');
    try {
      const doc=await PDFDocument.create();
      for(const page of pages){
        const img=await doc.embedJpg(await page.blob.arrayBuffer());
        const scale=595/img.width;
        doc.addPage([595,img.height*scale]).drawImage(img,{x:0,y:0,width:595,height:img.height*scale});
      }
      await upload(new Blob([await doc.save()],{type:'application/pdf'}),crypto.randomUUID());
      dialog.close();el('message').textContent='Scan déposé sur Nuage pour '+title+'.';
    } catch(e){status(e.message);}
    finally{busy=false;update();}
  };
  status('');update();dialog.showModal();
}
