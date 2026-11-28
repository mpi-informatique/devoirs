const divider = document.getElementById('divider');
const panels = divider.parentElement;

function resize(percent) {
  const value = Math.round(Math.max(20, Math.min(80, percent)));
  panels.style.setProperty('--scan-width', value + '%');
  divider.setAttribute('aria-valuenow', String(value));
  divider.setAttribute('aria-valuetext', value + ' %');
}
divider.onpointerdown = event => {
  if (event.button === 0) divider.setPointerCapture(event.pointerId);
};
divider.onpointermove = event => {
  if (!divider.hasPointerCapture(event.pointerId)) return;
  const bounds = panels.getBoundingClientRect();
  resize(100 * (event.clientX - bounds.left) / bounds.width);
};
divider.onkeydown = event => {
  const step = 2000 / panels.clientWidth;
  const current = Number(divider.getAttribute('aria-valuenow'));
  const targets = {ArrowLeft: current - step, ArrowRight: current + step, Home: 20, End: 80};
  if (Object.hasOwn(targets, event.key)) {
    event.preventDefault();
    resize(targets[event.key]);
  }
};
