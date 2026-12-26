import { useId } from 'react';
import { ELEMENT_META } from '../game/salvageData';
import type { ElementType, HullChassis, SlotType } from '../game/types';

export function ElementMark({ element, size = 20 }: { element: ElementType; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    {element === 'PLASMA' && <><path d="M13 2c2 5-1 7 2 10 1-1 2-3 2-5 5 5 5 13-3 15C4 23 1 15 7 9c0 4 2 5 3 5-2-5 1-9 3-12Z"/><path d="M12 15c3 3 3 6 0 7-4-1-4-4 0-7Z"/></>}
    {element === 'VOLT' && <path d="m13 2-9 12h7l-1 8 10-13h-7l1-7Z"/>}
    {element === 'CRYO' && <><path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M9 4l3 3 3-3M9 20l3-3 3 3M4 10l4-1-1-4M20 14l-4 1 1 4M4 14l4 1-1 4M20 10l-4-1 1-4"/></>}
    {element === 'LASER' && <><path d="m12 2 8 10-8 10-8-10 8-10Z"/><path d="m12 6 4 6-4 6-4-6 4-6ZM2 12h20"/></>}
  </svg>;
}

// Layered technical illustrations remain crisp at both card and workbench sizes.
export function PartArt({ element, slot, className = '' }: { element: ElementType; slot: SlotType; className?: string }) {
  const id = useId().replace(/:/g, '');
  const color = ELEMENT_META[element].color;
  const wing = slot === 'leftWingModule' || slot === 'rightWingModule';
  return <svg className={`part-art ${className}`} viewBox="0 0 120 96" role="img" aria-label={`Minh họa ${element}`}>
    <defs>
      <linearGradient id={`${id}metal`} x1="0" y1="0" x2="0.9" y2="1"><stop stopColor="#a6b8cd"/><stop offset=".28" stopColor="#52697e"/><stop offset=".62" stopColor="#23354b"/><stop offset="1" stopColor="#0e1b2d"/></linearGradient>
      <linearGradient id={`${id}glass`} x1="0" y1="0" x2="1" y2="1"><stop stopColor={color} stopOpacity=".95"/><stop offset=".48" stopColor={color} stopOpacity=".35"/><stop offset="1" stopColor="#102039"/></linearGradient>
      <radialGradient id={`${id}halo`}><stop stopColor={color} stopOpacity=".36"/><stop offset="1" stopColor={color} stopOpacity="0"/></radialGradient>
    </defs>
    <ellipse cx="60" cy="49" rx="58" ry="45" fill={`url(#${id}halo)`}/>
    <ellipse cx="60" cy="79" rx="39" ry="8" fill="#030915" opacity=".65"/>
    {wing ? <g strokeLinejoin="round">
      <path d="M17 55 67 22 106 29 100 52 49 77 20 69Z" fill="#152338" stroke="#627a92"/>
      <path d="m17 55 50-33 39 7-47 34-39 6Z" fill={`url(#${id}metal)`} stroke="#9bb1c4"/>
      <path d="m59 63 47-34-6 23-51 25Z" fill="#273b51" stroke="#50657b"/>
      <path d="m29 55 37-25 26 3-36 26Z" fill={`url(#${id}glass)`} stroke={color}/>
      <path d="m31 60 20 5 39-26M45 70l40-27" fill="none" stroke={color} strokeWidth="2" opacity=".8"/>
      <path d="m23 54 10 2m34-32 9 3m13 4 9 2" stroke="#d2e2ef" strokeWidth="2"/>
    </g> : slot === 'primaryWeapon' ? <g strokeLinejoin="round">
      <path d="m20 49 37-24 41 8 7 17-39 26-43-9Z" fill="#17263b" stroke="#526b83"/>
      <path d="m20 49 37-24 41 8-38 26Z" fill={`url(#${id}metal)`} stroke="#a3b5c8"/>
      <path d="m60 59 38-26 7 17-39 26Z" fill="#283b52" stroke="#60768a"/>
      <path d="m31 46 33-20 12 3-34 23Z M45 51l34-23 12 4-35 25Z" fill={`url(#${id}glass)`} stroke={color}/>
      <path d="m24 52 30 6m12 10 34-23" stroke={color} strokeWidth="2.5"/>
    </g> : <g strokeLinejoin="round">
      <path d="m25 43 20-20 33-2 19 18 3 20-21 18-34 1-20-18Z" fill="#17263b" stroke="#506981"/>
      <path d="m25 43 20-20 33-2 19 18-20 21-32 1Z" fill={`url(#${id}metal)`} stroke="#a3b5c8"/>
      <path d="m37 43 13-14 24-2 13 13-14 14-23 1Z" fill={`url(#${id}glass)`} stroke={color} strokeWidth="2"/>
      <path d="m45 61 32-1 20-21 3 20-21 18-34 1Z" fill="#293e54" stroke="#60768a"/>
      <path d="m49 68 24-1m-20 6 17-1" stroke={color} strokeWidth="2"/>
    </g>}
    <g transform="translate(49 31) scale(.9)" color="#f0f8ff" opacity=".94"><ElementMark element={element} size={24}/></g>
  </svg>;
}

export function HullArt({ hull }: { hull: HullChassis }) {
  return <svg viewBox="0 0 120 72" className="hull-art" aria-hidden="true">
    <path d={hull.id === 'TITAN' ? 'M60 5 78 26 109 40 105 60 73 52 60 66 47 52 15 60 11 40 42 26Z' : hull.id === 'VALKYRIE' ? 'M60 4 71 30 105 22 92 44 70 53 60 66 50 53 28 44 15 22 49 30Z' : 'M60 4 73 28 102 39 107 56 73 50 60 66 47 50 13 56 18 39 47 28Z'} fill={hull.secondaryColor} stroke={hull.primaryColor} strokeWidth="2"/>
    <path d="M60 5 69 31 60 54 51 31Z" fill={hull.primaryColor}/><path d="M60 15 65 31 60 38 55 31Z" fill="#e2f6ff"/>
    <path d="m23 43 24-9-5 10-21 6m76-7-24-9 5 10 21 6" fill="none" stroke={hull.primaryColor} strokeWidth="2"/>
  </svg>;
}
