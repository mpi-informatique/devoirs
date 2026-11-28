import {getDocument, GlobalWorkerOptions} from 'pdfjs-dist';
import {pdfSource, renderPdfPage} from '../../node_modules/.devoirs/pdf-canvas.ts';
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
      this.zoom = 1;
      this.render(this.page).catch(error);
    };
    for (const button of root.querySelectorAll('[data-step]')) button.onclick = () => {
      this.zoom = Math.max(.5, Math.min(3, Math.round((this.zoom + Number(button.dataset.step)*.1)*10)/10));
      this.render(this.page).catch(error);
    };
    root.querySelector('[data-full]').onclick = () => (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen()).catch(error);
    this.observer = new ResizeObserver(() => {
      if (this.width !== this.scroll.clientWidth && this.scroll.clientWidth)
        this.render(this.page).catch(error);
    });
    this.observer.observe(this.scroll);
    this.installDrawing();
  }
  async load(bytes) {
    const previous = this.task;
    const task = getDocument(pdfSource(bytes, assets));
    this.task = task;
    this.doc = null;
    this.ticket++;
    this.renderTask?.cancel();
    if (previous) await previous.destroy();
    if (this.task !== task) return;
    try {
      const doc = await task.promise;
      if (this.task !== task) return;
      this.doc = doc;
    } catch (error) {
      if (this.task !== task) return;
      throw error;
    }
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
    const padding = parseFloat(getComputedStyle(this.scroll).paddingLeft) * 2;
    const width = (this.width - padding) * this.zoom;
    const canvas = document.createElement('canvas');
    this.renderTask?.cancel();
    const {viewport, task} = renderPdfPage(pdfPage, canvas, width);
    this.renderTask = task;
    this.paper.style.width = width + 'px';
    this.paper.style.aspectRatio = viewport.width + '/' + viewport.height;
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
      if (this.side === 1 && (link.variant ?? 1) !== this.variant) return;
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
