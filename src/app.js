import {nuageLink} from './lib/nuage.js';
import {pack,
        unpack} from './lib/bundle.js';
import {Panel} from './lib/panel.js';

const byId = id => document.getElementById(id);
const message = text => byId('message').textContent = text;
const fail = e => message(e.message || 'Ouverture impossible.');
const teacher = new URLSearchParams(location.search).has('preparer');
const mode = byId('mode');
if (teacher) {
  byId('home').hidden = true;
  byId('teacher').hidden = false;
  mode.textContent = 'Espace élève';
  mode.href = location.pathname;
}
let pdfs, links = [], pending = null, currentSide = 1;
const panels = [...document.querySelectorAll('article')].map((el, i) => new Panel(el, i, activate, drawn, fail));
function show(side) {
  currentSide = side;
  panels.forEach((p, i) => p.root.classList.toggle('active', i === side));
  document.querySelectorAll('[data-side]').forEach((b, i) => b.setAttribute('aria-pressed', String(i === side)));
}
document.querySelectorAll('[data-side]').forEach((b, i) => b.onclick = () => show(i));
let variant = 1;
const positions = new Map();
async function selectVariant(index) {
  const panel = panels[1];
  if (!pdfs[index]) return;
  if (panel.doc) positions.set(variant, {page:panel.page, zoom:panel.zoom, top:panel.scroll.scrollTop, left:panel.scroll.scrollLeft});
  const changed = variant !== index;
  variant = index;
  for (const button of document.querySelectorAll('[data-variant]')) {
    button.disabled = !pdfs[Number(button.dataset.variant)] || Boolean(pending);
    button.setAttribute('aria-pressed', String(Number(button.dataset.variant) === index));
  }
  panel.root.querySelector('h2').textContent = {1:'Copie',2:'Énoncé',3:'Corrigé'}[index];
  panel.variant = index;
  if (changed) {
    const pos = positions.get(index);
    panel.zoom = pos?.zoom ?? 1;
    await panel.load(pdfs[index]);
    if (variant !== index) return;
    if (pos) await panel.render(pos.page);
    panel.scroll.scrollTo(pos?.left ?? 0,pos?.top ?? 0);
  }
}
document.querySelectorAll('[data-variant]').forEach(button => {
  button.onclick = () => selectVariant(Number(button.dataset.variant)).catch(fail);
});
async function activate(index, from) {
  const link = links[index];
  if (!link)
    return;
  if (variant !== (link.variant ?? 1)) await selectVariant(link.variant ?? 1);
  const side = from === 0 ? 1 : 0;
  byId('jump').value = String(index);
  message(link.label);
  show(side);
  for (const panel of panels) panel.selected = index;
  await Promise.all(panels.map(async (p, i) => {
    await p.render(link.zones[i].page);
    p.center(link.zones[i]);
  }));
}
function refresh() {
  byId('jump').replaceChildren(new Option('Choisir un passage', ''), ...links.map((l, i) => new Option(l.label, String(i))));
  byId('jumpLabel').hidden = !links.length;
  panels.forEach(p => {
    p.links = links;
    p.paint();
  });
}
byId('jump').onchange = e => {
  if (e.target.value !== '')
    activate(Number(e.target.value), currentSide).catch(fail);
};
async function open({title, links: anchors, pdfs: files}) {
  document.body.classList.add('reading');
  if (!teacher) {
    const header=document.querySelector('header');
    if (!picker.options.length) picker.replaceChildren(new Option(title,title));
    for (const el of [picker,byId('jumpLabel'),byId('close')]) header.append(el);
    picker.hidden=false;
    byId('mode').hidden=true;
  }
  pdfs = files;
  links = anchors;
  byId('home').hidden = byId('teacher').hidden = true;
  byId('desk').hidden = false;
  byId('editor').hidden = !teacher;
  byId('name').textContent = title;
  show(1);
  refresh();
  await selectVariant(1);
  await Promise.all(panels.map((p, i) => p.load(pdfs[i])));
  message('');
}
function action(id, callback) {
  const form = byId(id);
  form.onsubmit = async e => {
    e.preventDefault();
    const button = form.querySelector('button:not([type="button"])');
    button.disabled = true;
    try {
      await callback();
    } catch (e) {
      fail(e);
    } finally {
      button.disabled = false;
    }
  };
}
const route = new URLSearchParams(location.hash.slice(1));
let folder = route.get('dossier') || (!location.hash && import.meta.env.PUBLIC_NUAGE_FOLDER);
let folderPassword = '';
const picker = byId('devoir');
async function dav(dir,file) {
  const endpoint = import.meta.env.PUBLIC_NUAGE_RELAY || (loopback ? '/api/nuage' : '');
  if (!endpoint) throw Error('Relais Nuage non configuré.');
  const res = await fetch(endpoint,{method:'POST',body:JSON.stringify({folder:nuageLink(folder),password:folderPassword,dir,file}),cache:'no-store'});
  if (!res.ok && !(file==='reperes.json' && res.status===404)) throw Error(res.status===401?'Mot de passe du partage incorrect.':'Nuage ne peut pas ouvrir ce dossier ou ce fichier ('+res.status+').');
  return res;
}
async function loadFolder() {
  picker.disabled=true;
  try {
    byId('desk').hidden=true;
    const title=picker.value;
    const pdfs=await Promise.all(['scan.pdf','copie.pdf','enonce.pdf','corrige.pdf'].map(async name=>(await dav(title,name)).arrayBuffer()));
    const annotations=await dav(title,'reperes.json');
    positions.clear(); variant=1;
    await open({title,pdfs,links:annotations.ok?await annotations.json():[]});
  } finally {picker.disabled=false;}
}
picker.onchange=()=>loadFolder().catch(fail);
action('open', async () => {
  if (!folder && !location.hash) folder=nuageLink(byId('folderUrl').value);
  if (folder) {
    folderPassword=byId('pass').value;
    const xml=new DOMParser().parseFromString(await (await dav()).text(),'application/xml');
    const dirs=Array.from(xml.getElementsByTagNameNS('DAV:','response')).filter(r=>r.getElementsByTagNameNS('DAV:','collection').length).map(r=>decodeURIComponent(r.getElementsByTagNameNS('DAV:','href')[0].textContent.replace(/\/$/,'').split('/').pop())).filter(n=>n!==new URL(folder).pathname.replace(/\/$/,'').split('/').pop()).sort();
    if (!dirs.length) throw Error('Le dossier élève ne contient aucun sous-dossier de devoir.');
    picker.replaceChildren(...dirs.map(n=>new Option(n,n)));
    picker.hidden=false;
    byId('camera').hidden=false;
    byId('home').hidden=true;
    await loadFolder();
    byId('pass').value='';
    return;
  }
  message('Ouverture…');
  let file = byId('bundle').files[0];
  if (!file && (shared || local)) {
    try {
      const relay = import.meta.env.PUBLIC_NUAGE_RELAY || (loopback ? '/api/nuage' : '');
      const response = local ? await fetch('/api/copie', {cache:'no-store'}) :
        relay ? await fetch(relay, {method:'POST', body:nuageLink(shared), credentials:'omit', referrerPolicy:'no-referrer'}) :
        await fetch(nuageLink(shared)+'/download', {credentials:'omit', referrerPolicy:'no-referrer'});
      if (!response.ok || response.headers.get('Content-Type')?.includes('text/html')) throw Error();
      file = await response.blob();
      if (await file.slice(0,8).text() !== 'MPIDEV01') throw Error();
    } catch {
      byId('bundle').parentElement.hidden=false;
      byId('share').hidden=!shared;
      throw Error(local ? 'Aucune copie locale disponible.' : 'Lecture directe indisponible. Ouvrez le partage Nuage puis sélectionnez le fichier téléchargé.');
    }
  }
  const data = await unpack(file, byId('pass').value);
  byId('pass').value = '';
  await open(data);
});
action('prepare', async () => open({title: byId('title').value, links: [], pdfs: await Promise.all(['scan', 'cor', 'subject', 'solution'].map(id => byId(id).files[0].arrayBuffer()))}));
byId('demo').onclick = async () => {
  try {
    const files = await Promise.all(['scan', 'correction', 'enonce', 'corrige'].map(async n => {
      const r = await fetch(import.meta.env.BASE_URL.replace(/\/?$/, '/') + 'demo/' + n + '.pdf');
      if (!r.ok)
        throw Error('Exemple indisponible.');
      return r.arrayBuffer();
    }));
    await open({title: 'Algorithmique · Copie fictive', pdfs: files, links: [
                  {label: 'Q1 · Coût de la boucle', kind: 'highlight', zones: [{page: 1, rect: [.09, .223, .72, .042]}, {page: 1, rect: [.09, .165, .7, .046]}]},
                  {label: 'Q1 · Borne à corriger', kind: 'strike', zones: [{page: 1, rect: [.095, .31, .28, .028]}, {page: 1, rect: [.09, .301, .74, .05]}]}
                ]});
  } catch (e) {
    fail(e);
  }
};
byId('close').onclick = () => {
  if (!teacher || confirm('Fermer la préparation en cours ?'))
    location.reload();
};
function drawing(side) {
  panels.forEach((p, i) => {
    p.drawing = i === side;
    p.root.classList.toggle('drawing', p.drawing);
  });
  if (side !== null)
    show(side);
  byId('save').disabled = side !== null;
  document.querySelectorAll('[data-variant]').forEach(b=>b.disabled=side!==null || !pdfs[Number(b.dataset.variant)]);
}
byId('mark').onclick = () => {
  if (!byId('label').value.trim()) {
    byId('label').focus();
    message('Donnez un libellé au repère.');
    return;
  }
  pending = {variant, label: byId('label').value.trim(), kind: byId('kind').value, zones: []};
  drawing(1);
  message('Tracez un rectangle sur la question ou le commentaire du document sélectionné.');
};
function drawn(side, zone) {
  if (!pending)
    return;
  pending.zones[side] = zone;
  if (side === 1) {
    drawing(0);
    message('Tracez maintenant le passage correspondant sur le scan.');
    return;
  }
  links.push(pending);
  pending = null;
  drawing(null);
  refresh();
  byId('label').value = '';
  message('Lien ajouté.');
}
byId('undo').onclick = () => {
  if (pending) {
    pending = null;
    drawing(null);
  } else
    links.pop();
  refresh();
  message('Liste des repères actualisée.');
};
action('editor', async () => {
  const password = byId('key').value;
  if (password.length < 12)
    throw Error('Choisissez un mot de passe d’au moins 12 caractères.');
  const bundle = await pack(byId('name').textContent, links, pdfs, password);
  const url = URL.createObjectURL(bundle);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'correction.devoir';
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  message('Devoir exporté. Déposez le fichier dans le partage individuel Nuage.');
});

action('invite', async () => {
  const url = new URL(location.pathname, location.origin);
  url.hash = new URLSearchParams({nuage: nuageLink(byId('shareUrl').value)}).toString();
  byId('address').value = url.href;
  byId('addressLabel').hidden = false;
  byId('address').select();
});
const shared = new URLSearchParams(location.hash.slice(1)).get('nuage');
const loopback = ['localhost','127.0.0.1'].includes(location.hostname);
const local = loopback && location.hash === '#local';
if ((shared || local || folder) && !teacher) {
  byId('bundle').required=false;
  byId('bundle').parentElement.hidden=true;
}
if (shared && !teacher) {
  try {
    byId('download').href = nuageLink(shared);

  } catch (e) {
    fail(e);
  }
}

byId('camera').onclick=async()=>{
  const {scan}=await import('./scanner.js');
  scan(picker.value,async(pdf,id)=>{
    const form=new FormData();
    for(const [key,value] of Object.entries({folder:nuageLink(folder),password:folderPassword,dir:picker.value,id,pdf})) form.append(key,value);
    const response=await fetch(import.meta.env.PUBLIC_NUAGE_RELAY || '/api/nuage',{method:'POST',body:form,cache:'no-store'});
    if(!response.ok) throw Error(response.status===403?'Le partage Nuage doit autoriser la création de fichiers.':'Dépôt refusé ('+response.status+').');
  });
};

if (!location.hash && !folder && !teacher) byId('folderLabel').hidden=false;
