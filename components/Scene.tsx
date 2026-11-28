"use client";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";

function Shape({ animate }: { animate: boolean }) {
  const g = useRef<THREE.Group>(null!);
  const { viewport } = useThree();
  const scale = Math.min(1, viewport.width / 5); // shrinks on narrow screens
  useFrame((s, dt) => {
    if (!animate) return;
    g.current.rotation.y += dt * 0.15;
    g.current.rotation.x += dt * 0.05;
    g.current.position.x = THREE.MathUtils.lerp(g.current.position.x, s.pointer.x * 0.4, 0.05);
    g.current.position.y = THREE.MathUtils.lerp(g.current.position.y, s.pointer.y * 0.3, 0.05);
  });
  return (
    <group ref={g} scale={scale}>
      <mesh><icosahedronGeometry args={[1.5, 1]} /><meshBasicMaterial color="#6a6aff" wireframe /></mesh>
      <mesh scale={0.6}><icosahedronGeometry args={[1.5, 0]} /><meshBasicMaterial color="#6a6aff" wireframe transparent opacity={0.5} /></mesh>
    </group>
  );
}

export default function Scene() {
  const wrap = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  const [reduce, setReduce] = useState(false);
  useEffect(() => {
    setReduce(matchMedia("(prefers-reduced-motion: reduce)").matches);
    const io = new IntersectionObserver(([e]) => setVisible(e.isIntersecting));
    io.observe(wrap.current!);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={wrap} className="scene" aria-hidden="true">
      <Canvas dpr={[1, 1.5]} frameloop={visible && !reduce ? "always" : "demand"}
        camera={{ position: [0, 0, 5], fov: 45 }} gl={{ alpha: true, powerPreference: "low-power" }}>
        <Shape animate={!reduce} />
      </Canvas>
    </div>
  );
}
