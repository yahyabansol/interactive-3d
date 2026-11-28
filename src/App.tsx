import { Canvas } from '@react-three/fiber';
import { Scene } from './scene/Scene';

export default function App() {
  return (
    <>
      <div className="canvas-host">
        <Canvas
          dpr={[1, 2]}
          camera={{ position: [0, 1.2, 6], fov: 55, near: 0.1, far: 100 }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
          shadows={false}
        >
          <Scene />
        </Canvas>
      </div>

      <div className="hud" aria-hidden>
        <header className="hud__brand">Interactive 3D</header>

        <div>
          <h1 className="hud__title">A playground of light and motion.</h1>
          <p className="hud__subtitle">
            Drag to look around. Click anywhere to send a ripple through the field. Move
            your cursor to wake the particles near it.
          </p>
        </div>

        <footer className="hud__footer">
          <span className="hud__hint">
            <span>drag</span> orbit
          </span>
          <span className="hud__hint">
            <span>click</span> ripple
          </span>
          <span className="hud__hint">
            <span>hover</span> glow
          </span>
        </footer>
      </div>
    </>
  );
}
