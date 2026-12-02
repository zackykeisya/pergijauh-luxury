import { Suspense, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { ContactShadows, Environment, Lightformer } from '@react-three/drei';
import * as THREE from 'three';
import CarProceduralModel from './CarProceduralModel';
import StudioCameraRig from './StudioCameraRig';
import { makeFloorTexture } from '../utils/proceduralTextures';

const PRESETS = [['hero', '3/4 Hero'], ['front', 'Front'], ['side', 'Side'], ['rear', 'Rear']];

export default function CarViewport({ config, open, onOpen, command, onCam }) {
  const floor = useMemo(() => makeFloorTexture(), []);
  return (
    <div className="viewport">
      <Canvas dpr={[1, 2]} camera={{ position: [5, 2.4, 5.4], fov: 35, near: .1, far: 120 }}
        gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping }}>
        <color attach="background" args={['#151311']} />
        <fog attach="fog" args={['#151311', 16, 38]} />
        <ambientLight intensity={.3} />
        <directionalLight position={[5, 8, 4]} intensity={1.5} color="#fff2dc" />
        <Environment resolution={256}>
          <Lightformer form="rect" intensity={5} color="#fff1d6" position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[12, 12, 1]} />
          <Lightformer form="rect" intensity={3} color="#ffd9a0" position={[-6, 2, 2]} rotation-y={Math.PI / 2} scale={[8, 3, 1]} />
          <Lightformer form="rect" intensity={2} color="#cfd9ff" position={[6, 2, -3]} rotation-y={-Math.PI / 2} scale={[8, 3, 1]} />
        </Environment>
        <mesh rotation-x={-Math.PI / 2} position-y={-.002}><circleGeometry args={[14, 64]} /><meshBasicMaterial map={floor} transparent /></mesh>
        <Suspense fallback={null}><CarProceduralModel {...config} open={open} /></Suspense>
        <ContactShadows position={[0, .002, 0]} opacity={.7} scale={12} blur={2.4} far={2.5} />
        <StudioCameraRig command={command} size={config.model.L} />
      </Canvas>
      <div className="cam-controls">
        <div className="seg">
          <button className={open ? 'on' : ''} onClick={() => onOpen(true)}>OPEN</button>
          <button className={!open ? 'on' : ''} onClick={() => onOpen(false)}>CLOSE</button>
        </div>
        <div className="seg">{PRESETS.map(([k, l]) => <button key={k} onClick={() => onCam({ type: 'preset', value: k })}>{l}</button>)}</div>
        <div className="seg">
          <button aria-label="Zoom in" onClick={() => onCam({ type: 'zoom', value: .8 })}>+</button>
          <button aria-label="Zoom out" onClick={() => onCam({ type: 'zoom', value: 1.25 })}>−</button>
          <button aria-label="Reset kamera" onClick={() => onCam({ type: 'preset', value: 'hero' })}>⟲</button>
        </div>
      </div>
    </div>
  );
}