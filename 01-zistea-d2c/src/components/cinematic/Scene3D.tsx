"use client";

import { useMemo, useRef } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Sparkles, AdaptiveDpr, Float, MeshReflectorMaterial } from "@react-three/drei";
import * as THREE from "three";
import { scrollState } from "./scroll-state";

export type SceneQuality = "high" | "low";

const CAMERA_CHAPTERS = [
  { at: 0, position: [0, 1.65, 5.2], look: [0, 1.05, -1.1] },
  { at: 0.34, position: [1.7, 1.35, 3.6], look: [0.15, 1.0, -1.2] },
  { at: 0.68, position: [-0.9, 1.2, 2.5], look: [0, 1.16, -1.1] },
  { at: 1, position: [0, 2.05, 4.4], look: [0, 2.4, -4.6] },
] as const;

function CameraRig({ quality }: { quality: SceneQuality }) {
  const { camera } = useThree();
  const desired = useMemo(() => new THREE.Vector3(), []);
  const target = useMemo(() => new THREE.Vector3(), []);
  useFrame((state, delta) => {
    const p = scrollState.hero;
    let i = 0;
    while (i < CAMERA_CHAPTERS.length - 2 && p > CAMERA_CHAPTERS[i + 1].at) i += 1;
    const a = CAMERA_CHAPTERS[i];
    const b = CAMERA_CHAPTERS[i + 1];
    const raw = (p - a.at) / (b.at - a.at || 1);
    const t = raw * raw * (3 - 2 * raw); // smoothstep
    const sway = quality === "high" ? 1 : 0.35;
    desired.set(
      THREE.MathUtils.lerp(a.position[0], b.position[0], t) + scrollState.pointerX * 0.28 * sway + Math.sin(state.clock.elapsedTime * 0.22) * 0.03,
      THREE.MathUtils.lerp(a.position[1], b.position[1], t) - scrollState.pointerY * 0.1 * sway,
      THREE.MathUtils.lerp(a.position[2], b.position[2], t),
    );
    target.set(
      THREE.MathUtils.lerp(a.look[0], b.look[0], t),
      THREE.MathUtils.lerp(a.look[1], b.look[1], t),
      THREE.MathUtils.lerp(a.look[2], b.look[2], t),
    );
    camera.position.lerp(desired, Math.min(1, delta * 1.6));
    camera.lookAt(target);
  });
  return null;
}

function GoldStreaks({ quality }: { quality: SceneQuality }) {
  const group = useRef<THREE.Group>(null);
  const streaks = useMemo(
    () => Array.from({ length: quality === "high" ? 10 : 5 }, (_, i) => ({
      x: -3.6 + i * 0.85,
      y: 0.5 + (i % 4) * 0.62,
      z: -4.2 + (i % 3) * 1.4,
      speed: 0.12 + (i % 4) * 0.05,
      length: 0.55 + (i % 3) * 0.4,
    })),
    [quality],
  );
  useFrame((state) => {
    if (!group.current) return;
    const t = state.clock.elapsedTime;
    group.current.children.forEach((child, i) => {
      const s = streaks[i];
      child.position.x = s.x + Math.sin(t * s.speed + i) * 1.6;
      child.position.y = s.y + Math.cos(t * s.speed * 0.7 + i) * 0.3;
      (child as THREE.Mesh).scale.x = 0.6 + Math.abs(Math.sin(t * s.speed * 0.5 + i)) * 1.1;
    });
  });
  return (
    <group ref={group}>
      {streaks.map((s, i) => (
        <mesh key={i} position={[s.x, s.y, s.z]} rotation={[0, 0, 0.18]}>
          <boxGeometry args={[s.length, 0.014, 0.014]} />
          <meshBasicMaterial color="#d4af37" transparent opacity={0.6} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function LightBeams() {
  return (
    <group>
      {[
        { x: -2.2, z: -1.2, tilt: 0.12, o: 0.045 },
        { x: 0, z: -2.4, tilt: 0, o: 0.07 },
        { x: 2.4, z: -0.8, tilt: -0.14, o: 0.04 },
      ].map((beam, i) => (
        <mesh key={i} position={[beam.x, 3.2, beam.z]} rotation={[Math.PI + beam.tilt, 0, 0]}>
          <coneGeometry args={[0.95, 5.6, 24, 1, true]} />
          <meshBasicMaterial
            color="#ffd9a0"
            transparent
            opacity={beam.o}
            depthWrite={false}
            side={THREE.DoubleSide}
            blending={THREE.AdditiveBlending}
            toneMapped={false}
          />
        </mesh>
      ))}
    </group>
  );
}

function ZMonogram() {
  const group = useRef<THREE.Group>(null);
  useFrame((state) => {
    if (group.current) {
      group.current.rotation.y = Math.sin(state.clock.elapsedTime * 0.22) * 0.35;
      group.current.rotation.z = Math.sin(state.clock.elapsedTime * 0.16) * 0.04;
    }
  });
  const material = (
    <meshStandardMaterial color="#d4af37" emissive="#6b4f12" emissiveIntensity={0.9} metalness={0.92} roughness={0.2} toneMapped={false} />
  );
  return (
    <Float speed={1.1} rotationIntensity={0.2} floatIntensity={0.4}>
      <group ref={group} position={[0, 2.45, -4.6]} scale={1.15}>
        <mesh position={[0, 0.48, 0]}>{<boxGeometry args={[1.5, 0.13, 0.16]} />}{material}</mesh>
        <mesh position={[0, 0, 0]} rotation={[0, 0, -0.88]}><boxGeometry args={[0.13, 1.32, 0.16]} />{material}</mesh>
        <mesh position={[0, -0.48, 0]}><boxGeometry args={[1.5, 0.13, 0.16]} />{material}</mesh>
        <pointLight position={[0, 0, 0.6]} intensity={2.5} distance={4} color="#d4af37" />
      </group>
    </Float>
  );
}

function Chair({ position, rotation, dim = false }: { position: [number, number, number]; rotation: number; dim?: boolean }) {
  const color = dim ? "#100e0b" : "#17130e";
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh position={[0, 0.48, 0]}><boxGeometry args={[0.52, 0.09, 0.5]} /><meshStandardMaterial color={color} roughness={0.65} metalness={0.25} /></mesh>
      <mesh position={[0, 0.92, -0.22]}><boxGeometry args={[0.52, 0.75, 0.08]} /><meshStandardMaterial color={color} roughness={0.7} metalness={0.2} /></mesh>
      {[[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]].map(([x, z], i) => (
        <mesh key={i} position={[x, 0.24, z]}>
          <cylinderGeometry args={[0.025, 0.025, 0.48, 8]} />
          <meshStandardMaterial color="#3a3020" metalness={0.7} roughness={0.35} />
        </mesh>
      ))}
    </group>
  );
}

function DiningTable({ quality }: { quality: SceneQuality }) {
  const flame = useRef<THREE.Mesh>(null);
  useFrame((state) => {
    if (flame.current) {
      const s = 0.11 + Math.sin(state.clock.elapsedTime * 7) * 0.018;
      flame.current.scale.set(s, s * 1.5, s);
    }
  });
  return (
    <group position={[0, 0, -1.1]}>
      <mesh position={[0, 0.94, 0]}>
        <cylinderGeometry args={[1.12, 1.12, 0.08, 64]} />
        <meshStandardMaterial color="#15110c" metalness={0.78} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.47, 0]}>
        <cylinderGeometry args={[0.11, 0.16, 0.9, 24]} />
        <meshStandardMaterial color="#2a2418" metalness={0.85} roughness={0.3} />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.52, 0.58, 0.04, 48]} />
        <meshStandardMaterial color="#1c1810" metalness={0.8} roughness={0.35} />
      </mesh>
      {[-0.42, 0.42].map((x) => (
        <group key={x} position={[x, 1.0, 0.12]}>
          <mesh><cylinderGeometry args={[0.24, 0.24, 0.018, 40]} /><meshStandardMaterial color="#e8e3d6" roughness={0.4} /></mesh>
          <mesh position={[0, 0.02, 0]}><cylinderGeometry args={[0.16, 0.16, 0.012, 40]} /><meshStandardMaterial color="#f6f2e8" roughness={0.3} /></mesh>
        </group>
      ))}
      <mesh position={[0, 1.04, -0.28]}>
        <cylinderGeometry args={[0.06, 0.05, 0.18, 20]} />
        <meshStandardMaterial color="#d4af37" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0, 1.16, -0.28]}>
        <cylinderGeometry args={[0.035, 0.055, 0.12, 20]} />
        <meshStandardMaterial color="#f4e9cf" transparent opacity={0.4} roughness={0.1} />
      </mesh>
      <mesh position={[0.05, 1.06, 0.36]}><cylinderGeometry args={[0.045, 0.05, 0.2, 16]} /><meshStandardMaterial color="#efe6d2" roughness={0.8} /></mesh>
      <mesh ref={flame} position={[0.05, 1.2, 0.36]}><sphereGeometry args={[0.1, 12, 12]} /><meshBasicMaterial color="#ffb347" toneMapped={false} /></mesh>
      <pointLight position={[0.05, 1.25, 0.36]} intensity={1.8} distance={2.4} color="#ffb066" />
      <Chair position={[0, 0, 1.25]} rotation={Math.PI} />
      <Chair position={[0, 0, -1.25]} rotation={0} />
      {quality === "high" && (
        <>
          <Chair position={[-1.25, 0, 0.35]} rotation={-Math.PI / 2} dim />
          <Chair position={[1.25, 0, 0.35]} rotation={Math.PI / 2} dim />
        </>
      )}
    </group>
  );
}

function BackgroundTables() {
  return (
    <group position={[-3.6, 0, -3.8]} scale={0.72}>
      <mesh position={[0, 0.88, 0]}><cylinderGeometry args={[0.9, 0.9, 0.06, 40]} /><meshStandardMaterial color="#0f0d0a" metalness={0.6} roughness={0.4} /></mesh>
      <mesh position={[0, 0.42, 0]}><cylinderGeometry args={[0.08, 0.12, 0.82, 16]} /><meshStandardMaterial color="#1a160f" metalness={0.7} /></mesh>
      <Chair position={[0, 0, 1.05]} rotation={Math.PI} dim />
      <pointLight position={[0, 1.1, 0]} intensity={1.4} distance={3} color="#ffc27a" />
    </group>
  );
}

function Interior({ quality }: { quality: SceneQuality }) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
        <planeGeometry args={[40, 40]} />
        {quality === "high" ? (
          <MeshReflectorMaterial
            resolution={256}
            blur={[260, 80]}
            mixBlur={0.7}
            mixStrength={1.1}
            mirror={0.35}
            depthScale={0.4}
            minDepthThreshold={0.5}
            maxDepthThreshold={1.4}
            color="#0a0a0a"
            metalness={0.6}
            roughness={0.42}
          />
        ) : (
          <meshStandardMaterial color="#0b0b0b" metalness={0.6} roughness={0.34} />
        )}
      </mesh>
      <mesh position={[0, 3, -6]}><planeGeometry args={[24, 9]} /><meshStandardMaterial color="#0d0c0a" roughness={0.9} /></mesh>
      {Array.from({ length: 11 }, (_, i) => (
        <mesh key={i} position={[-5 + i, 2.4, -5.92]}>
          <boxGeometry args={[0.018, 4.6, 0.02]} />
          <meshStandardMaterial color="#d4af37" metalness={0.9} roughness={0.25} emissive="#3a2c0a" emissiveIntensity={0.5} />
        </mesh>
      ))}
      <mesh position={[0, 2.6, -5.9]}>
        <boxGeometry args={[3.2, 0.02, 0.02]} />
        <meshStandardMaterial color="#d4af37" metalness={0.9} roughness={0.2} emissive="#5a420d" emissiveIntensity={0.7} />
      </mesh>
    </group>
  );
}

function Lighting() {
  return (
    <>
      <ambientLight intensity={0.34} color="#fff1d8" />
      <hemisphereLight args={["#5a4630", "#080808", 0.5]} />
      <spotLight position={[0, 6, 0]} angle={0.65} penumbra={1} intensity={42} color="#ffd9a0" distance={15} />
      <pointLight position={[-2.4, 1.8, -1]} intensity={10} distance={7} color="#ffc27a" />
      <pointLight position={[2.6, 2.2, -2.5]} intensity={8} distance={7} color="#d4af37" />
      <pointLight position={[0, 1.2, 3]} intensity={3.5} distance={6} color="#ffe7bd" />
    </>
  );
}

export default function Scene3D({ quality = "high" }: { quality?: SceneQuality }) {
  const high = quality === "high";
  return (
    <Canvas
      className="!absolute inset-0"
      dpr={high ? [1, 1.5] : 1}
      gl={{ antialias: false, powerPreference: "high-performance", alpha: false }}
      camera={{ position: [0, 1.65, 5.2], fov: 44, near: 0.1, far: 60 }}
    >
      <color attach="background" args={["#080808"]} />
      <fog attach="fog" args={["#080808", 6, 19]} />
      <Lighting />
      <Interior quality={quality} />
      {high && <LightBeams />}
      <DiningTable quality={quality} />
      {high && <BackgroundTables />}
      {high && <ZMonogram />}
      <GoldStreaks quality={quality} />
      <Sparkles count={high ? 90 : 26} scale={[10, 5, 7]} size={high ? 1.8 : 1.4} speed={0.24} color="#d4af37" opacity={0.36} />
      <CameraRig quality={quality} />
      <AdaptiveDpr pixelated />
    </Canvas>
  );
}
