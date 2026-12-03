"use client";

import { useEffect, useRef, useState } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Float, Sparkles } from "@react-three/drei";
import * as THREE from "three";
import { prefersReducedMotion } from "./scroll-state";

function Rings() {
  const group = useRef<THREE.Group>(null);
  useFrame((state, delta) => {
    if (!group.current) return;
    group.current.rotation.y += delta * 0.12;
    group.current.rotation.x = Math.sin(state.clock.elapsedTime * 0.18) * 0.24;
  });
  return (
    <group ref={group}>
      {[
        { radius: 1.35, tube: 0.016, rot: [0.3, 0.2, 0] as [number, number, number], opacity: 0.75 },
        { radius: 1.05, tube: 0.012, rot: [1.1, 0.5, 0.4] as [number, number, number], opacity: 0.5 },
        { radius: 1.7, tube: 0.01, rot: [0.8, -0.4, 0.2] as [number, number, number], opacity: 0.35 },
      ].map((ring, i) => (
        <mesh key={i} rotation={ring.rot}>
          <torusGeometry args={[ring.radius, ring.tube, 12, 96]} />
          <meshBasicMaterial color="#d4af37" transparent opacity={ring.opacity} toneMapped={false} />
        </mesh>
      ))}
    </group>
  );
}

function Core() {
  const mesh = useRef<THREE.Mesh>(null);
  useFrame((state, delta) => {
    if (!mesh.current) return;
    mesh.current.rotation.y += delta * 0.25;
    mesh.current.rotation.z += delta * 0.08;
    const s = 1 + Math.sin(state.clock.elapsedTime * 0.8) * 0.05;
    mesh.current.scale.setScalar(s);
  });
  return (
    <mesh ref={mesh}>
      <icosahedronGeometry args={[0.48, 1]} />
      <meshStandardMaterial color="#1a150d" metalness={0.9} roughness={0.22} emissive="#6b4f12" emissiveIntensity={0.5} flatShading />
    </mesh>
  );
}

function Scene() {
  return (
    <Canvas
      className="!absolute inset-0"
      dpr={1}
      gl={{ antialias: false, alpha: true, powerPreference: "high-performance" }}
      camera={{ position: [0, 0, 4.2], fov: 45 }}
    >
      <ambientLight intensity={0.6} color="#ffe6b8" />
      <pointLight position={[2, 2, 3]} intensity={12} distance={9} color="#d4af37" />
      <pointLight position={[-2, -1, 2]} intensity={6} distance={8} color="#ffb066" />
      <Float speed={1.4} rotationIntensity={0.3} floatIntensity={0.6}>
        <group>
          <Core />
          <Rings />
        </group>
      </Float>
      <Sparkles count={34} scale={[5, 4, 3]} size={1.6} speed={0.3} color="#d4af37" opacity={0.28} />
    </Canvas>
  );
}

/** Mounts a lightweight WebGL accent only while its section is visible. */
export function SectionScene({ className = "" }: { className?: string }) {
  const host = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(false);
  const [enabled, setEnabled] = useState(false);

  useEffect(() => {
    if (prefersReducedMotion()) return;
    setEnabled(true);
  }, []);

  useEffect(() => {
    const node = host.current;
    if (!node || !enabled) return;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: "120px" },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [enabled]);

  return (
    <div ref={host} className={`pointer-events-none absolute inset-0 ${className}`} aria-hidden="true">
      {enabled && visible ? <Scene /> : null}
    </div>
  );
}
