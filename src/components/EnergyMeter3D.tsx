import { Component, type ReactNode, useMemo, useRef } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface EnergyMeter3DProps {
  /** Projected or simulated month-end units */
  activeUnits: number;
  /** Selected slab cap (e.g. 200 or 300 kWh) */
  targetSlabUnits: number;
  /** Daily burn rate in kWh/day */
  dailyUnits: number;
  /** Whether the active projection crosses the cap */
  overCap: boolean;
}

class WebGLErrorBoundary extends Component<
  { fallback: ReactNode; children: ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

function MeterAssembly({
  fillRatio,
  burnSpeed,
  statusHex,
}: {
  fillRatio: number;
  burnSpeed: number;
  statusHex: string;
}) {
  const rootRef = useRef<THREE.Group>(null);
  const discRef = useRef<THREE.Group>(null);
  const outerRingRef = useRef<THREE.Mesh>(null);
  const coreMatRef = useRef<THREE.MeshStandardMaterial>(null);
  const ringMatRef = useRef<THREE.MeshStandardMaterial>(null);

  const targetColor = useMemo(() => new THREE.Color(statusHex), [statusHex]);
  const tickCount = 24;
  const activeTicks = Math.max(1, Math.min(tickCount, Math.round(fillRatio * tickCount)));

  const tickTransforms = useMemo(() => {
    return Array.from({ length: tickCount }, (_, i) => {
      const angle = Math.PI * 0.75 - (i / (tickCount - 1)) * Math.PI * 1.5;
      const radius = 1.58;
      return {
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius,
        rotZ: angle - Math.PI / 2,
      };
    });
  }, []);

  // Precision machined outer bezel notches (36 ticks)
  const bezelNotches = useMemo(() => {
    return Array.from({ length: 36 }, (_, i) => {
      const angle = (i / 36) * Math.PI * 2;
      const radius = 1.97;
      return {
        x: Math.cos(angle) * radius,
        y: Math.sin(angle) * radius,
        rotZ: angle - Math.PI / 2,
      };
    });
  }, []);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);

    // Smooth pointer-reactive tilt with gentle idle breathing
    if (rootRef.current) {
      const idleTilt = Math.sin(state.clock.elapsedTime * 0.65) * 0.035;
      const targetRotY = state.pointer.x * 0.3 + idleTilt;
      const targetRotX = -state.pointer.y * 0.22;
      rootRef.current.rotation.y = THREE.MathUtils.lerp(
        rootRef.current.rotation.y,
        targetRotY,
        dt * 4.2
      );
      rootRef.current.rotation.x = THREE.MathUtils.lerp(
        rootRef.current.rotation.x,
        targetRotX,
        dt * 4.2
      );
    }

    // Induction rotor spins proportionally to daily kWh burn rate
    if (discRef.current) {
      discRef.current.rotation.z -= dt * (0.42 + burnSpeed * 0.2);
    }

    // Subtle counter-rotation on precision flux ring
    if (outerRingRef.current) {
      outerRingRef.current.rotation.z += dt * 0.12;
    }

    // Smooth emissive color transition on slab state change
    if (coreMatRef.current) {
      coreMatRef.current.emissive.lerp(targetColor, dt * 5);
      coreMatRef.current.color.lerp(targetColor, dt * 5);
    }
    if (ringMatRef.current) {
      ringMatRef.current.emissive.lerp(targetColor, dt * 5);
    }
  });

  return (
    <group ref={rootRef} position={[0, -0.02, 0]}>
      {/* Machined brushed-titanium outer chassis bezel */}
      <mesh>
        <torusGeometry args={[1.9, 0.11, 28, 72]} />
        <meshStandardMaterial color="#334155" metalness={0.82} roughness={0.24} />
      </mesh>

      {/* Precision knurled outer notches */}
      {bezelNotches.map((n, idx) => (
        <mesh key={idx} position={[n.x, n.y, 0.05]} rotation={[0, 0, n.rotZ]}>
          <boxGeometry args={[0.025, 0.08, 0.04]} />
          <meshStandardMaterial color="#475569" metalness={0.85} roughness={0.28} />
        </mesh>
      ))}

      {/* Recessed matte-obsidian instrument dial */}
      <mesh position={[0, 0, -0.18]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1.82, 1.82, 0.14, 56]} />
        <meshStandardMaterial color="#0b1118" metalness={0.45} roughness={0.55} />
      </mesh>

      {/* Subtle counter-rotating luminous flux ring */}
      <mesh ref={outerRingRef} position={[0, 0, 0.04]}>
        <torusGeometry args={[1.26, 0.024, 16, 72]} />
        <meshStandardMaterial
          ref={ringMatRef}
          color="#1e293b"
          emissive={statusHex}
          emissiveIntensity={1.2}
          metalness={0.8}
          roughness={0.2}
        />
      </mesh>

      {/* Calibrated 24-segment slab load arc */}
      {tickTransforms.map((t, idx) => {
        const isLit = idx < activeTicks;
        const isCliffTick = idx === Math.round(tickCount * 0.72);
        const tickColor = isLit ? statusHex : isCliffTick ? '#f59e0b' : '#1e293b';
        return (
          <mesh key={idx} position={[t.x, t.y, 0.08]} rotation={[0, 0, t.rotZ]}>
            <boxGeometry args={[0.072, isCliffTick ? 0.28 : 0.2, 0.09]} />
            <meshStandardMaterial
              color={tickColor}
              emissive={isLit ? statusHex : isCliffTick ? '#f59e0b' : '#000000'}
              emissiveIntensity={isLit ? 1.25 : isCliffTick ? 0.55 : 0}
              metalness={0.55}
              roughness={0.28}
            />
          </mesh>
        );
      })}

      {/* Spinning LESCO induction rotor disc */}
      <group ref={discRef} position={[0, 0, 0.06]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.92, 0.92, 0.08, 48]} />
          <meshStandardMaterial color="#131e29" metalness={0.88} roughness={0.22} />
        </mesh>

        {/* 3 machined alloy rotor spokes */}
        {[0, (Math.PI * 2) / 3, (Math.PI * 4) / 3].map((angle, i) => (
          <mesh
            key={i}
            position={[Math.cos(angle) * 0.48, Math.sin(angle) * 0.48, 0.06]}
            rotation={[0, 0, angle]}
          >
            <boxGeometry args={[0.56, 0.065, 0.05]} />
            <meshStandardMaterial color="#94a3b8" metalness={0.88} roughness={0.2} />
          </mesh>
        ))}

        {/* Luminous rotor index marker */}
        <mesh position={[0.72, 0, 0.085]}>
          <boxGeometry args={[0.24, 0.105, 0.06]} />
          <meshStandardMaterial
            ref={coreMatRef}
            color={statusHex}
            emissive={statusHex}
            emissiveIntensity={1.8}
            roughness={0.18}
          />
        </mesh>
      </group>

      {/* Central machined spindle hub */}
      <mesh position={[0, 0, 0.14]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[0.23, 0.27, 0.16, 32]} />
        <meshStandardMaterial color="#334155" metalness={0.92} roughness={0.16} />
      </mesh>

      {/* Subtle translucent crystal instrument glass cover */}
      <mesh position={[0, 0, 0.24]} rotation={[Math.PI / 2, 0, 0]}>
        <cylinderGeometry args={[1.82, 1.82, 0.02, 48]} />
        <meshPhysicalMaterial
          color="#e2e8f0"
          transparent
          opacity={0.07}
          roughness={0.08}
          metalness={0.1}
          clearcoat={1}
          clearcoatRoughness={0.06}
        />
      </mesh>
    </group>
  );
}

export function EnergyMeter3D({
  activeUnits,
  targetSlabUnits,
  dailyUnits,
  overCap,
}: EnergyMeter3DProps) {
  const ratio = targetSlabUnits > 0 ? activeUnits / targetSlabUnits : 0;
  const nearCliff = !overCap && ratio >= 0.85;

  const statusHex = overCap ? '#f43f5e' : nearCliff ? '#f59e0b' : '#10b981';
  const clampedFill = Math.min(1, Math.max(0.06, ratio * 0.78));
  const burnSpeed = Math.min(18, Math.max(1, dailyUnits));

  const fallback = (
    <div className="flex h-full w-full items-center justify-center rounded-2xl bg-[#070c11]">
      <div className="num text-xs text-slate-400">
        {Math.round(ratio * 100)}% of {targetSlabUnits} kWh cap
      </div>
    </div>
  );

  return (
    <div
      className="relative h-[220px] w-full overflow-hidden rounded-2xl border border-white/[0.08] bg-gradient-to-b from-[#0d1620] to-[#060a0e] shadow-[inset_0_1px_0_0_rgba(255,255,255,0.06)] sm:h-[290px] lg:h-[310px]"
      aria-label={`Interactive 3D LESCO energy rotor at ${Math.round(ratio * 100)} percent of ${targetSlabUnits} kWh cap`}
    >
      <WebGLErrorBoundary fallback={fallback}>
        <Canvas
          camera={{ position: [0, 0, 5.65], fov: 44 }}
          dpr={[1, 1.5]}
          gl={{ antialias: true, alpha: true, powerPreference: 'high-performance' }}
        >
          <hemisphereLight args={['#cbd5e1', '#0f172a', 1.15]} />
          <directionalLight position={[4, 5, 6]} intensity={2.3} color="#f8fafc" />
          <pointLight position={[-3, -2, 3]} intensity={1.8} color={statusHex} />
          <pointLight position={[3, 2, 2]} intensity={1.1} color="#38bdf8" />
          <MeterAssembly
            fillRatio={clampedFill}
            burnSpeed={burnSpeed}
            statusHex={statusHex}
          />
        </Canvas>
      </WebGLErrorBoundary>

      <div className="pointer-events-none absolute top-3 left-3 flex items-center gap-2 rounded-md bg-[#070b0e]/85 px-2.5 py-1 text-[11px] text-slate-300 backdrop-blur-xs">
        <span
          className="h-2 w-2 rounded-full"
          style={{ backgroundColor: statusHex }}
        />
        <span className="num font-medium">{dailyUnits.toFixed(1)} kWh/day</span>
      </div>

      <div className="pointer-events-none absolute right-3 bottom-3 rounded-md bg-[#070b0e]/85 px-2.5 py-1 text-[11px] text-slate-300 backdrop-blur-xs">
        <span className="num font-medium" style={{ color: statusHex }}>
          {Math.round(ratio * 100)}%
        </span>{' '}
        of {targetSlabUnits} kWh cap
      </div>
    </div>
  );
}
