import { useRef, useState, type RefObject } from 'react';
import { useFrame } from '@react-three/fiber';
import { Html } from '@react-three/drei';
import type * as THREE from 'three';
import type { AmbientEmployee } from '@shared/types';

function lerpAngle(current: number, target: number, alpha: number): number {
  let diff = target - current;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  return current + diff * alpha;
}

export function AmbientAvatar({
  employee,
  htmlPortal,
}: {
  employee: AmbientEmployee;
  htmlPortal: RefObject<HTMLElement | null>;
}) {
  const [hovered, setHovered] = useState(false);

  const rootRef = useRef<THREE.Group>(null);
  const bodyRef = useRef<THREE.Group>(null);
  const leftLegRef = useRef<THREE.Mesh>(null);
  const rightLegRef = useRef<THREE.Mesh>(null);
  const leftArmRef = useRef<THREE.Mesh>(null);
  const rightArmRef = useRef<THREE.Mesh>(null);
  const headRef = useRef<THREE.Group>(null);

  useFrame(({ clock }, delta) => {
    const root = rootRef.current;
    if (!root) return;

    const alpha = Math.min(1, delta * 12);
    root.position.x += (employee.position.x - root.position.x) * alpha;
    root.position.z += (employee.position.z - root.position.z) * alpha;
    root.rotation.y = lerpAngle(root.rotation.y, employee.facingAngle, alpha);

    const t = clock.elapsedTime + employee.id.length * 0.7;
    const isWalking = employee.status === 'walking';
    const isWorking = employee.status === 'working';
    const isChatting = employee.status === 'chatting';

    if (bodyRef.current) {
      if (isWalking) {
        bodyRef.current.position.y = Math.abs(Math.sin(t * 8.5)) * 0.045;
      } else if (isWorking) {
        bodyRef.current.position.y = -0.12;
      } else {
        bodyRef.current.position.y = 0;
      }
    }

    if (leftLegRef.current && rightLegRef.current) {
      if (isWalking) {
        const swing = Math.sin(t * 8.5) * 0.5;
        leftLegRef.current.rotation.x = swing;
        rightLegRef.current.rotation.x = -swing;
      } else if (isWorking) {
        leftLegRef.current.rotation.x = -0.65;
        rightLegRef.current.rotation.x = -0.65;
      } else {
        leftLegRef.current.rotation.x = 0;
        rightLegRef.current.rotation.x = 0;
      }
    }

    if (leftArmRef.current && rightArmRef.current) {
      if (isWalking) {
        const swing = Math.sin(t * 8.5) * 0.42;
        leftArmRef.current.rotation.x = -swing;
        rightArmRef.current.rotation.x = swing;
      } else if (isWorking) {
        leftArmRef.current.rotation.x = -0.9 + Math.sin(t * 14) * 0.12;
        rightArmRef.current.rotation.x = -0.9 + Math.cos(t * 14) * 0.12;
      } else if (isChatting) {
        leftArmRef.current.rotation.x = -0.35 + Math.sin(t * 4) * 0.18;
        rightArmRef.current.rotation.x = -0.2;
      } else if (employee.status === 'coffee') {
        leftArmRef.current.rotation.x = 0;
        rightArmRef.current.rotation.x = -0.75;
      } else {
        leftArmRef.current.rotation.x = 0;
        rightArmRef.current.rotation.x = 0;
      }
    }

    if (headRef.current) {
      if (isChatting) {
        headRef.current.rotation.y = Math.sin(t * 2.2) * 0.12;
      } else {
        headRef.current.rotation.set(0, 0, 0);
      }
    }
  });

  return (
    <group
      ref={rootRef}
      position={[employee.position.x, 0, employee.position.z]}
      rotation={[0, employee.facingAngle, 0]}
      scale={[0.94, 0.94, 0.94]}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
      }}
      onPointerOut={() => setHovered(false)}
    >
      <group ref={bodyRef}>
        <mesh ref={leftLegRef} position={[-0.09, 0.25, 0]} castShadow>
          <boxGeometry args={[0.13, 0.46, 0.15]} />
          <meshStandardMaterial color="#334155" roughness={0.8} />
        </mesh>
        <mesh ref={rightLegRef} position={[0.09, 0.25, 0]} castShadow>
          <boxGeometry args={[0.13, 0.46, 0.15]} />
          <meshStandardMaterial color="#334155" roughness={0.8} />
        </mesh>

        <mesh position={[0, 0.7, 0]} castShadow>
          <boxGeometry args={[0.38, 0.46, 0.22]} />
          <meshStandardMaterial color={employee.shirtColor} roughness={0.65} />
        </mesh>

        <mesh ref={leftArmRef} position={[-0.25, 0.7, 0]} castShadow>
          <boxGeometry args={[0.11, 0.42, 0.13]} />
          <meshStandardMaterial color={employee.shirtColor} roughness={0.65} />
        </mesh>

        <group position={[0.25, 0.7, 0]}>
          <mesh ref={rightArmRef} castShadow>
            <boxGeometry args={[0.11, 0.42, 0.13]} />
            <meshStandardMaterial color={employee.shirtColor} roughness={0.65} />
          </mesh>
          {employee.status === 'coffee' && (
            <mesh position={[0, -0.14, 0.21]} castShadow>
              <cylinderGeometry args={[0.05, 0.045, 0.1, 10]} />
              <meshStandardMaterial color="#f8fafc" />
            </mesh>
          )}
        </group>

        <group ref={headRef} position={[0, 1.12, 0]}>
          <mesh castShadow>
            <boxGeometry args={[0.32, 0.32, 0.3]} />
            <meshStandardMaterial color={employee.skinTone} roughness={0.7} />
          </mesh>
          <mesh position={[-0.065, 0.02, 0.155]}>
            <boxGeometry args={[0.04, 0.04, 0.02]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
          <mesh position={[0.065, 0.02, 0.155]}>
            <boxGeometry args={[0.04, 0.04, 0.02]} />
            <meshStandardMaterial color="#0f172a" />
          </mesh>
          <mesh position={[0, 0.13, -0.02]} castShadow>
            <boxGeometry args={[0.35, 0.11, 0.33]} />
            <meshStandardMaterial color={employee.hairColor} roughness={0.75} />
          </mesh>
          {employee.accessory === 'glasses' && (
            <mesh position={[0, 0.02, 0.162]}>
              <boxGeometry args={[0.23, 0.05, 0.015]} />
              <meshStandardMaterial color="#1e293b" metalness={0.5} />
            </mesh>
          )}
          {employee.accessory === 'headphones' && (
            <group>
              <mesh position={[-0.18, 0.02, 0]}>
                <boxGeometry args={[0.045, 0.12, 0.11]} />
                <meshStandardMaterial color="#1e293b" />
              </mesh>
              <mesh position={[0.18, 0.02, 0]}>
                <boxGeometry args={[0.045, 0.12, 0.11]} />
                <meshStandardMaterial color="#1e293b" />
              </mesh>
            </group>
          )}
          {employee.accessory === 'cap' && (
            <mesh position={[0, 0.17, 0.08]}>
              <boxGeometry args={[0.34, 0.05, 0.22]} />
              <meshStandardMaterial color="#334155" />
            </mesh>
          )}
        </group>
      </group>

      {/* Lightweight hover-only tooltip so ambient staff never clutter core AI badges */}
      <Html
        position={[0, 1.68, 0]}
        center
        distanceFactor={15}
        zIndexRange={[18, 10]}
        portal={htmlPortal as RefObject<HTMLElement>}
      >
        {hovered && (
          <div
            className="pointer-events-none select-none px-2 py-0.5 rounded text-[11px] whitespace-nowrap"
            style={{
              backgroundColor: 'var(--bg-panel)',
              color: 'var(--text-secondary)',
              border: '1px solid var(--border-subtle)',
            }}
          >
            {employee.name} ({employee.departmentLabel}, Non-Task)
          </div>
        )}
      </Html>
    </group>
  );
}
