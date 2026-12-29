import { useState } from 'react';
import { Canvas } from '@react-three/fiber';
import { Scene } from './scene/Scene';

const forms = ['Knot','Halo','Orb'];
export default function App() {
  const [form,setForm]=useState(0);
  const [moving,setMoving]=useState(()=>!window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const [reset,setReset]=useState(0);
  const [dense,setDense]=useState(()=>window.innerWidth>700);
  return <main>
    <div className="canvas-host" aria-label="Interactive sculpture. Drag to rotate, pinch or scroll to zoom, tap for a ripple.">
      <Canvas key={reset} dpr={[1,1.6]} camera={{position:[0,1.2,6],fov:55,near:0.1,far:100}}
        frameloop={moving?'always':'demand'} gl={{antialias:true, powerPreference:'high-performance'}}>
        <Scene form={form} moving={moving} dense={dense}/>
      </Canvas>
    </div>
    <header><div><small>FORM STUDIES &nbsp; / &nbsp; 0{form+1}</small><h1>Orbit Study</h1></div>
      <button onClick={()=>setMoving(!moving)}>{moving?'Ⅱ  Pause':'▷  Play'}</button>
    </header>
    <footer>
      <p>Drag to orbit · Pinch or scroll to zoom{moving?' · Tap for ripples':''}</p>
      <div className="controls">
        <div role="group" aria-label="Sculpture">
          {forms.map((name,i)=><button key={name} aria-pressed={form===i} onClick={()=>setForm(i)}>{name}</button>)}
        </div>
        <button onClick={()=>setDense(!dense)}>Stars · {dense?'High':'Low'}</button>
        <button onClick={()=>setReset(n=>n+1)}>Reset view</button>
      </div>
    </footer>
  </main>;
}
