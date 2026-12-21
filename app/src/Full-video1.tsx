import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Arm, Bottle, Brows, Clay, Eye, Kitchen, Leg, Milo, Mouth, Pip, Pose, easeInOut, easeOut, lerp, seg} from './Hook';

// segment timing from Piper VO (segments.json) + 0.2s gaps, total 56.263s
export const SEGS = [
  {sp: 0, start: 0, dur: 5.213, text: 'My roommate drank my orange juice straight from the bottle every night. Not a glass. The bottle. Lips on it.'},
  {sp: 0, start: 5.413, dur: 5.561, text: 'I would open the fridge every morning to one sad drop left. I labeled it. I hid it behind the milk. Nothing worked.'},
  {sp: 1, start: 11.174, dur: 4.613, text: 'Straight from the bottle is not sharing. That is claiming territory with germs.'},
  {sp: 2, start: 15.987, dur: 5.101, text: 'One drop left is actually evil. He knew exactly what he was doing.'},
  {sp: 0, start: 21.288, dur: 4.215, text: 'So I stopped arguing. I started coughing. Loudly. Right next to the fridge.'},
  {sp: 0, start: 25.703, dur: 4.996, text: 'Then I licked the rim of my jam jar in front of him, and scooped peanut butter with my finger. Slowly.'},
  {sp: 0, start: 30.899, dur: 3.359, text: 'Real petty roommate story. Follow, because the update is better.'},
  {sp: 3, start: 34.458, dur: 3.766, text: 'You did not set a boundary. You became the boundary.'},
  {sp: 0, start: 38.424, dur: 6.285, text: 'Two days later, he bought labels, tape, and a marker. He split the fridge shelves himself and said, quote, for hygiene.'},
  {sp: 0, start: 44.909, dur: 5.209, text: 'He has not touched my juice since. He still thinks it was his idea. My shelf is now a germ free kingdom.'},
  {sp: 0, start: 50.318, dur: 4.745, text: 'So tell me your theory. Was that revenge, or was that education? Drop it in the comments.'},
];
export const TOTAL = 56.263;
const SPEAKERS = [
  {user: 'u/PettyFridgeOwner', color: '#f5821f', accent: '#0e7c86'},
  {user: 'u/ShelfJustice99', color: '#a8d93a', accent: '#d93a3a'},
  {user: 'u/GermTheoryGal', color: '#f06bb4', accent: '#f4d35e'},
  {user: 'u/ColdCaseCarl', color: '#3a6bd9', accent: '#8a5a3b'},
];

const base = (t: number, x: number): Pose => ({
  x, y: 0.02, rotY: 0, // tanpa idle bob
  squashX: 1, squashY: 1, headTilt: 0, headTurn: 0,
  eyeOpen: 0.95, eyeScale: 1, pupilX: 0, pupilY: 0,
  browY: 0, browAngry: 0, mouth: 'closed', mouthScale: 1,
  armL: 0, armR: 0, armLZ: 0.3, armRZ: 0.3, legL: 0.04, legR: -0.04,
});
// talking mouth flap
const talk = (p: Pose, t: number, on = true): Pose => on
  ? {...p, mouth: 'o' as const, mouthScale: 0.72 + (0.5 - 0.5 * Math.cos(t * 5.0)) * 0.16} // mulut bicara terlihat, tetap pelan
  : p;
const blink = (p: Pose, t: number): Pose => ({...p, eyeOpen: Math.min(p.eyeOpen, 1 - 0.8 * Math.sin(seg(t % 2.9, 2.72, 2.9) * Math.PI))});
// ---------- animasi hidup tapi halus (tanpa pantulan/overshoot/jedak-jeduk) ----------
// Napas ±1%, ayun badan ±0,015, gestur tangan bergantian tiap frasa, anggukan +
// menoleh pelan, mata melirik. Semua sinus pelan satu arah, bukan spring.
const alive = (p: Pose, t: number, phase = 0, amp = 1): Pose => {
  const breath = Math.sin(t * 1.7 + phase);
  const sway = Math.sin(t * 0.9 + phase * 1.7);
  const gest = Math.sin(t * 2.4 + phase);
  return {...p,
    y: p.y + sway * 0.015 * amp,
    rotY: p.rotY + sway * 0.05 * amp,
    squashY: p.squashY * (1 + breath * 0.01 * amp),
    squashX: p.squashX * (1 - breath * 0.006 * amp),
    headTilt: p.headTilt + Math.sin(t * 1.9 + phase * 2.1) * 0.045 * amp,
    headTurn: p.headTurn + Math.sin(t * 0.7 + phase) * 0.12 * amp,
    pupilX: p.pupilX + Math.sin(t * 0.7 + phase) * 0.02 * amp,
    pupilY: p.pupilY + Math.sin(t * 1.1 + phase * 2) * 0.012 * amp,
    armL: p.armL + gest * 0.22 * amp,
    armR: p.armR - gest * 0.22 * amp,
    armLZ: p.armLZ + (0.5 - 0.5 * Math.cos(t * 2.4 + phase)) * 0.28 * amp,
    armRZ: p.armRZ + (0.5 + 0.5 * Math.cos(t * 2.4 + phase)) * 0.28 * amp,
    legL: p.legL + Math.sin(t * 1.7 + phase) * 0.03 * amp,
    legR: p.legR - Math.sin(t * 1.7 + phase) * 0.03 * amp,
  };
};
// jalan halus: langkah kaki kecil + ayun lengan berlawanan + badan naik ±0,015
const walk = (p: Pose, t: number, phase = 0, speed = 5, amp = 1): Pose => {
  const s = Math.sin(t * speed + phase);
  return {...p,
    y: p.y + (0.5 - 0.5 * Math.cos(t * speed * 2 + phase)) * 0.03 * amp,
    legL: s * 0.38 * amp, legR: -s * 0.38 * amp,
    armL: p.armL - s * 0.3 * amp, armR: p.armR + s * 0.3 * amp,
    headTilt: p.headTilt + s * 0.03 * amp,
  };
};


// ---------- commenter blobs ----------
const Commenter: React.FC<{kind: number; p: Pose}> = ({kind, p}) => {
  const colors = ['#a8d93a', '#f06bb4', '#3a6bd9'];
  const c = colors[kind - 1];
  return (
    <group position={[p.x, p.y, 0.3]} rotation={[0, p.rotY, 0]} scale={[p.squashX, p.squashY, 1]}>
      <Leg side={-1} rotX={p.legL} color={c} shoe="#26355e" />
      <Leg side={1} rotX={p.legR} color={c} shoe="#26355e" />
      {kind === 1 && (
        <mesh position={[0, 0.05, 0]} castShadow>
          <boxGeometry args={[1.35, 1.5, 1.15]} />
          <Clay color={c} />
        </mesh>
      )}
      {kind === 2 && (
        <mesh position={[0, 0.08, 0]} scale={[0.95, 1.15, 0.9]} castShadow>
          <sphereGeometry args={[0.72, 40, 30]} />
          <Clay color={c} />
        </mesh>
      )}
      {kind === 3 && (
        <mesh position={[0, 0.02, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
          <coneGeometry args={[0.95, 1.65, 4]} />
          <Clay color={c} />
        </mesh>
      )}
      <Arm side={-1} rotX={p.armL} rotZ={p.armLZ} color={c} sleeve={c} />
      <Arm side={1} rotX={p.armR} rotZ={p.armRZ} color={c} sleeve={c} />
      <group position={[0, 0.3, 0.12]} rotation={[p.headTilt, p.headTurn, 0]}>
        <Eye x={-0.24} open={p.eyeOpen} scale={p.eyeScale} px={p.pupilX} py={p.pupilY} />
        <Eye x={0.24} open={p.eyeOpen} scale={p.eyeScale} px={p.pupilX} py={p.pupilY} />
        <Brows y={p.browY} angry={p.browAngry} color="#333333" />
        <Mouth kind={p.mouth} s={p.mouthScale} />
        {kind === 1 && ([-1, 1] as const).map((s) => (
          <mesh key={s} position={[s * 0.24, 0.16, 0.72]}>
            <torusGeometry args={[0.19, 0.032, 10, 28]} />
            <Clay color="#d93a3a" rough={0.4} />
          </mesh>
        ))}
        {kind === 1 && (
          <mesh position={[0, 0.16, 0.72]} rotation={[0, 0, Math.PI / 2]}>
            <capsuleGeometry args={[0.028, 0.12, 4, 8]} />
            <Clay color="#d93a3a" rough={0.4} />
          </mesh>
        )}
        {kind === 2 && (
          <group position={[0.28, 0.78, 0.1]}>
            {([-1, 1] as const).map((s) => (
              <mesh key={s} position={[s * 0.17, 0, 0]} rotation={[0, 0, s * 0.5]} scale={[1.25, 0.75, 0.5]} castShadow>
                <sphereGeometry args={[0.17, 18, 14]} />
                <Clay color="#f4d35e" />
              </mesh>
            ))}
            <mesh><sphereGeometry args={[0.09, 14, 10]} /><Clay color="#e0a81e" /></mesh>
          </group>
        )}
        {kind === 3 && (
          <group>
            <mesh position={[0, 0.72, 0]} castShadow>
              <cylinderGeometry args={[0.52, 0.56, 0.1, 28]} />
              <Clay color="#8a5a3b" rough={0.55} />
            </mesh>
            <mesh position={[0, 0.88, 0]} castShadow>
              <cylinderGeometry args={[0.34, 0.38, 0.34, 28]} />
              <Clay color="#a06a42" rough={0.55} />
            </mesh>
            <mesh position={[0, -0.08, 0.66]} rotation={[0, 0, Math.PI]} scale={[1.3, 0.6, 0.6]}>
              <torusGeometry args={[0.16, 0.05, 10, 24, Math.PI]} />
              <Clay color="#3a2418" rough={0.6} />
            </mesh>
          </group>
        )}
      </group>
    </group>
  );
};

// ---------- props ----------
const Jar: React.FC<{pos: [number, number, number]; body: string; lid: string; tilt?: number}> = ({pos, body, lid, tilt = 0}) => (
  <group position={pos} rotation={[0, 0, tilt]}>
    <mesh castShadow><cylinderGeometry args={[0.24, 0.26, 0.52, 24]} /><Clay color={body} /></mesh>
    <mesh position={[0, 0.3, 0]}><cylinderGeometry args={[0.25, 0.25, 0.1, 24]} /><Clay color={lid} /></mesh>
    <mesh position={[0, 0, 0.25]} scale={[1, 1.3, 0.3]}><sphereGeometry args={[0.09, 14, 10]} /><Clay color="#fff3d6" rough={0.6} /></mesh>
  </group>
);
const TapeStrip: React.FC<{pos: [number, number, number]; len: number; rotZ?: number}> = ({pos, len, rotZ = 0}) => (
  <mesh position={pos} rotation={[0, 0, rotZ]}>
    <boxGeometry args={[len, 0.13, 0.03]} />
    <meshPhysicalMaterial color="#f4d35e" roughness={0.35} clearcoat={0.6} />
  </mesh>
);
const Drop: React.FC<{pos: [number, number, number]; color: string; s?: number}> = ({pos, color, s = 1}) => (
  <mesh position={pos} scale={[0.7 * s, 1.3 * s, 0.7 * s]}>
    <sphereGeometry args={[0.05, 12, 10]} />
    <meshPhysicalMaterial color={color} roughness={0.05} clearcoat={1} transparent opacity={0.92} />
  </mesh>
);

// ---------- overlay: reddit card + captions ----------
const Avatar: React.FC<{sp: number; pop: number}> = ({sp, pop}) => {
  const s = SPEAKERS[sp];
  return (
    <div style={{
      width: 118, height: 118, borderRadius: sp === 1 ? 28 : '50%', background: s.color,
      transform: `scale(${pop})`, position: 'relative', flexShrink: 0,
      boxShadow: 'inset -10px -14px 24px rgba(0,0,0,0.18), inset 8px 10px 18px rgba(255,255,255,0.35)',
    }}>
      <div style={{position: 'absolute', top: 34, left: 26, width: 20, height: 26, borderRadius: '50%', background: '#fff'}} />
      <div style={{position: 'absolute', top: 34, right: 26, width: 20, height: 26, borderRadius: '50%', background: '#fff'}} />
      <div style={{position: 'absolute', top: 44, left: 32, width: 10, height: 12, borderRadius: '50%', background: '#2b1a12'}} />
      <div style={{position: 'absolute', top: 44, right: 32, width: 10, height: 12, borderRadius: '50%', background: '#2b1a12'}} />
      <div style={{position: 'absolute', bottom: 24, left: '50%', transform: 'translateX(-50%)', width: 34, height: 18, borderRadius: '0 0 34px 34px', background: '#5b2418'}} />
      {sp === 0 && <div style={{position: 'absolute', top: -16, left: '50%', transform: 'translateX(-50%)', width: 86, height: 40, borderRadius: '50px 50px 8px 8px', background: '#0e7c86'}} />}
      {sp === 2 && <div style={{position: 'absolute', top: -14, right: 6, width: 40, height: 26, borderRadius: '50%', background: '#f4d35e'}} />}
      {sp === 3 && <div style={{position: 'absolute', top: -18, left: '50%', transform: 'translateX(-50%)', width: 92, height: 20, borderRadius: 8, background: '#8a5a3b'}} />}
    </div>
  );
};

const Overlay: React.FC<{t: number}> = ({t}) => {
  const segIdx = Math.max(0, SEGS.findIndex((s, i) => t < (SEGS[i + 1]?.start ?? TOTAL)));
  const s = SEGS[segIdx];
  const local = t - s.start;
  const speaking = local >= 0 && local <= s.dur;
  const pop = 1 + Math.sin(t * 1.7) * 0.02; // avatar bernapas pelan, tanpa pop
  const slide = 1; // kartu diam, tanpa slide/pop
  // caption: phrase window by char-proportional timing
  const words = s.text.split(' ');
  const totalChars = words.reduce((a, w) => a + w.length + 1, 0);
  let acc = 0; let active = words.length - 1;
  const prog = speaking ? local / s.dur : 1;
  for (let i = 0; i < words.length; i++) {
    acc += words[i].length + 1;
    if (prog <= acc / totalChars) { active = i; break; }
  }
  const winStart = Math.max(0, Math.min(active - 1, words.length - 4));
  const win = words.slice(winStart, winStart + 4);
  return (
    <AbsoluteFill style={{fontFamily: 'Arial, Helvetica, sans-serif', pointerEvents: 'none'}}>
      {/* caption above card */}
      <div style={{
        position: 'absolute', left: 0, right: 0, top: 1175, textAlign: 'center',
        fontSize: 64, fontWeight: 900, lineHeight: 1.15, padding: '0 60px',
      }}>
        {win.map((w, i) => (
          <span key={i} style={{
            color: winStart + i === active ? '#ffe135' : '#ffffff',
            textShadow: '3px 3px 0 #000, -3px 3px 0 #000, 3px -3px 0 #000, -3px -3px 0 #000, 0 5px 0 #000',
            marginRight: 16,
          }}>{w}</span>
        ))}
      </div>
      {/* reddit card */}
      <div style={{
        position: 'absolute', left: '50%', bottom: 150, width: 670, height: 460,
        transform: `translateX(-50%) translateY(${(1 - slide) * 520}px)`,
        background: 'rgba(255,249,242,0.97)', borderRadius: 36,
        borderTop: '10px solid #f5821f', boxShadow: '0 18px 44px rgba(0,0,0,0.28)',
        padding: '30px 36px', boxSizing: 'border-box',
      }}>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
          <div style={{display: 'flex', alignItems: 'center', gap: 14}}>
            <div style={{width: 46, height: 46, borderRadius: '50%', background: '#f5821f', boxShadow: 'inset -5px -7px 12px rgba(0,0,0,0.18)'}} />
            <div style={{fontSize: 35, fontWeight: 800, color: '#1a1a1b'}}>r/roommateproblems</div>
          </div>
          <div style={{
            width: 52, height: 52, borderRadius: '50%', background: '#ff4500', color: '#fff',
            fontSize: 34, fontWeight: 900, display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}>◉</div>
        </div>
        <div style={{display: 'flex', alignItems: 'center', gap: 28, marginTop: 42}}>
          <Avatar sp={s.sp} pop={pop} />
          <div style={{display: 'flex', alignItems: 'center', gap: 7, height: 84}}>
            {Array.from({length: 22}).map((_, i) => {
              const h = speaking ? 26 + ((i * 37) % 5) * 6 + Math.sin(t * 5 + i * 0.9) * 7 : 16; // waveform mengalir pelan
              return <div key={i} style={{
                width: 11, height: h, borderRadius: 6,
                background: i % 3 === 0 ? '#0e7c86' : '#f5821f',
              }} />;
            })}
          </div>
        </div>
        <div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 48}}>
          <div style={{fontSize: 31, color: '#7a7a7a', fontWeight: 700}}>▲ 18.4K&nbsp;&nbsp;💬 2.1K</div>
          <div style={{fontSize: 35, fontWeight: 800, color: '#0b5fff'}}>{SPEAKERS[s.sp].user}</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// ---------- varied backdrops per scene (Jack-style location changes) ----------
const B: React.FC<{pos:[number,number,number]; size:[number,number,number]; color:string; rot?:[number,number,number]; rough?:number}> =
({pos,size,color,rot=[0,0,0],rough=0.7}) => (
  <mesh position={pos} rotation={rot} castShadow receiveShadow>
    <boxGeometry args={size} /><Clay color={color} rough={rough} />
  </mesh>
);
const Cy: React.FC<{pos:[number,number,number]; r:number; h:number; color:string; rot?:[number,number,number]}> =
({pos,r,h,color,rot=[0,0,0]}) => (
  <mesh position={pos} rotation={rot} castShadow>
    <cylinderGeometry args={[r,r,h,20]} /><Clay color={color} rough={0.55} />
  </mesh>
);
const Room: React.FC<{wall:string; floor:string; rug:string; trim?:string}> = ({wall,floor,rug,trim}) => (
  <group>
    <mesh position={[0,-1.28,1.2]} rotation={[-Math.PI/2,0,0]} receiveShadow>
      <planeGeometry args={[14,10]} /><meshStandardMaterial color={floor} roughness={0.85} />
    </mesh>
    {[-2.4,-1.2,0,1.2,2.4].map((x)=>(
      <mesh key={x} position={[x,-1.27,1.2]} rotation={[-Math.PI/2,0,0]} receiveShadow>
        <planeGeometry args={[0.06,10]} /><meshStandardMaterial color={trim??floor} roughness={0.9} />
      </mesh>
    ))}
    <mesh position={[0,1.6,-2.3]} receiveShadow>
      <planeGeometry args={[14,7]} /><meshStandardMaterial color={wall} roughness={0.95} />
    </mesh>
    <mesh position={[0,-1.26,0.55]} rotation={[-Math.PI/2,0,0]} receiveShadow>
      <circleGeometry args={[2.0,36]} /><meshStandardMaterial color={rug} roughness={0.95} />
    </mesh>
    <mesh position={[0,-1.255,0.55]} rotation={[-Math.PI/2,0,0]} receiveShadow>
      <circleGeometry args={[1.5,36]} /><meshStandardMaterial color={wall} roughness={0.95} />
    </mesh>
    <B pos={[0,-1.12,-2.24]} size={[7,0.32,0.08]} color={trim??'#ffffff'} />
  </group>
);
const Win: React.FC<{x:number; y?:number; sky:string; glow?:string; curtain:string}> = ({x,y=2.2,sky,glow,curtain}) => (
  <group position={[x,y,-2.22]}>
    <B pos={[0,0,0]} size={[1.45,1.75,0.09]} color="#fff6e8" />
    <mesh position={[0,0,0.06]}><planeGeometry args={[1.24,1.54]} />
      <meshStandardMaterial color={sky} emissive={glow??sky} emissiveIntensity={0.55} roughness={0.35} /></mesh>
    <mesh position={[0.34,0.42,0.08]}><circleGeometry args={[0.17,24]} /><meshBasicMaterial color="#fff3c4" /></mesh>
    <B pos={[0,0,0.07]} size={[0.07,1.54,0.03]} color="#fff6e8" />
    <B pos={[0,0,0.07]} size={[1.24,0.07,0.03]} color="#fff6e8" />
    <B pos={[-0.82,0.08,0.1]} size={[0.3,1.95,0.08]} color={curtain} />
    <B pos={[0.82,0.08,0.1]} size={[0.3,1.95,0.08]} color={curtain} />
    <Cy pos={[0,1.02,0.12]} r={0.035} h={2.0} color="#8a5a3b" rot={[0,0,Math.PI/2]} />
  </group>
);
const Plant: React.FC<{x:number; z?:number; s?:number}> = ({x,z=-1.55,s=1}) => (
  <group position={[x,-1.28,z]} scale={s}>
    <Cy pos={[0,0.28,0]} r={0.3} h={0.56} color="#b5443c" />
    <Cy pos={[0,0.85,0]} r={0.05} h={0.7} color="#5b3a24" />
    {[0,1,2,3,4,5].map((i)=>(
      <mesh key={i} position={[Math.sin(i*1.05)*0.3,1.3+((i*37)%3)*0.16,Math.cos(i*1.05)*0.18]}
        rotation={[Math.cos(i*1.05)*0.7,0,Math.sin(i*1.05)*0.7]} castShadow>
        <capsuleGeometry args={[0.09,0.42,4,10]} /><Clay color={i%2?'#3f9155':'#57b06a'} rough={0.5} />
      </mesh>
    ))}
  </group>
);
const Pic: React.FC<{x:number; y:number; c1:string; c2:string; w?:number}> = ({x,y,c1,c2,w=0.85}) => (
  <group position={[x,y,-2.2]}>
    <B pos={[0,0,0]} size={[w,w*1.2,0.07]} color="#5b3a24" />
    <mesh position={[0,0,0.05]}><planeGeometry args={[w-0.16,w*1.2-0.16]} />
      <meshStandardMaterial color={c1} roughness={0.8} /></mesh>
    <mesh position={[0,-0.12,0.07]}><circleGeometry args={[w*0.24,24]} />
      <meshStandardMaterial color={c2} roughness={0.8} /></mesh>
    <B pos={[0,-w*0.42,0.07]} size={[w-0.2,0.16,0.02]} color={c2} />
  </group>
);
const Sofa: React.FC<{color:string; cushion:string}> = ({color,cushion}) => (
  <group position={[0,-0.72,-1.55]}>
    <B pos={[0,0.62,-0.28]} size={[3.5,1.25,0.5]} color={color} rough={0.85} />
    <B pos={[0,0.05,0]} size={[3.5,0.62,1.05]} color={color} rough={0.85} />
    <B pos={[-1.72,0.42,0]} size={[0.48,1.05,1.1]} color={color} rough={0.85} />
    <B pos={[1.72,0.42,0]} size={[0.48,1.05,1.1]} color={color} rough={0.85} />
    {[-1.08,0,1.08].map((x)=>(
      <B key={x} pos={[x,0.42,0.08]} size={[1.0,0.34,0.9]} color={cushion} rough={0.9} />
    ))}
    <B pos={[-1.15,0.78,-0.05]} size={[0.55,0.55,0.22]} color="#f4d35e" rot={[0,0,0.18]} rough={0.9} />
    <B pos={[1.2,0.78,-0.05]} size={[0.55,0.55,0.22]} color="#e2725b" rot={[0,0,-0.15]} rough={0.9} />
    {[-1.45,1.45].map((x)=>(<Cy key={x} pos={[x,-0.42,0.35]} r={0.07} h={0.28} color="#5b3a24" />))}
  </group>
);
const FloorLamp: React.FC<{x:number; shade:string}> = ({x,shade}) => (
  <group position={[x,-1.28,-1.35]}>
    <Cy pos={[0,0.05,0]} r={0.3} h={0.1} color="#3a3a3a" />
    <Cy pos={[0,1.25,0]} r={0.045} h={2.4} color="#3a3a3a" />
    <mesh position={[0,2.62,0]} castShadow>
      <coneGeometry args={[0.52,0.72,26,1,true]} /><Clay color={shade} rough={0.6} />
    </mesh>
    <mesh position={[0,2.42,0]}><sphereGeometry args={[0.16,16,12]} />
      <meshStandardMaterial color="#ffd98a" emissive="#ffb84d" emissiveIntensity={2.4} /></mesh>
  </group>
);
const Shelf: React.FC<{x:number; y:number}> = ({x,y}) => (
  <group position={[x,y,-2.05]}>
    <B pos={[0,0,0]} size={[1.7,0.09,0.42]} color="#8a5a3b" />
    {[-0.65,-0.42,-0.2,0.05,0.3,0.58].map((bx,i)=>(
      <B key={bx} pos={[bx,0.3,0]} size={[0.17,0.52+((i*29)%3)*0.08,0.3]}
        color={['#c62f4d','#f4d35e','#3a6bd9','#3f9155','#e2725b','#7a4fd0'][i]} rot={[0,0,i===5?0.22:0]} />
    ))}
  </group>
);
const LivingRoom: React.FC<{wall:string; sofa:string; cushion:string; rug:string; sky:string; curtain:string; lamp:string}> =
({wall,sofa,cushion,rug,sky,curtain,lamp}) => (
  <group>
    <Room wall={wall} floor="#9a6a42" rug={rug} trim="#6f4527" />
    <Win x={-1.55} sky={sky} curtain={curtain} />
    <Pic x={0.75} y={2.55} c1="#bfe3f2" c2="#e2725b" />
    <Pic x={1.65} y={2.35} c1="#f7ead0" c2="#3f9155" w={0.62} />
    <Shelf x={0.85} y={1.35} />
    <Sofa color={sofa} cushion={cushion} />
    <FloorLamp x={2.05} shade={lamp} />
    <Plant x={-2.05} s={0.95} />
    {/* coffee table edge in front */}
    <group position={[0,-1.28,1.55]}>
      <B pos={[0,0.34,0]} size={[2.2,0.12,0.85]} color="#7a4a2b" />
      {[-0.95,0.95].map((x)=>(<B key={x} pos={[x,0.15,0]} size={[0.12,0.32,0.7]} color="#5b3a24" />))}
      <Cy pos={[-0.55,0.52,0]} r={0.13} h={0.24} color="#e2725b" />
      <B pos={[0.45,0.46,0]} size={[0.55,0.09,0.4]} color="#3a6bd9" rot={[0,0.3,0]} />
    </group>
  </group>
);
const Bedroom: React.FC = () => (
  <group>
    <Room wall="#cdbcf0" floor="#7a5a8a" rug="#8a6fc0" trim="#5e4470" />
    <Win x={1.5} sky="#2a3a6e" glow="#1d2a52" curtain="#7a4fd0" />
    <Pic x={-1.45} y={2.6} c1="#f2c6de" c2="#f4d35e" />
    <Shelf x={-1.25} y={1.5} />
    {/* bed behind characters */}
    <group position={[-0.25,-1.28,-1.5]}>
      <B pos={[-1.75,0.95,-0.1]} size={[0.28,2.0,1.25]} color="#6b4a8a" />
      <B pos={[0,0.42,0]} size={[3.7,0.55,1.35]} color="#f2e8ff" rough={0.9} />
      <B pos={[0.35,0.58,0.06]} size={[3.0,0.34,1.42]} color="#7a4fd0" rough={0.9} />
      <B pos={[0.35,0.72,0.08]} size={[3.0,0.1,1.44]} color="#f06bb4" rough={0.9} />
      <B pos={[-1.25,0.82,0]} size={[0.95,0.34,1.0]} color="#ffffff" rot={[0,0,0.1]} rough={0.95} />
      <B pos={[-0.35,0.8,0.1]} size={[0.6,0.5,0.24]} color="#f4d35e" rot={[0,0,-0.2]} rough={0.9} />
    </group>
    {/* nightstand + lamp */}
    <group position={[1.95,-1.28,-1.3]}>
      <B pos={[0,0.42,0]} size={[0.85,0.85,0.8]} color="#8a5a3b" />
      <B pos={[0,0.62,0.42]} size={[0.65,0.3,0.04]} color="#6f4527" />
      <mesh position={[0,0.62,0.46]}><sphereGeometry args={[0.06,12,10]} /><Clay color="#f4d35e" /></mesh>
      <Cy pos={[0,1.12,0]} r={0.05} h={0.55} color="#3a3a3a" />
      <mesh position={[0,1.52,0]} castShadow><coneGeometry args={[0.4,0.52,24,1,true]} /><Clay color="#f4a9c8" rough={0.6} /></mesh>
      <mesh position={[0,1.38,0]}><sphereGeometry args={[0.13,16,12]} />
        <meshStandardMaterial color="#ffd98a" emissive="#ffb84d" emissiveIntensity={2.2} /></mesh>
    </group>
    <Plant x={-2.1} s={0.8} />
    {/* string lights */}
    {[-1.8,-1.2,-0.6,0,0.6,1.2,1.8].map((x,i)=>(
      <mesh key={x} position={[x,3.55-Math.abs(x)*0.14,-2.1]}><sphereGeometry args={[0.07,12,10]} />
        <meshStandardMaterial color="#ffd98a" emissive={['#ffb84d','#f06bb4','#7fd4ff'][i%3]} emissiveIntensity={1.8} /></mesh>
    ))}
  </group>
);
const Dining: React.FC = () => (
  <group>
    <Room wall="#f6cfa5" floor="#8a5a3b" rug="#c65a3a" trim="#6f4527" />
    <Win x={-1.6} sky="#a8d8f0" glow="#cfeaf8" curtain="#e2725b" />
    <Pic x={1.35} y={2.65} c1="#f7ead0" c2="#c62f4d" />
    <Shelf x={1.3} y={1.55} />
    {/* door right */}
    <group position={[2.25,0.35,-2.18]}>
      <B pos={[0,0,0]} size={[1.15,3.3,0.1]} color="#7a4a2b" />
      <B pos={[0,0.55,0.07]} size={[0.85,1.5,0.04]} color="#8a5a3b" />
      <B pos={[0,-0.95,0.07]} size={[0.85,1.1,0.04]} color="#8a5a3b" />
      <mesh position={[-0.42,0,0.12]}><sphereGeometry args={[0.08,14,10]} /><Clay color="#f4c542" rough={0.3} /></mesh>
    </group>
    {/* dining table behind, plates + mugs */}
    <group position={[0,-1.28,-1.35]}>
      <B pos={[0,0.98,0]} size={[3.6,0.16,1.25]} color="#a06a42" rough={0.45} />
      {[-1.55,1.55].map((x)=>(<B key={x} pos={[x,0.48,0]} size={[0.2,0.96,1.0]} color="#7a4a2b" />))}
      {[-1.15,0,1.15].map((x)=>(
        <group key={x} position={[x,1.1,0.15]}>
          <Cy pos={[0,0,0]} r={0.34} h={0.06} color="#ffffff" />
          <mesh position={[0,0.07,0]} scale={[1,0.45,1]}><sphereGeometry args={[0.2,18,12]} /><Clay color="#f4d35e" /></mesh>
          <Cy pos={[0.48,0.1,-0.15]} r={0.11} h={0.24} color="#e2725b" />
        </group>
      ))}
      <Cy pos={[0.55,1.28,-0.3]} r={0.14} h={0.45} color="#ff8c1a" />
    </group>
    {/* chair backs peeking sides */}
    {[-1.95,1.95].map((x)=>(
      <group key={x} position={[x,-1.28,-0.75]}>
        <B pos={[0,0.95,0]} size={[0.75,1.15,0.14]} color="#3e6b5e" />
        <B pos={[0,0.5,0.3]} size={[0.8,0.14,0.75]} color="#356052" />
      </group>
    ))}
    {/* pendant over table */}
    <group position={[0,3.55,-0.9]}>
      <Cy pos={[0,0.65,0]} r={0.025} h={1.3} color="#333333" />
      <mesh castShadow><coneGeometry args={[0.62,0.6,28,1,true]} /><Clay color="#3e6b5e" rough={0.4} /></mesh>
      <mesh position={[0,-0.24,0]}><sphereGeometry args={[0.15,16,12]} />
        <meshStandardMaterial color="#ffd98a" emissive="#ffb84d" emissiveIntensity={2.4} /></mesh>
    </group>
    <Plant x={-2.15} s={0.85} />
  </group>
);
const Detective: React.FC = () => (
  <group>
    <Room wall="#232a3d" floor="#2e2a33" rug="#3d2f45" trim="#171c29" />
    {/* blinds window, moonlight slits */}
    <group position={[-1.55,2.25,-2.22]}>
      <B pos={[0,0,0]} size={[1.5,1.9,0.09]} color="#10141f" />
      {[0.75,0.45,0.15,-0.15,-0.45,-0.75].map((y)=>(
        <B key={y} pos={[0,y,0.07]} size={[1.3,0.16,0.03]} color="#9fc4e8" rot={[0.25,0,0]} rough={0.35} />
      ))}
    </group>
    {/* evidence board */}
    <group position={[1.15,2.35,-2.2]}>
      <B pos={[0,0,0]} size={[1.9,1.55,0.08]} color="#8a5a3b" />
      <B pos={[0,0,0.05]} size={[1.72,1.37,0.03]} color="#c9a06a" />
      {[[-0.55,0.35],[0.05,0.45],[0.6,0.3],[-0.3,-0.35],[0.45,-0.4]].map(([x,y],i)=>(
        <group key={i} position={[x,y,0.09]} rotation={[0,0,(i-2)*0.09]}>
          <B pos={[0,0,0]} size={[0.42,0.52,0.02]} color="#fff6e8" />
          <mesh position={[0,0.08,0.02]}><circleGeometry args={[0.11,18]} />
            <meshStandardMaterial color={['#f5821f','#b8a9e8','#ff8c1a','#a8d93a','#f06bb4'][i]} roughness={0.8} /></mesh>
          <mesh position={[0,0.3,0.03]}><sphereGeometry args={[0.045,10,8]} /><Clay color="#d93a3a" /></mesh>
        </group>
      ))}
      <B pos={[0.02,0.38,0.1]} size={[1.2,0.025,0.02]} color="#d93a3a" rot={[0,0,-0.06]} />
      <B pos={[0.08,-0.02,0.1]} size={[0.95,0.025,0.02]} color="#d93a3a" rot={[0,0,0.55]} />
    </group>
    <Shelf x={-1.45} y={1.05} />
    {/* desk + green banker's lamp */}
    <group position={[0.55,-1.28,-1.45]}>
      <B pos={[0,0.92,0]} size={[3.1,0.16,1.15]} color="#4a3220" rough={0.45} />
      {[-1.35,1.35].map((x)=>(<B key={x} pos={[x,0.45,0]} size={[0.55,0.9,0.95]} color="#3a2818" />))}
      <B pos={[-0.6,1.04,0.15]} size={[0.7,0.05,0.5]} color="#fff6e8" rot={[0,0.25,0]} />
      <B pos={[0.25,1.04,-0.1]} size={[0.6,0.09,0.45]} color="#7a1f2b" rot={[0,-0.2,0]} />
      <group position={[1.15,1.0,-0.15]}>
        <Cy pos={[0,0.06,0]} r={0.24} h={0.1} color="#8a6a2b" />
        <Cy pos={[0,0.42,0]} r={0.04} h={0.7} color="#8a6a2b" />
        <mesh position={[0,0.86,0]} scale={[1.35,0.75,0.9]} castShadow>
          <sphereGeometry args={[0.34,24,16]} />
          <meshStandardMaterial color="#1e7a4d" emissive="#2fae66" emissiveIntensity={0.85} roughness={0.3} />
        </mesh>
        <mesh position={[0,0.72,0.12]}><sphereGeometry args={[0.13,16,12]} />
          <meshStandardMaterial color="#ffe9a8" emissive="#ffcf6e" emissiveIntensity={2.6} /></mesh>
      </group>
    </group>
    <Plant x={-2.1} s={0.8} />
  </group>
);
const MorningKitchen: React.FC<{flip?:boolean; bright?:boolean}> = ({flip=false,bright=false}) => (
  <group>
    <group position={[flip?0.55:-0.55,0,flip?0.25:0.1]} scale={flip?1.06:1.12}>
      <Kitchen fridgeGlow={bright?1.4:1} />
    </group>
    {/* morning sun patch + bright window card on the open side */}
    <Win x={flip?1.45:-1.45} y={2.55} sky={bright?'#bfe8ff':'#ffd9a0'} glow={bright?'#dff4ff':'#ffe3b3'} curtain={bright?'#7fb8a4':'#e2725b'} />
    <mesh position={[flip?-0.9:0.9,-1.24,0.9]} rotation={[-Math.PI/2,0,flip?0.5:-0.5]} receiveShadow>
      <planeGeometry args={[2.6,1.5]} />
      <meshStandardMaterial color="#ffe3a8" transparent opacity={bright?0.5:0.38} roughness={1} />
    </mesh>
  </group>
);
const Backdrop: React.FC<{idx:number}> = ({idx}) => {
  switch (idx) {
    case 0: return <Kitchen fridgeGlow={1} />;                       // dapur kulkas (hook)
    case 1: return <MorningKitchen />;                               // dapur pagi, sudut beda
    case 2: return <LivingRoom wall="#bfe0d4" sofa="#2e7d74" cushion="#3f9a8d" rug="#e2725b" sky="#a8d8f0" curtain="#f4d35e" lamp="#f4d35e" />; // ruang tamu
    case 3: return <Bedroom />;                                      // kamar tidur
    case 4: return <Dining />;                                       // meja makan
    case 5: return <MorningKitchen flip />;                          // dapur pagi sisi lain
    case 6: return <LivingRoom wall="#f6d9b8" sofa="#c65a3a" cushion="#d97a52" rug="#2e7d74" sky="#ffd9a0" curtain="#2e7d74" lamp="#e2725b" />; // ruang tamu hangat
    case 7: return <Detective />;                                    // gelap + lampu meja
    case 8: return <Kitchen fridgeGlow={1} />;                       // kulkas label
    case 9: return <MorningKitchen bright />;                        // dapur cerah
    default: return <LivingRoom wall="#d9c8f0" sofa="#6a4fa3" cushion="#8266bd" rug="#f4d35e" sky="#2a3a6e" curtain="#f06bb4" lamp="#f4a9c8" />; // ruang tamu malam
  }
};

// ---------- scenes ----------
const Scene: React.FC<{t: number}> = ({t}) => {
  const idx = Math.max(0, SEGS.findIndex((s, i) => t < (SEGS[i + 1]?.start ?? TOTAL)));
  const lt = t - SEGS[idx].start;
  const dur = SEGS[idx].dur + 0.2;
  let pip = blink(base(t, -1.05), t);
  let milo = blink(base(t, 0.85), t + 1);
  milo = {...milo, eyeOpen: Math.min(milo.eyeOpen, 0.55)}; // sleepy default
  let showPip = true, showMilo = true, commenter = 0;
  let bottle: {juice: number; pos: [number, number, number]; rotZ: number; rotX: number} | null = null;
  const extras: React.ReactNode[] = [];
  let camX = 0, camY = 1.38, camZ = 7.6;

  if (idx === 0) {
    // hook chug, Pip walks in, shock (compressed hook test)
    const gulp = (0.5 - 0.5 * Math.cos(lt * 2.1)) * easeInOut(seg(lt, 0, 0.6)) * (1 - easeInOut(seg(lt, 2.3, 2.7)));
    const lower = easeInOut(seg(lt, 2.7, 3.25));
    milo = {...milo, x: 0.72, rotY: -0.18, squashX: 1, squashY: 1,
      headTilt: lerp(-0.42, 0.06, lower) - gulp * 0.09, headTurn: lerp(0.1, -0.38, easeOut(seg(lt, 2.75, 3.1))),
      eyeOpen: lerp(0.16, 1, easeInOut(seg(lt, 2.6, 3.1))),
      eyeScale: lerp(1, 1.18, easeInOut(seg(lt, 2.6, 3.2))), browY: lerp(0.02, 0.13, seg(lt, 2.7, 3.0)),
      mouth: lt < 4.0 ? 'o' : 'grin', mouthScale: 0.75,
      armRZ: lerp(-1.95, 0.4, lower) + gulp * 0.08, armR: lerp(-0.35, -0.55, lower) - gulp * 0.1,
      armL: Math.sin(lt * 2.1) * 0.12 * (1 - lower), armLZ: 0.5};
    bottle = {juice: lerp(0.92, 0.2, easeInOut(seg(lt, 0.1, 2.6))) + Math.sin(lt * 3.1) * 0.012 * (1 - lower),
      pos: [lerp(1.17, 1.42, lower), lerp(0.76, 0.02, lower) + gulp * 0.05, 0.85],
      rotZ: lerp(1.95, 0.15, lower) + gulp * 0.07, rotX: lerp(-0.35, 0.1, lower)};
    const walkP = easeInOut(seg(lt, 1.3, 2.7));
    const walking = easeInOut(seg(lt, 1.3, 1.7)) * (1 - easeInOut(seg(lt, 2.3, 2.7)));
    const step = Math.sin(lt * 2.3);
    const shock = easeInOut(seg(lt, 2.65, 3.25));
    const angry = easeOut(seg(lt, 3.9, 4.4));
    pip = {...pip, x: lerp(-2.5, -1.08, walkP), rotY: lerp(0.55, 0.28, walkP),
      y: 0.02,
      eyeScale: lerp(1, 1.2, shock) - angry * 0.1,
      browY: lerp(0, 0.14, shock) - angry * 0.16, browAngry: angry,
      mouth: lt < 2.7 ? 'smirk' : lt < 3.9 ? 'o' : 'frown',
      mouthScale: lerp(0.9, 1.1, shock) - angry * 0.05,
      armL: step * 0.34 * walking, armR: -step * 0.34 * walking,
      armLZ: lerp(0.3, 2.2, shock) - angry * 1.5, armRZ: lerp(0.3, 2.2, shock) - angry * 0.85,
      legL: Math.sin(lt * 5.2) * 0.38 * walking + 0.04, legR: -Math.sin(lt * 5.2) * 0.38 * walking - 0.04};
    pip = {...pip, y: pip.y + (0.5 - 0.5 * Math.cos(lt * 10.4)) * 0.03 * walking};
    camX = 0.15;
    camZ = 7.45;
  } else if (idx === 1) {
    // empty bottle: Pip shakes bottle, one drop; label + hide behind milk pantomime
    showMilo = false;
    const shake = Math.sin(lt * 6.5) * 0.16 * easeInOut(seg(lt, 0.6, 1.1)) * (1 - easeInOut(seg(lt, 1.9, 2.4))); // guncang botol: ayunan halus berulang, tanpa sentak
    const sad = easeOut(seg(lt, 2.2, 2.8));
    pip = talk({...pip, x: -0.35, rotY: 0.15, headTilt: shake * 0.12 + sad * 0.18,
      eyeScale: lerp(1.25, 0.95, sad), browY: lerp(0.12, -0.05, sad),
      mouth: lt < 2.2 ? 'o' : 'frown', mouthScale: 1,
      armR: -2.4 + shake * 0.4, armRZ: -0.5, armL: 0.2, armLZ: 0.9}, t, lt > 2.8);
    bottle = {juice: 0.03, pos: [0.55 + shake * 0.35, 1.05 + Math.abs(shake) * 0.2, 0.85], rotZ: 2.9 + shake * 1.1, rotX: 0};
    const dripP = seg(lt, 1.5, 2.15);
    if (dripP > 0 && dripP < 1) extras.push(<Drop key="d" pos={[0.62, lerp(0.55, -1.1, dripP * dripP), 0.85]} color="#ff8c1a" s={1.3} />);
    if (lt > 3.4) extras.push(<TapeStrip key="lab" pos={[0.55, 0.95, 1.06]} len={0.42} rotZ={-0.2} />);
    camZ = 7.45; camX = -0.1;
  } else if (idx === 2 || idx === 3 || idx === 7) {
    // commenter close-up, Pip/Milo small reacting at edges
    commenter = idx === 2 ? 1 : idx === 3 ? 2 : 3;
    const popIn = 1; const bounce = 0; // komentator diam, tanpa pop/bounce
    extras.push(<Commenter key="c" kind={commenter} p={alive(talk({
      ...base(t, 0), y: 0.12, squashX: 1, squashY: 1,
      eyeScale: 1.12, browAngry: idx === 2 ? 0.75 : 0.15, browY: idx === 3 ? 0.12 : 0,
      headTilt: 0.03,
      armL: -0.5, armR: -0.5,
      armLZ: 1.5, armRZ: 1.5,
    }, t), t, commenter * 1.3, 1.15)} />);
    pip = {...pip, x: -1.58, y: -0.25, rotY: 0.5, mouth: idx === 7 ? 'smirk' : 'o', mouthScale: 0.8, eyeScale: 1.1};
    milo = {...milo, x: 1.68, y: -0.2, rotY: -0.5, mouth: 'frown', browY: 0.1, eyeOpen: 0.9};
    camZ = 7.45;
  } else if (idx === 4) {
    // fake coughing next to fridge, Milo recoils disgusted
    const coughBase = easeInOut(seg(lt, 1.7, 2.5));
    const cough = coughBase * (0.55 + 0.45 * (0.5 - 0.5 * Math.cos(lt * 7))); // batuk berulang: condong halus tiap batuk
    pip = talk({...pip, x: -0.85, rotY: 0.35, headTilt: cough * 0.2, squashY: 1,
      squashX: 1, eyeOpen: lerp(0.95, 0.35, cough),
      mouth: cough > 0.45 ? 'o' : 'smirk', mouthScale: lerp(0.9, 1.1, cough),
      armR: -1.9 - cough * 0.25, armRZ: -0.4, armL: 0.3 + Math.sin(lt * 2.4) * 0.15}, t, coughBase < 0.4);
    if (cough > 0.55) extras.push(<Drop key="sp" pos={[-0.1, 0.75, 1.0]} color="#bfe8ff" s={1.6} />);
    const recoil = easeOut(seg(lt, 1.8, 2.4));
    milo = {...milo, x: lerp(0.95, 1.45, recoil) + Math.sin(lt * 3.5) * 0.04 * recoil, rotY: -0.4, headTilt: -0.16 * recoil + Math.sin(lt * 2.6) * 0.05 * recoil,
      eyeOpen: lerp(0.55, 1.05, recoil), eyeScale: 1.15, browY: 0.12 * recoil,
      mouth: 'frown', mouthScale: 1.15, armLZ: lerp(0.3, 1.9, recoil), armRZ: lerp(0.3, 1.9, recoil),
      armL: -0.6 * recoil, armR: -0.6 * recoil};
    camZ = 7.45;
  } else if (idx === 5) {
    // lick jam rim + scoop peanut butter, Milo maximal disgust
    const lick = easeInOut(seg(lt, 0.8, 1.6)) * (1 - easeInOut(seg(lt, 2.0, 2.6))); // condong jilat pelan
    const scoop = easeInOut(seg(lt, 2.7, 3.6));
    pip = talk({...pip, x: -0.8 + Math.sin(lt * 3.2) * 0.05 * lick, rotY: 0.3, headTilt: 0.22 + lick * (0.06 + Math.sin(lt * 3.2) * 0.07), headTurn: 0.25 * lick,
      eyeOpen: lt < 2.3 ? 0.25 : 0.95, mouth: lt < 2.3 ? 'o' : 'smirk', mouthScale: 0.85,
      armL: -1.7 + Math.sin(lt * 3.2) * 0.12 * lick, armLZ: -0.55, armR: lerp(0.2, -2.2, scoop) + Math.sin(lt * 4.2) * 0.2 * scoop, armRZ: lerp(0.4, -0.7, scoop) + Math.cos(lt * 4.2) * 0.12 * scoop}, t, lt > 3.6);
    extras.push(<Jar key="jam" pos={[-0.05, 0.62 + Math.sin(lt * 3.2) * 0.03 * lick, 0.95]} body="#c62f4d" lid="#f4d35e" tilt={0.25 + Math.sin(lt * 3.2) * 0.08 * lick} />);
    extras.push(<Jar key="pb" pos={[0.55, -0.55, 0.95]} body="#d98a4b" lid="#8a5a3b" />);
    if (lt > 3.4) extras.push(<mesh key="pbblob" position={[0.1 + Math.sin(lt * 4.2) * 0.08, 0.95 + Math.cos(lt * 4.2) * 0.06, 1.0]} scale={[1, 0.8, 1]}>
      <sphereGeometry args={[0.11, 14, 10]} /><Clay color="#c97b3d" /></mesh>);
    const gag = easeInOut(seg(lt, 1.2, 2.2)); // jijik ditahan, tanpa pantul
    milo = {...milo, x: lerp(1.15, 1.4, gag), rotY: -0.45, squashY: 1, headTilt: -0.2 * gag,
      eyeOpen: 1.05, eyeScale: 1.2, browY: 0.14, mouth: 'frown', mouthScale: 1.35,
      armLZ: 2.0, armRZ: 2.0, armL: -0.7, armR: -0.7};
    camZ = 7.45; camX = 0.15;
  } else if (idx === 6) {
    // CTA: Pip points at camera, Milo thumbs-down-ish shrug behind
    const point = easeInOut(seg(lt, 0.3, 1.0));
    pip = talk({...pip, x: -0.45, rotY: 0.1, eyeScale: 1.15, mouth: 'grin', mouthScale: 1,
      armR: lerp(0, -1.55, point) + Math.sin(lt * 3.6) * 0.12 * point, armRZ: lerp(0.3, -0.15, point),
      armL: -0.4, armLZ: 1.6, headTilt: 0.03}, t);
    milo = {...milo, x: 1.25, rotY: -0.3, mouth: 'frown', armLZ: 1.7, armRZ: 1.7, armL: -0.5, armR: -0.5};
    extras.push(<mesh key="heart" position={[-0.45, 1.85 + Math.sin(t * 2.2) * 0.05, 0.9]} scale={[1 + Math.sin(t * 4.4) * 0.07, 1 + Math.sin(t * 4.4) * 0.07, 0.55]}>
      <sphereGeometry args={[0.17, 18, 14]} /><Clay color="#e23b3b" /></mesh>);
    camZ = 7.45;
  } else if (idx === 8) {
    // Milo tapes labels + splits shelves, Pip watches smug
    const tapeP = easeInOut(seg(lt, 1.0, 4.6));
    const press = easeInOut(seg(lt, 1.2, 4.4)); // tangan menekan tape berulang halus mengikuti garis
    milo = {...milo, x: lerp(0.3, 0.92, tapeP) + Math.sin(lt * 2.0) * 0.1 * press, rotY: -0.55, headTilt: 0.14 + Math.sin(lt * 2.0) * 0.05, headTurn: -0.3, pupilX: 0.04,
      eyeOpen: 0.8, mouth: lt > 4.8 ? 'grin' : 'closed', mouthScale: 0.85,
      armR: lerp(-1.65, -1.95, press) + Math.sin(lt * 4.6) * 0.18 * press, armRZ: -0.3 + Math.cos(lt * 4.6) * 0.08 * press, armL: -1.2 + Math.sin(lt * 2.4) * 0.15, armLZ: -0.5,
      squashY: 1};
    pip = talk({...pip, x: -1.12, rotY: 0.45, mouth: 'smirk', mouthScale: 1,
      eyeOpen: 0.7, browY: 0.05, armLZ: 1.15, armRZ: 1.15, armL: -0.55, armR: -0.55}, t, lt < 1 || lt > 4.8);
    // tape lines + labels appearing on fridge front
    const n = Math.floor(seg(lt, 1.0, 4.6) * 3.99);
    for (let i = 0; i < n; i++) {
      extras.push(<TapeStrip key={`tp${i}`} pos={[1.78, 1.15 - i * 0.8, -0.72]} len={1.25} rotZ={i % 2 ? 0.03 : -0.03} />);
      extras.push(<TapeStrip key={`lb${i}`} pos={[1.35, 1.32 - i * 0.8, -0.70]} len={0.4} rotZ={0.12} />);
    }
    extras.push(<group key="marker" position={[1.38 + Math.sin(lt * 2.0) * 0.1 * press, lerp(1.0, 0.7, press) + Math.sin(lt * 4.6) * 0.09 * press, 0.55]} rotation={[0, 0, -0.7]}>
      <mesh><capsuleGeometry args={[0.05, 0.3, 4, 10]} /><Clay color="#26355e" /></mesh>
    </group>);
    camZ = 7.45; camX = 0.2;
  } else if (idx === 9) {
    // juice safe: Pip hugs full bottle, Milo hands off, kingdom crown sparkle
    const hug = easeInOut(seg(lt, 0.4, 1.2));
    pip = talk({...pip, x: -0.7, rotY: 0.2, eyeOpen: 0.35, mouth: 'grin', mouthScale: 1.05,
      headTilt: 0.16, armL: lerp(0, -1.5, hug), armR: lerp(0, -1.5, hug),
      armLZ: lerp(0.3, -0.75, hug), armRZ: lerp(0.3, -0.75, hug),
      squashY: 1}, t, lt > 2.2);
    bottle = {juice: 0.95 + Math.sin(t * 2.6) * 0.01, pos: [-0.7 + Math.sin(t * 1.4) * 0.03, 0.05 + Math.sin(t * 1.7) * 0.02, 1.05], rotZ: 0.12 + Math.sin(t * 1.4) * 0.06, rotX: 0};
    milo = {...milo, x: 1.3, rotY: -0.35, mouth: 'closed', eyeOpen: 0.5,
      armLZ: 1.8 + Math.sin(lt * 3.0) * 0.18, armRZ: 1.8 - Math.sin(lt * 3.0) * 0.18, armL: -0.4, armR: -0.4, headTilt: -0.08 + Math.sin(lt * 1.8) * 0.05};
    if (lt > 3.2) extras.push(<group key="crown" position={[-0.7 + Math.sin(t * 1.4) * 0.03, 1.62 + Math.sin(t * 1.9) * 0.04, 0.5]} rotation={[0, 0, 0.1 + Math.sin(t * 1.4) * 0.05]}>
      <mesh><cylinderGeometry args={[0.3, 0.34, 0.2, 20]} /><Clay color="#f4c542" rough={0.25} /></mesh>
      {[-0.22, 0, 0.22].map((x) => (
        <mesh key={x} position={[x, 0.2, 0]}><coneGeometry args={[0.09, 0.24, 12]} /><Clay color="#f4c542" rough={0.25} /></mesh>
      ))}
    </group>);
    camZ = 7.45;
  } else {
    // theory shrug close-up Pip, Milo shrugs too
    const shrug = easeInOut(seg(lt, 0.5, 1.6));
    pip = talk({...pip, x: -0.55, rotY: 0.12, eyeScale: 1.12, browY: 0.1,
      mouth: lt > 3.4 ? 'smirk' : 'o', mouthScale: 0.9,
      armLZ: lerp(0.3, 2.1, shrug) + Math.sin(lt * 2.2) * 0.16 * shrug, armRZ: lerp(0.3, 2.1, shrug) + Math.sin(lt * 2.2) * 0.16 * shrug,
      armL: -0.45 * shrug, armR: -0.45 * shrug, headTilt: (0.03 + Math.sin(lt * 1.4) * 0.05) * shrug}, t);
    milo = {...milo, x: 1.15, rotY: -0.3, eyeOpen: 0.85, mouth: 'grin', mouthScale: 0.8,
      armLZ: lerp(0.3, 1.9, shrug) + Math.sin(lt * 2.2 + 1) * 0.14 * shrug, armRZ: lerp(0.3, 1.9, shrug) + Math.sin(lt * 2.2 + 1) * 0.14 * shrug, armL: -0.4 * shrug, armR: -0.4 * shrug};
    extras.push(<mesh key="q" position={[0.3, 2.0 + Math.sin(t * 1.8) * 0.06, 0.8]} rotation={[0, 0, Math.sin(t * 1.5) * 0.12]} scale={[0.8, 1, 0.5]}>
      <torusGeometry args={[0.2, 0.075, 12, 28, Math.PI * 1.35]} /><Clay color="#f4c542" rough={0.3} /></mesh>);
    camZ = 7.45;
  }

  // lapisan hidup: semua karakter bangun bergerak halus terus
  if (showPip) pip = alive(pip, t, 0, idx === 0 ? 0.55 : idx === 6 ? 0.55 : idx === 9 ? 0.45 : 1);
  if (showMilo) milo = alive(milo, t, 2.1, idx === 0 ? 0.3 : idx === 8 ? 0.45 : 1);

  return (
    <>
      <Backdrop idx={idx} />
      {showMilo && <Milo p={milo} />}
      {bottle && <Bottle {...bottle} />}
      {showPip && <Pip p={pip} />}
      {extras}
      {/* camera rig via group offset trick: handled by parent through key change */}
      <group position={[camX, camY, camZ]} />
    </>
  );
};

export const Full: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  const idx = Math.max(0, SEGS.findIndex((s, i) => t < (SEGS[i + 1]?.start ?? TOTAL)));
  const lt = t - SEGS[idx].start;
  const dur = SEGS[idx].dur + 0.2;
  const camZ = 7.45;
  const camX = idx === 1 ? -0.1 : idx === 5 || idx === 8 ? 0.18 : idx === 0 ? 0.15 : 0;
  const shake = 0; // camera shake dihapus: glide pelan saja
  const dark = idx === 7; // detective scene: dim room, desk-lamp mood
  const bg = dark ? '#232a3d' : idx === 3 ? '#cdbcf0' : idx === 10 ? '#d9c8f0' : '#f2d8ae';
  return (
    <AbsoluteFill style={{backgroundColor: bg}}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{fov: 46, position: [camX + shake, 1.38 + shake * 0.6, camZ], near: 0.1, far: 60}}
        gl={{antialias: true}}
        shadows
        onCreated={({camera}) => camera.lookAt(0, 0.55, 0)}
      >
        <color attach="background" args={[bg]} />
        <ambientLight intensity={dark ? 0.42 : 0.85} />
        <hemisphereLight args={['#fff2dd', '#8a5a3b', 0.55]} />
        <directionalLight
          position={[3.5, 6, 5]} intensity={dark ? 0.85 : 1.9} color="#ffe3b3" castShadow
          shadow-mapSize-width={1024} shadow-mapSize-height={1024}
          shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={6} shadow-camera-bottom={-3}
        />
        <pointLight position={[0, 3.5, 1.2]} intensity={14} color="#ffb84d" distance={9} decay={1.8} />
        <pointLight position={[2.05, 0.8, -0.6]} intensity={5} color="#bfe8d4" distance={4} decay={1.8} />
        <Scene t={t} />
      </ThreeCanvas>
      <Overlay t={t} />
      <Audio src={staticFile('final-mix.wav')} />
    </AbsoluteFill>
  );
};
