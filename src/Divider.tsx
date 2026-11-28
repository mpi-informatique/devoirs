import { useEffect, useState } from 'react';
import { ResizeHandle } from '../node_modules/.devoirs/ResizeHandle';

export default function Divider() {
  const [width, setWidth] = useState(0);
  const [fraction, setFraction] = useState(0.5);
  useEffect(() => {
    const panels = document.querySelector<HTMLElement>('.panels')!;
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width));
    observer.observe(panels);
    return () => observer.disconnect();
  }, []);
  function resize(pixels: number) {
    if (!width) return;
    setFraction(pixels / width);
    document.querySelector<HTMLElement>('.panels')!.style.setProperty('--scan-width', pixels / width * 100 + '%');
  }
  return <ResizeHandle label="Largeur du scan" min={Math.round(width * .2)} max={Math.round(width * .8)} value={Math.round(width * fraction)} onChange={resize}/>;
}
