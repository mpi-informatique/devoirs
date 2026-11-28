import {getDocument,
        GlobalWorkerOptions} from 'pdfjs-dist';
const assets = import.meta.env.BASE_URL.replace(/\/?$/, '/') + 'pdfjs/';
GlobalWorkerOptions.workerSrc = assets + 'pdf.worker.min.mjs';

export class Panel {
  constructor(root, side, activate, drawn, error) {
    this.root = root;
    this.side = side;
    this.activate = activate;
    this.drawn = drawn;
    this.error = error;
    this.paper = root.querySelector('.paper');
    this.layer = root.querySelector('.zones');
    this.scroll = root.querySelector('.scroll');
    this.links = [];
    this.zoom = 1;
    this.ticket = 0;
    this.selected = -1;
    for (const button of root.querySelectorAll('[data-dir]')) button.onclick = () => {
      this.scroll.scrollTo(0, 0);
      this.render(this.page + Number(button.dataset.dir)).catch(error);
    };
    root.querySelector('[data-zoom]').onclick = () => {
      this.zoom = this.zoom === 2 ? 1 : this.zoom + .5;
      this.render(this.page).catch(error);
    };
    this.observer = new ResizeObserver(() => {
      if (this.width !== this.scroll.clientWidth && this.scroll.clientWidth)
        this.render(this.page).catch(error);
    });
    this.observer.observe(this.scroll);
    this.installDrawing();
  }
  async load(bytes) {
    this.task = getDocument({data: bytes.slice(0), cMapUrl: assets + 'cmaps/', cMapPacked: true, standardFontDataUrl: assets + 'standard_fonts/', wasmUrl: assets + 'wasm/'});
    this.doc = await this.task.promise;
    this.page = 1;
    await this.render(1);
  }
  async render(page) {
    if (!this.doc || page < 1 || page > this.doc.numPages)
      return;
    this.page = page;
    const ticket = ++this.ticket;
    this.width = this.scroll.clientWidth;
    if (!this.width)
      return;
    const pdfPage = await this.doc.getPage(page);
    if (ticket !== this.ticket)
      return;
    const width = this.width * this.zoom;
    const viewport = pdfPage.getViewport({scale: width / pdfPage.getViewport({scale: 1}).width});
    const canvas = document.createElement('canvas');
    const ratio = Math.min(devicePixelRatio, 2);
    canvas.width = Math.ceil(viewport.width * ratio);
    canvas.height = Math.ceil(viewport.height * ratio);
    this.paper.style.width = width + 'px';
    this.paper.style.aspectRatio = viewport.width + '/' + viewport.height;
    this.renderTask?.cancel();
    this.renderTask = pdfPage.render({canvas, viewport, transform: [ratio, 0, 0, ratio, 0, 0]});
    try {
      await this.renderTask.promise;
    } catch (e) {
      if (e.name === 'RenderingCancelledException')
        return;
      throw e;
    }
    if (ticket !== this.ticket)
      return;
    this.paper.querySelector('canvas').replaceWith(canvas);
    this.root.querySelector('output').value = page + ' / ' + this.doc.numPages;
    for (const b of this.root.querySelectorAll('[data-dir]')) b.disabled = page + Number(b.dataset.dir) < 1 || page + Number(b.dataset.dir) > this.doc.numPages;
    this.root.querySelector('[data-zoom]').textContent = this.zoom * 100 + ' %';
    this.paint();
  }
  position(el, rect) {
    ['left', 'top', 'width', 'height'].forEach((key, i) => el.style[key] = rect[i] * 100 + '%');
  }
  paint() {
    this.layer.replaceChildren();
    this.links.forEach((link, i) => {
      const zone = link.zones[this.side];
      if (zone.page !== this.page)
        return;
      const b = document.createElement('button');
      b.className = 'zone ' + (this.side === 0 ? link.kind : '') + (this.selected === i ? ' selected' : '');
      b.title = link.label;
      b.setAttribute('aria-label', link.label);
      this.position(b, zone.rect);
      b.onclick = () => {
        if (!this.drawing)
          this.activate(i, this.side);
      };
      this.layer.append(b);
    });
  }
  center(zone) {
    const [x, y, w, h] = zone.rect;
    this.scroll.scrollTo((x + w / 2) * this.paper.offsetWidth - this.scroll.clientWidth / 2, (y + h / 2) * this.paper.offsetHeight - this.scroll.clientHeight / 2);
  }
  installDrawing() {
    let start, draft;
    const point = e => {
      const box = this.layer.getBoundingClientRect();
      return [Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)), Math.min(1, Math.max(0, (e.clientY - box.top) / box.height))];
    };
    const rect = ([x, y]) => [Math.min(x, start[0]), Math.min(y, start[1]), Math.abs(x - start[0]), Math.abs(y - start[1])];
    this.layer.onpointerdown = e => {
      if (!this.drawing || e.button !== 0)
        return;
      start = point(e);
      this.layer.setPointerCapture(e.pointerId);
      draft = document.createElement('span');
      draft.className = 'draft';
      this.layer.append(draft);
    };
    this.layer.onpointermove = e => {
      if (start)
        this.position(draft, rect(point(e)));
    };
    this.layer.onpointercancel = () => {
      start = null;
      draft?.remove();
    };
    this.layer.onpointerup = e => {
      if (!start)
        return;
      const area = rect(point(e));
      start = null;
      draft.remove();
      if (area[2] > .003 && area[3] > .003)
        this.drawn(this.side, {page: this.page, rect: area});
    };
  }
}
