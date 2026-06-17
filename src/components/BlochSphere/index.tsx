import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Html } from '@react-three/drei';
import { EffectComposer, Bloom } from '@react-three/postprocessing';
import * as THREE from 'three';
import { Loader2 } from 'lucide-react';
import type { BlochVector } from '@/types/quantum';
import { useAppStore } from '@/store/useAppStore';

interface BlochSphereSceneProps {
  blochVector: BlochVector;
}

const StateArrow: React.FC<{ blochVector: BlochVector }> = ({ blochVector }) => {
  const arrowRef = useRef<THREE.Group>(null);
  const currentVec = useRef(new THREE.Vector3(0, 0, 1));
  const targetVec = useMemo(
    () => new THREE.Vector3(blochVector.x, blochVector.z, blochVector.y),
    [blochVector.x, blochVector.y, blochVector.z]
  );

  useFrame(() => {
    if (arrowRef.current) {
      currentVec.current.lerp(targetVec, 0.08);
      const dir = currentVec.current.clone().normalize();
      const up = new THREE.Vector3(0, 1, 0);
      const quaternion = new THREE.Quaternion().setFromUnitVectors(up, dir);
      arrowRef.current.setRotationFromQuaternion(quaternion);
      arrowRef.current.position.copy(currentVec.current.clone().multiplyScalar(0.5));
    }
  });

  const arrowLength = 1;
  const arrowColor = '#00ff88';

  return (
    <group ref={arrowRef}>
      <mesh position={[0, arrowLength * 0.25, 0]}>
        <cylinderGeometry args={[0.02, 0.02, arrowLength * 0.5, 16]} />
        <meshStandardMaterial
          color={arrowColor}
          emissive={arrowColor}
          emissiveIntensity={2}
          toneMapped={false}
        />
      </mesh>
      <mesh position={[0, arrowLength * 0.5, 0]}>
        <coneGeometry args={[0.08, 0.18, 16]} />
        <meshStandardMaterial
          color={arrowColor}
          emissive={arrowColor}
          emissiveIntensity={2.5}
          toneMapped={false}
        />
      </mesh>
    </group>
  );
};

const BlochSphereWireframe: React.FC = () => {
  const groupRef = useRef<THREE.Group>(null);

  useFrame(({ clock }) => {
    if (groupRef.current) {
      groupRef.current.rotation.y = clock.getElapsedTime() * 0.05;
    }
  });

  return (
    <group ref={groupRef}>
      <mesh>
        <sphereGeometry args={[1, 64, 64]} />
        <meshStandardMaterial
          color="#00d4ff"
          transparent
          opacity={0.06}
          side={THREE.DoubleSide}
        />
      </mesh>
      <mesh>
        <sphereGeometry args={[1, 32, 32]} />
        <meshBasicMaterial
          color="#00d4ff"
          wireframe
          transparent
          opacity={0.12}
        />
      </mesh>
      <mesh>
        <ringGeometry args={[0.995, 1, 64]} />
        <meshBasicMaterial
          color="#00d4ff"
          side={THREE.DoubleSide}
          transparent
          opacity={0.4}
        />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.995, 1, 64]} />
        <meshBasicMaterial
          color="#9d4edd"
          side={THREE.DoubleSide}
          transparent
          opacity={0.4}
        />
      </mesh>
      <mesh rotation={[0, Math.PI / 2, 0]}>
        <ringGeometry args={[0.995, 1, 64]} />
        <meshBasicMaterial
          color="#ff6b6b"
          side={THREE.DoubleSide}
          transparent
          opacity={0.4}
        />
      </mesh>
    </group>
  );
};

const Axis: React.FC<{ dir: [number, number, number]; color: string }> = ({ dir, color }) => {
  const points = useMemo(() => {
    const pointsArr = [new THREE.Vector3(0, 0, 0), new THREE.Vector3(...dir).multiplyScalar(1.3)];
    const geometry = new THREE.BufferGeometry().setFromPoints(pointsArr);
    return geometry;
  }, [dir[0], dir[1], dir[2]]);

  return (
    <lineSegments geometry={points}>
      <lineBasicMaterial color={color} transparent opacity={0.7} />
    </lineSegments>
  );
};

const TextLabel: React.FC<{ position: [number, number, number]; color: string; text: string }> = ({ position, color, text }) => {
  return (
    <Html position={position} center style={{ pointerEvents: 'none' }}>
      <div
        style={{
          color,
          fontFamily: 'JetBrains Mono, monospace',
          fontWeight: 'bold',
          fontSize: '14px',
          textShadow: `0 0 8px ${color}`,
          userSelect: 'none',
          whiteSpace: 'nowrap',
        }}
      >
        {text}
      </div>
    </Html>
  );
};

const Stars: React.FC = () => {
  const positions = useMemo(() => {
    const positionsArr = new Float32Array(500 * 3);
    for (let i = 0; i < 500; i++) {
      positionsArr[i * 3] = (Math.random() - 0.5) * 15;
      positionsArr[i * 3 + 1] = (Math.random() - 0.5) * 15;
      positionsArr[i * 3 + 2] = (Math.random() - 0.5) * 15;
    }
    return positionsArr;
  }, []);

  return (
    <points>
      <bufferGeometry>
        <bufferAttribute
          attach="attributes-position"
          count={500}
          array={positions}
          itemSize={3}
        />
      </bufferGeometry>
      <pointsMaterial
        size={0.025}
        color="#ffffff"
        transparent
        opacity={0.7}
        sizeAttenuation
      />
    </points>
  );
};

const BlochSphereScene: React.FC<BlochSphereSceneProps> = ({ blochVector }) => {
  return (
    <>
      <ambientLight intensity={0.4} />
      <pointLight position={[5, 5, 5]} intensity={1.2} color="#00d4ff" />
      <pointLight position={[-5, -3, -5]} intensity={0.6} color="#9d4edd" />
      <pointLight position={[0, 5, 0]} intensity={0.8} color="#ffffff" />

      <Stars />

      <BlochSphereWireframe />

      <Axis dir={[1.3, 0, 0]} color="#ff6b6b" />
      <Axis dir={[0, 1.3, 0]} color="#00d4ff" />
      <Axis dir={[0, 0, 1.3]} color="#00ff88" />

      <TextLabel position={[1.5, 0, 0]} color="#ff6b6b" text="X" />
      <TextLabel position={[0, 1.5, 0]} color="#00d4ff" text="Z |0⟩" />
      <TextLabel position={[0, 0, 1.5]} color="#00ff88" text="Y" />
      <TextLabel position={[0, -1.4, 0]} color="#ffffff" text="|1⟩" />

      <StateArrow blochVector={blochVector} />

      <OrbitControls
        enableDamping
        dampingFactor={0.05}
        enablePan={false}
        minDistance={1.8}
        maxDistance={6}
      />

      <EffectComposer>
        <Bloom
          intensity={1.2}
          luminanceThreshold={0.2}
          luminanceSmoothing={0.9}
          mipmapBlur
        />
      </EffectComposer>
    </>
  );
};

export const BlochSphere: React.FC = () => {
  const { measurementResult, selectedQubitIndex, isLoading } = useAppStore();

  const blochVector = measurementResult?.blochVectors?.[selectedQubitIndex] || { x: 0, y: 0, z: 1 };

  return (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-white/10">
        <h2 className="text-sm font-bold text-white/90 flex items-center gap-2">
          <span className={`inline-block w-2 h-2 rounded-full ${isLoading ? 'bg-[#ff9500]' : 'bg-[#9d4edd]'} animate-pulse`} />
          布洛赫球面
          {isLoading && (
            <span className="flex items-center gap-1 text-xs text-[#ff9500] font-normal">
              <Loader2 size={12} className="animate-spin" />
              更新中
            </span>
          )}
        </h2>
        <p className="text-xs text-white/50 mt-0.5">
          量子比特 q{selectedQubitIndex} 态矢可视化
        </p>
      </div>
      <div className="flex-1 relative min-h-[320px]">
        <Canvas
          camera={{ position: [2, 1.2, 2.5], fov: 45 }}
          gl={{ antialias: true, alpha: true }}
        >
          <color attach="background" args={[0x0a0e27]} />
          <fog attach="fog" args={[0x0a0e27, 6, 18]} />
          <BlochSphereScene blochVector={blochVector} />
        </Canvas>
        {isLoading && (
          <div className="absolute inset-0 flex items-center justify-center bg-black/30 backdrop-blur-sm pointer-events-none">
            <div className="flex flex-col items-center gap-2">
              <Loader2 size={32} className="text-[#00d4ff] animate-spin" />
              <span className="text-xs text-white/70">正在计算量子态...</span>
            </div>
          </div>
        )}
        <div className="absolute bottom-4 left-4 right-4 pointer-events-none">
          <div className="bg-black/40 backdrop-blur-sm rounded-lg px-3 py-2 text-xs text-white/70 border border-white/10">
            <div className="flex items-center gap-2">
              <span className={`w-2 h-2 rounded-full ${isLoading ? 'bg-[#ff9500]' : 'bg-[#00ff88]'} animate-pulse`} />
              <span className="font-mono">
                ({blochVector.x.toFixed(3)}, {blochVector.y.toFixed(3)}, {blochVector.z.toFixed(3)})
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
