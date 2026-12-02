import { useEffect, useMemo, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';

const DIRS = { hero: [1, .38, 1.05], front: [1, .22, .001], side: [.001, .22, 1], rear: [-1, .28, .001] };

export default function StudioCameraRig({ command, size }) {
  const { camera } = useThree();
  const ctl = useRef(), goal = useRef(null);
  const target = useMemo(() => new THREE.Vector3(0, .7, 0), []);
  const minD = size * .95, maxD = size * 3.2;

  useEffect(() => {
    if (!command) return;
    if (command.type === 'zoom') {
      const off = camera.position.clone().sub(target), d = THREE.MathUtils.clamp(off.length() * command.value, minD, maxD);
      goal.current = target.clone().add(off.setLength(d));
    } else {
      const dir = new THREE.Vector3(...DIRS[command.value || 'hero']).normalize();
      goal.current = target.clone().add(dir.multiplyScalar(size * 1.55));
    }
  }, [command]); // eslint-disable-line

  useFrame((_, dt) => {
    if (goal.current) {
      camera.position.lerp(goal.current, 1 - Math.exp(-6 * dt));
      if (camera.position.distanceTo(goal.current) < .01) goal.current = null;
    }
    if (camera.position.y < .2) camera.position.y = .2;
    ctl.current?.update();
  });

  return <OrbitControls ref={ctl} target={target} enablePan={false} enableDamping dampingFactor={.08}
    minDistance={minD} maxDistance={maxD} minPolarAngle={.25} maxPolarAngle={Math.PI / 2 - .04}
    onStart={() => { goal.current = null; }} />;
}