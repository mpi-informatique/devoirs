import { ChevronLeft, ChevronRight, Minus, Plus, Maximize } from 'lucide-react';

export default function Toolbar({title, variants}: {title: string; variants: boolean}) {
  const iconButton = 'btn btn-ghost btn-sm btn-square';
  return <div className="bar flex items-center">
    {variants && <nav className="variants tabs tabs-border" aria-label="Version du document">
      {['Énoncé', 'Corrigé', 'Copie'].map((label,i) => <button key={label} className="tab" data-variant={[2,3,1][i]}>{label}</button>)}
    </nav>}
    <h2 hidden={variants}>{title}</h2>
    <button className={iconButton} data-dir="-1" aria-label={'Page précédente · '+title}><ChevronLeft size={17}/></button>
    <output>1 / 1</output>
    <button className={iconButton} data-dir="1" aria-label={'Page suivante · '+title}><ChevronRight size={17}/></button>
    <button className={iconButton} data-step="-1" aria-label="Réduire le zoom"><Minus size={17}/></button>
    <button className="btn btn-ghost btn-sm" data-zoom aria-label={'Ajuster à la largeur · '+title}>100 %</button>
    <button className={iconButton} data-step="1" aria-label="Agrandir le zoom"><Plus size={17}/></button>
    <button className={iconButton} data-full aria-label="Plein écran"><Maximize size={17}/></button>
  </div>;
}
