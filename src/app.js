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
async function activate(index, from) {
  const link = links[index];
  if (!link)
    return;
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
  pdfs = files;
  links = anchors;
  byId('home').hidden = byId('teacher').hidden = true;
  byId('desk').hidden = false;
  byId('editor').hidden = !teacher;
  byId('name').textContent = title;
  show(1);
  refresh();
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
action('open', async () => {
  message('Ouverture…');
  const data = await unpack(byId('bundle').files[0], byId('pass').value);
  byId('pass').value = '';
  await open(data);
});
action('prepare', async () => open({title: byId('title').value, links: [], pdfs: await Promise.all(['scan', 'cor'].map(id => byId(id).files[0].arrayBuffer()))}));
byId('demo').onclick = async () => {
  try {
    const files = await Promise.all(['scan', 'correction'].map(async n => {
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
}
byId('mark').onclick = () => {
  if (!byId('label').value.trim()) {
    byId('label').focus();
    message('Donnez un libellé au repère.');
    return;
  }
  pending = {label: byId('label').value.trim(), kind: byId('kind').value, zones: []};
  drawing(1);
  message('Tracez un rectangle sur la question ou le commentaire du corrigé.');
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

function nuageLink(value) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || !/^nuage(?:[0-9]+(?:-[a-z]+)?)?\.apps\.education\.fr$/.test(url.hostname) || url.username || url.password || url.port || !/^\/(?:index\.php\/)?s\/[a-zA-Z0-9_-]+\/?$/.test(url.pathname))
    throw Error('Utilisez un lien de partage Nuage de la forme https://nuage.apps.education.fr/s/…');
  return url.origin + url.pathname;
}
action('invite', async () => {
  const url = new URL(location.pathname, location.origin);
  url.hash = new URLSearchParams({nuage: nuageLink(byId('shareUrl').value)}).toString();
  byId('address').value = url.href;
  byId('addressLabel').hidden = false;
  byId('address').select();
});
const shared = new URLSearchParams(location.hash.slice(1)).get('nuage');
if (shared && !teacher) {
  try {
    byId('download').href = nuageLink(shared);
    byId('share').hidden = false;
  } catch (e) {
    fail(e);
  }
}
