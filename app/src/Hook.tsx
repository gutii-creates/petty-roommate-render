import React from 'react';
import {AbsoluteFill, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';

// ---------- timing helpers (acting-preset style: anticipation, overshoot, idle) ----------
export const clamp01 = (v: number) => Math.max(0, Math.min(1, v));
export const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
export const easeOut = (x: number) => 1 - Math.pow(1 - x, 3);
export const easeInOut = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2);
export const backOut = (x: number) => { const c = 0.65; const u = x - 1; return 1 + (c + 1) * u * u * u + c * u * u; };
export const lerp = (a: number, b: number, x: number) => a + (b - a) * x;

// glossy clay material
export const Clay: React.FC<{color: string; rough?: number}> = ({color, rough = 0.32}) => (
  <meshPhysicalMaterial color={color} roughness={rough} clearcoat={0.75} clearcoatRoughness={0.35} />
);

export type Pose = {
  x: number; y: number; rotY: number; squashX: number; squashY: number;
  headTilt: number; headTurn: number;
  eyeOpen: number; eyeScale: number; pupilX: number; pupilY: number;
  browY: number; browAngry: number; mouth: 'closed' | 'o' | 'frown' | 'grin' | 'smirk';
  mouthScale: number;
  armL: number; armR: number; armLZ: number; armRZ: number;
  legL: number; legR: number;
};

export const Eye: React.FC<{x: number; open: number; scale: number; px: number; py: number}> = ({x, open, scale, px, py}) => open < 0.3 ? (
  <mesh position={[x, 0.16, 0.62]} rotation={[0.15, 0, Math.PI]} scale={[scale, scale * 0.6, 1]}>
    <torusGeometry args={[0.11, 0.028, 8, 20, Math.PI]} />
    <Clay color="#3a2418" rough={0.5} />
  </mesh>
) : (
  <group position={[x, 0.16, 0.60]} scale={[scale, Math.max(0.08, open) * scale, scale]}>
    <mesh castShadow>
      <sphereGeometry args={[0.135, 24, 18]} />
      <meshPhysicalMaterial color="#ffffff" roughness={0.15} clearcoat={1} />
    </mesh>
    <mesh position={[px, py, 0.105]}>
      <sphereGeometry args={[0.062, 20, 14]} />
      <meshPhysicalMaterial color="#2b1a12" roughness={0.1} clearcoat={1} />
    </mesh>
    <mesh position={[px + 0.025, py + 0.03, 0.155]}>
      <sphereGeometry args={[0.02, 10, 8]} />
      <meshBasicMaterial color="#ffffff" />
    </mesh>
  </group>
);

export const Mouth: React.FC<{kind: Pose['mouth']; s: number}> = ({kind, s}) => {
  if (kind === 'o') return (
    <mesh position={[0, -0.22, 0.62]} scale={[s, s * 1.25, 0.5]}>
      <sphereGeometry args={[0.11, 20, 14]} />
      <Clay color="#5b2418" rough={0.5} />
    </mesh>
  );
  if (kind === 'frown') return (
    <mesh position={[0, -0.27, 0.66]} rotation={[0.25, 0, 0]} scale={[s, s, 1]}>
      <torusGeometry args={[0.13, 0.032, 10, 24, Math.PI]} />
      <Clay color="#5b2418" rough={0.5} />
    </mesh>
  );
  if (kind === 'grin') return (
    <group position={[0, -0.20, 0.60]} scale={[s, s, 1]}>
      <mesh rotation={[0.2, 0, Math.PI]}>
        <torusGeometry args={[0.15, 0.045, 10, 24, Math.PI]} />
        <Clay color="#5b2418" rough={0.5} />
      </mesh>
      <mesh position={[0, -0.035, 0.01]} scale={[1, 0.55, 0.4]}>
        <sphereGeometry args={[0.11, 16, 12]} />
        <Clay color="#ffffff" rough={0.25} />
      </mesh>
    </group>
  );
  if (kind === 'smirk') return (
    <mesh position={[0.05, -0.24, 0.61]} rotation={[0.2, 0, Math.PI + 0.5]} scale={[s, s * 0.7, 1]}>
      <torusGeometry args={[0.11, 0.03, 10, 24, Math.PI * 0.8]} />
      <Clay color="#5b2418" rough={0.5} />
    </mesh>
  );
  return (
    <mesh position={[0, -0.24, 0.62]} rotation={[0, 0, Math.PI]} scale={[s, s * 0.55, 1]}>
      <torusGeometry args={[0.09, 0.028, 10, 24, Math.PI]} />
      <Clay color="#5b2418" rough={0.5} />
    </mesh>
  );
};

export const Arm: React.FC<{side: 1 | -1; rotX: number; rotZ: number; color: string; sleeve: string}> = ({side, rotX, rotZ, color, sleeve}) => (
  <group position={[side * 0.66, 0.12, 0.08]} rotation={[rotX, 0, side * rotZ]}>
    <mesh position={[0, -0.10, 0]} castShadow>
      <capsuleGeometry args={[0.14, 0.16, 6, 14]} />
      <Clay color={sleeve} />
    </mesh>
    <mesh position={[0, -0.38, 0]} castShadow>
      <capsuleGeometry args={[0.105, 0.22, 6, 14]} />
      <Clay color={color} />
    </mesh>
    <mesh position={[0, -0.62, 0]} castShadow>
      <sphereGeometry args={[0.13, 18, 14]} />
      <Clay color={color} />
    </mesh>
  </group>
);

export const Leg: React.FC<{side: 1 | -1; rotX: number; color: string; shoe: string}> = ({side, rotX, color, shoe}) => (
  <group position={[side * 0.28, -0.78, 0]} rotation={[rotX, 0, 0]}>
    <mesh position={[0, -0.16, 0]} castShadow>
      <capsuleGeometry args={[0.13, 0.18, 6, 14]} />
      <Clay color={color} />
    </mesh>
    <mesh position={[0, -0.36, 0.09]} scale={[1, 0.62, 1.5]} castShadow>
      <sphereGeometry args={[0.16, 18, 14]} />
      <Clay color={shoe} />
    </mesh>
  </group>
);

export const Brows: React.FC<{y: number; angry: number; color: string}> = ({y, angry, color}) => (
  <group position={[0, 0.42 + y, 0.60]}>
    {([-1, 1] as const).map((s) => (
      <mesh key={s} position={[s * 0.24, -angry * 0.03, 0]} rotation={[0, 0, s * (-0.12 - angry * 0.55)]} scale={[1, 1, 0.6]}>
        <capsuleGeometry args={[0.035, 0.16, 4, 10]} />
        <Clay color={color} rough={0.55} />
      </mesh>
    ))}
  </group>
);

export const Pip: React.FC<{p: Pose}> = ({p}) => (
  <group position={[p.x, p.y, 0.38]} rotation={[0, p.rotY, 0]} scale={[p.squashX, p.squashY, 1]}>
    <Leg side={-1} rotX={p.legL} color="#f5821f" shoe="#26355e" />
    <Leg side={1} rotX={p.legR} color="#f5821f" shoe="#26355e" />
    {/* body blob */}
    <mesh position={[0, 0, 0]} scale={[1, 1.08, 0.92]} castShadow>
      <sphereGeometry args={[0.74, 40, 30]} />
      <Clay color="#f5821f" />
    </mesh>
    {/* navy hoodie lower shell */}
    <mesh position={[0, -0.06, 0.015]} scale={[1.015, 1.09, 0.935]} castShadow>
      <sphereGeometry args={[0.74, 40, 30, 0, Math.PI * 2, Math.PI * 0.52, Math.PI * 0.48]} />
      <Clay color="#26355e" rough={0.45} />
    </mesh>
    {/* belly opening */}
    <mesh position={[0, -0.34, 0.55]} scale={[0.72, 0.95, 0.42]}>
      <sphereGeometry args={[0.42, 28, 20]} />
      <Clay color="#ffb25e" />
    </mesh>
    <Arm side={-1} rotX={p.armL} rotZ={p.armLZ} color="#f5821f" sleeve="#26355e" />
    <Arm side={1} rotX={p.armR} rotZ={p.armRZ} color="#f5821f" sleeve="#26355e" />
    <group position={[0, 0.28, 0]} rotation={[p.headTilt, p.headTurn, 0]}>
      <Eye x={-0.24} open={p.eyeOpen} scale={p.eyeScale} px={p.pupilX} py={p.pupilY} />
      <Eye x={0.24} open={p.eyeOpen} scale={p.eyeScale} px={p.pupilX} py={p.pupilY} />
      <Brows y={p.browY} angry={p.browAngry} color="#7a3b12" />
      {/* freckles */}
      {([-1, 1] as const).map((s) => (
        <group key={s}>
          {[0, 1, 2].map((i) => (
            <mesh key={i} position={[s * (0.40 + i * 0.07), -0.10 - (i % 2) * 0.05, 0.56]} scale={[1, 1, 0.35]}>
              <sphereGeometry args={[0.022, 8, 8]} />
              <Clay color="#a85a1e" rough={0.6} />
            </mesh>
          ))}
        </group>
      ))}
      <mesh position={[-0.47, -0.16, 0.48]} scale={[1, 0.7, 0.4]}>
        <sphereGeometry args={[0.11, 16, 12]} />
        <Clay color="#ff9d5c" />
      </mesh>
      <mesh position={[0.47, -0.16, 0.48]} scale={[1, 0.7, 0.4]}>
        <sphereGeometry args={[0.11, 16, 12]} />
        <Clay color="#ff9d5c" />
      </mesh>
      <Mouth kind={p.mouth} s={p.mouthScale} />
      {/* beanie */}
      <mesh position={[0, 0.52, -0.02]} rotation={[-0.12, 0, 0.06]} scale={[1, 0.82, 0.95]} castShadow>
        <sphereGeometry args={[0.53, 36, 24, 0, Math.PI * 2, 0, Math.PI * 0.52]} />
        <Clay color="#0e7c86" rough={0.55} />
      </mesh>
      <mesh position={[0, 0.55, 0]} rotation={[Math.PI / 2 - 0.12, 0, 0]} scale={[1, 0.95, 1]} castShadow>
        <torusGeometry args={[0.45, 0.065, 14, 36]} />
        <Clay color="#0a5f68" rough={0.55} />
      </mesh>
      <mesh position={[0.08, 0.98, -0.05]} castShadow>
        <sphereGeometry args={[0.17, 20, 16]} />
        <Clay color="#f4f1de" rough={0.7} />
      </mesh>
    </group>
  </group>
);

export const Milo: React.FC<{p: Pose}> = ({p}) => (
  <group position={[p.x, p.y, 0]} rotation={[0, p.rotY, 0]} scale={[p.squashX, p.squashY, 1]}>
    <Leg side={-1} rotX={p.legL} color="#b8a6e8" shoe="#f4f1de" />
    <Leg side={1} rotX={p.legR} color="#b8a6e8" shoe="#f4f1de" />
    {/* tall capsule body */}
    <mesh position={[0, 0.08, 0]} scale={[0.92, 1, 0.88]} castShadow>
      <capsuleGeometry args={[0.66, 0.62, 10, 32]} />
      <Clay color="#b8a6e8" />
    </mesh>
    {/* mint pajama shell */}
    <mesh position={[0, -0.02, 0.012]} scale={[0.935, 1.01, 0.895]} castShadow>
      <capsuleGeometry args={[0.66, 0.5, 10, 32]} />
      <Clay color="#9fe3c0" rough={0.45} />
    </mesh>
    {/* face patch so lavender head shows above pajama */}
    <mesh position={[0, 0.52, 0.10]} scale={[0.94, 0.9, 0.9]} castShadow>
      <sphereGeometry args={[0.62, 36, 26]} />
      <Clay color="#b8a6e8" />
    </mesh>
    {/* pajama stripes + buttons */}
    {[-0.55, -0.28, -0.01].map((yy) => (
      <mesh key={yy} position={[0, yy, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[0.94, 0.9, 1]}>
        <torusGeometry args={[0.62, 0.035, 10, 36]} />
        <Clay color="#ffffff" rough={0.5} />
      </mesh>
    ))}
    {[0.18, -0.08, -0.34].map((yy) => (
      <mesh key={yy} position={[0, yy, 0.60]}>
        <sphereGeometry args={[0.045, 12, 10]} />
        <Clay color="#0e7c86" />
      </mesh>
    ))}
    <Arm side={-1} rotX={p.armL} rotZ={p.armLZ} color="#b8a6e8" sleeve="#9fe3c0" />
    <Arm side={1} rotX={p.armR} rotZ={p.armRZ} color="#b8a6e8" sleeve="#9fe3c0" />
    <group position={[0, 0.52, 0.10]} rotation={[p.headTilt, p.headTurn, 0]}>
      <Eye x={-0.23} open={p.eyeOpen} scale={p.eyeScale} px={p.pupilX} py={p.pupilY} />
      <Eye x={0.23} open={p.eyeOpen} scale={p.eyeScale} px={p.pupilX} py={p.pupilY} />
      <Brows y={p.browY} angry={p.browAngry} color="#4a3577" />
      <mesh position={[-0.44, -0.16, 0.46]} scale={[1, 0.7, 0.4]}>
        <sphereGeometry args={[0.10, 16, 12]} />
        <Clay color="#cdbcf2" />
      </mesh>
      <mesh position={[0.44, -0.16, 0.46]} scale={[1, 0.7, 0.4]}>
        <sphereGeometry args={[0.10, 16, 12]} />
        <Clay color="#cdbcf2" />
      </mesh>
      <Mouth kind={p.mouth} s={p.mouthScale} />
      {/* messy dark-purple tuft */}
      {[[0, 0.62, 0, 0.2], [-0.22, 0.56, 0.05, -0.5], [0.24, 0.57, -0.02, 0.55], [0.05, 0.68, -0.14, 0.1]].map(([x, y, z, r], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[0, 0, r]} castShadow>
          <capsuleGeometry args={[0.11, 0.24, 6, 14]} />
          <Clay color="#4a3577" rough={0.5} />
        </mesh>
      ))}
    </group>
  </group>
);

export const Bottle: React.FC<{juice: number; pos: [number, number, number]; rotZ: number; rotX: number}> = ({juice, pos, rotZ, rotX}) => (
  <group position={pos} rotation={[rotX, 0, rotZ]} scale={[1.22, 1.22, 1.22]}>
    {/* juice inside, level drops */}
    <mesh position={[0, -0.30 + 0.30 * juice, 0]} scale={[1, Math.max(0.03, juice), 1]}>
      <cylinderGeometry args={[0.145, 0.145, 0.60, 24]} />
      <meshPhysicalMaterial color="#ff8c1a" roughness={0.15} clearcoat={0.6} emissive="#7a3400" emissiveIntensity={0.25} />
    </mesh>
    <mesh castShadow>
      <cylinderGeometry args={[0.165, 0.165, 0.66, 28]} />
      <meshPhysicalMaterial color="#a8d8ee" transparent opacity={0.5} roughness={0.05} clearcoat={1} />
    </mesh>
    <mesh position={[0, 0.42, 0]}>
      <cylinderGeometry args={[0.07, 0.15, 0.20, 24]} />
      <meshPhysicalMaterial color="#a8d8ee" transparent opacity={0.55} roughness={0.05} clearcoat={1} />
    </mesh>
    <mesh position={[0, 0.55, 0]}>
      <cylinderGeometry args={[0.075, 0.075, 0.09, 20]} />
      <Clay color="#0e7c86" />
    </mesh>
    {/* label */}
    <mesh position={[0, -0.05, 0.16]} scale={[1, 1, 0.3]}>
      <sphereGeometry args={[0.055, 14, 10]} />
      <Clay color="#ff8c1a" />
    </mesh>
  </group>
);

export const Kitchen: React.FC<{fridgeGlow: number}> = ({fridgeGlow}) => (
  <group>
    {/* floor */}
    <mesh position={[0, -1.28, 1.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <planeGeometry args={[14, 10]} />
      <meshStandardMaterial color="#8a5a3b" roughness={0.8} />
    </mesh>
    {[-3, -1.8, -0.6, 0.6, 1.8, 3].map((x) => (
      <mesh key={x} position={[x, -1.27, 1.2]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[0.06, 10]} />
        <meshStandardMaterial color="#6f4527" roughness={0.9} />
      </mesh>
    ))}
    {/* rug */}
    <mesh position={[0, -1.26, 0.7]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[1.9, 36]} />
      <meshStandardMaterial color="#b5443c" roughness={0.95} />
    </mesh>
    <mesh position={[0, -1.255, 0.7]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[1.45, 36]} />
      <meshStandardMaterial color="#d98a4b" roughness={0.95} />
    </mesh>
    {/* back wall */}
    <mesh position={[0, 1.6, -2.3]} receiveShadow>
      <planeGeometry args={[14, 7]} />
      <meshStandardMaterial color="#f2d8ae" roughness={0.95} />
    </mesh>
    {/* tiles band */}
    <mesh position={[0, 0.55, -2.28]} receiveShadow>
      <planeGeometry args={[14, 1.5]} />
      <meshStandardMaterial color="#7fb8a4" roughness={0.6} />
    </mesh>
    {/* window left */}
    <group position={[-2.15, 2.15, -2.25]}>
      <mesh><boxGeometry args={[1.5, 1.7, 0.08]} /><Clay color="#5b3a24" rough={0.6} /></mesh>
      <mesh position={[0, 0, 0.05]}><planeGeometry args={[1.3, 1.5]} />
        <meshStandardMaterial color="#20355e" emissive="#16264a" emissiveIntensity={0.7} roughness={0.3} /></mesh>
      <mesh position={[0.32, 0.42, 0.07]}><circleGeometry args={[0.16, 24]} /><meshBasicMaterial color="#f7ead0" /></mesh>
      {[[-0.4, 0.5], [-0.15, 0.1], [0.45, -0.3], [-0.45, -0.45]].map(([x, y], i) => (
        <mesh key={i} position={[x, y, 0.07]}><circleGeometry args={[0.03, 10]} /><meshBasicMaterial color="#ffffff" /></mesh>
      ))}
      <mesh position={[0, 0, 0.06]}><boxGeometry args={[0.07, 1.5, 0.03]} /><Clay color="#5b3a24" rough={0.6} /></mesh>
      <mesh position={[0, 0, 0.06]}><boxGeometry args={[1.3, 0.07, 0.03]} /><Clay color="#5b3a24" rough={0.6} /></mesh>
    </group>
    {/* counter left */}
    <group position={[-2.2, -0.55, -1.55]}>
      <mesh castShadow receiveShadow><boxGeometry args={[2.3, 1.45, 1.1]} /><Clay color="#3e6b5e" rough={0.55} /></mesh>
      <mesh position={[0, 0.78, 0]} castShadow><boxGeometry args={[2.45, 0.12, 1.25]} /><Clay color="#e8c184" rough={0.4} /></mesh>
      {[-0.55, 0.55].map((x) => (
        <mesh key={x} position={[x, 0.05, 0.57]}><boxGeometry args={[0.9, 1.1, 0.04]} /><Clay color="#356052" rough={0.55} /></mesh>
      ))}
      {/* jars + plant on counter */}
      <mesh position={[-0.75, 1.05, -0.15]} castShadow><cylinderGeometry args={[0.17, 0.17, 0.42, 20]} /><Clay color="#e2725b" /></mesh>
      <mesh position={[-0.3, 0.98, -0.2]} castShadow><cylinderGeometry args={[0.14, 0.14, 0.3, 20]} /><Clay color="#f4d35e" /></mesh>
      <mesh position={[0.72, 0.97, -0.1]} castShadow><cylinderGeometry args={[0.16, 0.12, 0.26, 18]} /><Clay color="#b5443c" /></mesh>
      {[0, 1, 2, 3, 4].map((i) => (
        <mesh key={i} position={[0.72 + Math.sin(i * 1.26) * 0.13, 1.28, -0.1 + Math.cos(i * 1.26) * 0.13]} rotation={[Math.cos(i * 1.26) * 0.6, 0, Math.sin(i * 1.26) * 0.6]} castShadow>
          <capsuleGeometry args={[0.05, 0.22, 4, 10]} /><Clay color="#3f9155" rough={0.5} />
        </mesh>
      ))}
    </group>
    {/* shelf + mugs */}
    <group position={[0.15, 2.75, -2.15]}>
      <mesh castShadow><boxGeometry args={[2.2, 0.09, 0.45]} /><Clay color="#8a5a3b" rough={0.55} /></mesh>
      {[-0.8, -0.35, 0.15, 0.65].map((x, i) => (
        <mesh key={x} position={[x, 0.24, 0]} castShadow>
          <cylinderGeometry args={[0.13, 0.11, 0.38, 18]} />
          <Clay color={['#e2725b', '#f4d35e', '#7fb8a4', '#5b8e7d'][i]} />
        </mesh>
      ))}
    </group>
    {/* mint fridge, door open */}
    <group position={[1.78, 0.55, -1.45]}>
      <mesh castShadow receiveShadow><boxGeometry args={[1.65, 3.7, 1.25]} /><Clay color="#8fd0b8" rough={0.28} /></mesh>
      <mesh position={[0, 0.1, 0.64]}><planeGeometry args={[1.35, 3.3]} />
        <meshStandardMaterial color="#eafaf2" emissive="#bfe8d4" emissiveIntensity={0.55 * fridgeGlow} roughness={0.4} /></mesh>
      {[-1.05, -0.25, 0.55, 1.3].map((y) => (
        <mesh key={y} position={[0, y, 0.66]}><boxGeometry args={[1.3, 0.05, 0.05]} /><Clay color="#cfe8da" rough={0.4} /></mesh>
      ))}
      {[[-0.4, -0.8], [0.1, -0.82], [0.45, 0.32], [-0.35, 0.8], [0.3, 1.55]].map(([x, y], i) => (
        <mesh key={i} position={[x, y, 0.68]} castShadow>
          <cylinderGeometry args={[0.11, 0.11, 0.34, 16]} />
          <Clay color={['#ff8c1a', '#e2725b', '#f4d35e', '#7fb8a4', '#ffffff'][i]} />
        </mesh>
      ))}
      {/* open door */}
      <group position={[0.83, 0, 0.62]} rotation={[0, -1.95, 0]}>
        <mesh position={[0.72, 0, 0]} castShadow><boxGeometry args={[1.45, 3.55, 0.14]} /><Clay color="#7cc4a8" rough={0.28} /></mesh>
        <mesh position={[0.72, 0, -0.09]}><planeGeometry args={[1.2, 3.2]} /><Clay color="#dff2e7" rough={0.4} /></mesh>
        <mesh position={[1.32, 0.2, 0.16]}><capsuleGeometry args={[0.045, 0.7, 4, 10]} /><Clay color="#5b8e7d" /></mesh>
      </group>
      <mesh position={[-0.4, 1.62, 0.66]} rotation={[0, 0, 0.15]}><planeGeometry args={[0.34, 0.42]} /><Clay color="#fff3d6" rough={0.7} /></mesh>
    </group>
    {/* pendant lamp */}
    <group position={[0, 3.9, 0.4]}>
      <mesh position={[0, 0.7, 0]}><cylinderGeometry args={[0.025, 0.025, 1.4, 8]} /><Clay color="#333333" rough={0.6} /></mesh>
      <mesh castShadow><coneGeometry args={[0.55, 0.55, 28, 1, true]} /><Clay color="#e2725b" rough={0.4} /></mesh>
      <mesh position={[0, -0.22, 0]}><sphereGeometry args={[0.14, 16, 12]} />
        <meshStandardMaterial color="#ffd98a" emissive="#ffb84d" emissiveIntensity={2.2} /></mesh>
    </group>
  </group>
);

export const Hook: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;

  // ----- MILO: chug 0-3.7, caught 3.7+ -----
  const gulp = Math.max(0, Math.sin(t * 6.8)) * easeInOut(seg(t, 0, 0.4)) * (1 - easeInOut(seg(t, 3.25, 3.7)));
  const lower = easeInOut(seg(t, 3.7, 4.35));
  const miloIdle = Math.sin(t * 2.2) * 0.012;
  const tremble = 0; // tremble frekuensi tinggi dihapus: sumber jedak-jeduk
  const milo: Pose = {
    x: 0.72 + tremble, y: 0.02 + miloIdle - gulp * 0.02, rotY: -0.18 + lower * 0.1,
    squashX: 1 + gulp * 0.017, squashY: 1 - gulp * 0.02 + lower * 0.01,
    headTilt: lerp(-0.42, 0.06, lower) + gulp * 0.025,
    headTurn: lerp(0.1, -0.38, easeOut(seg(t, 3.75, 4.1))),
    eyeOpen: lerp(0.16, 1, easeInOut(seg(t, 3.6, 4.05))),
    eyeScale: lerp(1, 1.18, backOut(seg(t, 3.6, 4.1))),
    pupilX: lerp(0, -0.05, seg(t, 3.75, 4.0)), pupilY: 0.01,
    browY: lerp(0.02, 0.13, seg(t, 3.7, 4.0)), browAngry: 0,
    mouth: t < 3.7 ? 'o' : t < 5.0 ? 'o' : 'grin',
    mouthScale: t < 3.7 ? 0.72 : t < 5.0 ? 0.8 : 0.75,
    armL: lerp(-0.25, -0.5, lower), armLZ: 0.35,
    armR: lerp(-0.35, -0.55, lower), armRZ: lerp(-1.95, 0.4, lower),
    legL: 0.05, legR: -0.05,
  };
  const juice = lerp(0.92, 0.22, easeInOut(seg(t, 0.15, 3.6)));
  const bottlePos: [number, number, number] = [
    lerp(1.17, 1.42, lower),
    lerp(0.76, 0.02, lower) + gulp * 0.015,
    lerp(0.85, 0.78, lower),
  ];
  const bottleRotZ = lerp(1.95, 0.15, lower);
  const bottleRotX = lerp(-0.35, 0.1, lower);
  // drip after caught
  const dripP = seg(t, 4.5, 5.15);
  const dripY = lerp(0.95, -1.15, dripP * dripP);
  // sweat drop
  const sweatP = seg(t, 5.0, 6.6);

  // ----- PIP: walks in 2.0-3.6, shock, then angry point -----
  const walkP = easeInOut(seg(t, 2.0, 3.6));
  const walking = easeInOut(seg(t, 2.0, 2.4)) * (1 - easeInOut(seg(t, 3.2, 3.6)));
  const step = Math.sin(t * 7.5);
  const shock = backOut(seg(t, 3.55, 4.05));
  const angry = easeOut(seg(t, 4.8, 5.3));
  const hop = Math.sin(seg(t, 3.55, 4.35) * Math.PI) * 0.07;
  const pip: Pose = {
    x: lerp(-2.5, -1.08, walkP),
    y: 0.02 + Math.abs(step) * 0.035 * walking + hop + Math.sin(t * 2.6) * 0.01,
    rotY: lerp(0.55, 0.28, walkP),
    squashX: 1 + Math.abs(step) * 0.015 * walking + Math.sin(seg(t, 4.05, 4.5) * Math.PI) * 0.03,
    squashY: 1 - Math.abs(step) * 0.017 * walking - Math.sin(seg(t, 4.05, 4.5) * Math.PI) * 0.035,
    headTilt: lerp(0.05, -0.14, shock) + angry * 0.22,
    headTurn: lerp(0.35, 0.12, walkP),
    eyeOpen: t < 3.6 ? 0.92 : lerp(0.92, 1, shock),
    eyeScale: lerp(1, 1.2, shock) - angry * 0.1,
    pupilX: lerp(0.04, 0.05, walkP), pupilY: lerp(0, 0.02, shock),
    browY: lerp(0, 0.14, shock) - angry * 0.16,
    browAngry: angry,
    mouth: t < 3.6 ? 'smirk' : t < 4.8 ? 'o' : 'frown',
    mouthScale: lerp(0.9, 1.1, shock) - angry * 0.05,
    armL: step * 0.45 * walking + (lerp(0, -0.25, shock) + angry * 0.1) * (1 - walking),
    armLZ: lerp(0.3, 2.2, shock) - angry * 1.5,
    armR: -step * 0.45 * walking + (lerp(0, -0.25, shock) + angry * 0.15) * (1 - walking),
    armRZ: lerp(0.3, 2.2, shock) - angry * 0.85,
    legL: step * 0.55 * walking + angry * Math.max(0, Math.sin(t * 7)) * 0.08 * (1 - walking),
    legR: -step * 0.55 * walking,
  };

  // camera: slow push-in + shock shake
  const shake = 0; // camera shake dihapus, glide pelan saja
  const camZ = lerp(8.2, 7.3, easeInOut(seg(t, 0, 7)));
  const camX = lerp(0.55, 0.05, easeInOut(seg(t, 1.8, 4.2))) + shake;
  const camY = 1.38 + shake * 0.6;

  return (
    <AbsoluteFill style={{backgroundColor: '#f2d8ae'}}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{fov: 46, position: [camX, camY, camZ], near: 0.1, far: 60}}
        gl={{antialias: true}}
        shadows
        onCreated={({camera}) => camera.lookAt(0, 0.55, 0)}
      >
        <color attach="background" args={['#f2d8ae']} />
        <ambientLight intensity={0.85} />
        <hemisphereLight args={['#fff2dd', '#8a5a3b', 0.55]} />
        <directionalLight
          position={[3.5, 6, 5]}
          intensity={1.9}
          color="#ffe3b3"
          castShadow
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
          shadow-camera-left={-5}
          shadow-camera-right={5}
          shadow-camera-top={6}
          shadow-camera-bottom={-3}
        />
        <pointLight position={[0, 3.5, 1.2]} intensity={14} color="#ffb84d" distance={9} decay={1.8} />
        <pointLight position={[2.05, 0.8, -0.6]} intensity={5} color="#bfe8d4" distance={4} decay={1.8} />
        <Kitchen fridgeGlow={1} />
        <Milo p={milo} />
        <Bottle juice={juice} pos={bottlePos} rotZ={bottleRotZ} rotX={bottleRotX} />
        {dripP > 0 && dripP < 1 && (
          <mesh position={[1.42, dripY, 0.72]} scale={[0.7, 1.25, 0.7]}>
            <sphereGeometry args={[0.045, 12, 10]} />
            <meshPhysicalMaterial color="#ff8c1a" roughness={0.1} clearcoat={1} />
          </mesh>
        )}
        <Pip p={pip} />
        {sweatP > 0 && sweatP < 1 && (
          <mesh position={[0.42, 1.72 - sweatP * 0.55, 0.72]} scale={[0.7, 1.3, 0.7]}>
            <sphereGeometry args={[0.05, 12, 10]} />
            <meshPhysicalMaterial color="#7fd4ff" roughness={0.05} clearcoat={1} transparent opacity={0.9} />
          </mesh>
        )}
      </ThreeCanvas>
    </AbsoluteFill>
  );
};
