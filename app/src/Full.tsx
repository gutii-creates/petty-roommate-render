import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Arm, Bottle, Brows, Clay, Eye, Kitchen, Leg, Milo, Mouth, Pip, Pose, easeInOut, easeOut, lerp, seg} from './Hook';

// segment timing from Piper VO video2 (audio2/segments.json) + 0.2s gaps, total 64.6s
export const SEGS = [
  {sp: 0, start: 0, dur: 6.293, text: "My roommate's alarm goes off at 4 AM every day. He sleeps through it. I don't. Beep. Beep. Beep. Through the wall."},
  {sp: 0, start: 6.493, dur: 5.96, text: 'I knocked. I texted him. I left sticky notes on his door. He said he needed it for his morning run. He has never run.'},
  {sp: 1, start: 12.653, dur: 4.392, text: 'An alarm you sleep through is not an alarm. It is a weapon aimed at your roommate.'},
  {sp: 2, start: 17.245, dur: 6.8, text: 'Four AM is not morning. That is still legally night. He knew exactly what he was doing.'},
  {sp: 0, start: 24.245, dur: 5.279, text: 'So I stopped complaining. I bought ten tiny alarm clocks. Then I hid them all over his room.'},
  {sp: 0, start: 29.724, dur: 5.886, text: 'One under his pillow. One inside his shoe. One taped behind his headboard. Each one set fifteen minutes apart.'},
  {sp: 0, start: 35.81, dur: 3.29, text: 'Real petty roommate story. Follow, because the update is better.'},
  {sp: 3, start: 39.3, dur: 3.916, text: 'You did not fight the alarm. You became the alarm.'},
  {sp: 0, start: 43.416, dur: 6.664, text: 'At 4 AM, his alarm rang. Then mine. Then mine again. By five thirty, he was awake, hunting clocks like buried treasure.'},
  {sp: 0, start: 50.28, dur: 7.496, text: 'That night, he deleted his 4 AM alarm himself, and said, quote, for sleep hygiene. Silence. Beautiful, beautiful silence.'},
  {sp: 0, start: 57.976, dur: 5.824, text: 'So tell me your theory. Was he really a deep sleeper, or was that alarm his revenge? Drop it in the comments.'},
];
export const TOTAL = 64.6;
const SPEAKERS = [
  {user: 'u/AlarmClockAvenger', color: '#f5821f', accent: '#0e7c86'},
  {user: 'u/SnoozeButtonSam', color: '#a8d93a', accent: '#d93a3a'},
  {user: 'u/FourAMClub', color: '#f06bb4', accent: '#f4d35e'},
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

// ---------- video2 props ----------
const AlarmClock: React.FC<{pos:[number,number,number]; color?:string; s?:number; rotZ?:number; ring?:number}> =
({pos,color='#e23b3b',s=1,rotZ=0,ring=0}) => (
  <group position={[pos[0] + Math.sin(ring * 11) * 0.012 * (ring ? 1 : 0), pos[1], pos[2]]}
    rotation={[0,0,rotZ + (ring ? Math.sin(ring * 11) * 0.035 : 0)]} scale={s}>
    <mesh rotation={[Math.PI/2,0,0]} castShadow><cylinderGeometry args={[0.34,0.34,0.16,28]} /><Clay color={color} rough={0.35} /></mesh>
    <mesh position={[0,0,0.09]} rotation={[Math.PI/2,0,0]}><cylinderGeometry args={[0.28,0.28,0.03,28]} /><Clay color="#fff6e8" rough={0.5} /></mesh>
    {/* hands pointing exactly 4:00 — minute up, hour to 4 */}
    <B pos={[0,0.11,0.12]} size={[0.04,0.22,0.02]} color="#26355e" />
    <group position={[0,0,0.12]} rotation={[0,0,-2.094]}>
      <B pos={[0,0.08,0]} size={[0.055,0.16,0.02]} color="#26355e" />
    </group>
    {[0,1,2,3].map((i)=>(
      <mesh key={i} position={[Math.sin(i*Math.PI/2)*0.23,Math.cos(i*Math.PI/2)*0.23,0.115]}>
        <sphereGeometry args={[0.022,10,8]} /><Clay color="#26355e" /></mesh>
    ))}
    <mesh position={[0,0,0.13]}><sphereGeometry args={[0.045,12,10]} /><Clay color="#e23b3b" /></mesh>
    {[-1,1].map((sd)=>(
      <group key={sd}>
        <mesh position={[sd*0.26,0.34,0]} rotation={[0,0,sd*-0.5]} castShadow>
          <sphereGeometry args={[0.14,16,12]} /><Clay color="#f4c542" rough={0.3} /></mesh>
        <Cy pos={[sd*0.2,-0.42,0]} r={0.035} h={0.2} color="#26355e" rot={[0,0,sd*0.35]} />
      </group>
    ))}
  </group>
);
const BeepRings: React.FC<{pos:[number,number,number]; t?:number}> = ({pos,t=0}) => (
  <group position={pos} scale={1 + Math.sin(t * 6) * 0.1}>
    {[0.55,0.8].map((r)=>(
      <mesh key={r} rotation={[0,0,0.6]}>
        <torusGeometry args={[r,0.028,8,32,Math.PI*0.9]} />
        <meshBasicMaterial color="#ffd23e" />
      </mesh>
    ))}
  </group>
);
const Phone: React.FC<{pos:[number,number,number]; rotZ?:number; del?:number}> = ({pos,rotZ=0,del=0}) => (
  <group position={pos} rotation={[0,0,rotZ]}>
    <B pos={[0,0,0]} size={[0.42,0.8,0.07]} color="#26355e" rough={0.3} />
    <mesh position={[0,0.03,0.045]}><planeGeometry args={[0.34,0.66]} />
      <meshStandardMaterial color="#bfe8ff" emissive="#7fc4e8" emissiveIntensity={0.7} roughness={0.3} /></mesh>
    <B pos={[-0.12 * del,0.18,0.06]} size={[0.24 * (1 - del),0.09,0.02]} color="#e23b3b" />
    <B pos={[0,-0.05,0.06]} size={[0.24,0.05,0.02]} color="#ffffff" />
    <B pos={[0,-0.2,0.06]} size={[0.24,0.05,0.02]} color="#ffffff" />
  </group>
);
const Sticky: React.FC<{pos:[number,number,number]; color:string; rotZ:number; t?:number}> = ({pos,color,rotZ,t=0}) => (
  <B pos={pos} size={[0.34,0.34,0.02]} color={color} rot={[Math.sin(t * 1.8 + pos[0] * 3) * 0.07,0,rotZ + Math.sin(t * 1.8 + pos[0] * 3) * 0.04]} rough={0.85} />
);
const Shoe: React.FC<{pos:[number,number,number]}> = ({pos}) => (
  <group position={pos}>
    <B pos={[0,0.08,0]} size={[0.85,0.16,0.42]} color="#ffffff" rough={0.6} />
    <mesh position={[-0.08,0.3,0]} scale={[1.5,0.75,0.85]} castShadow>
      <sphereGeometry args={[0.3,20,14]} /><Clay color="#3a6bd9" rough={0.55} /></mesh>
    <B pos={[-0.32,0.42,0]} size={[0.3,0.3,0.36]} color="#2e55b0" rough={0.6} />
    {[0.05,0.2,0.35].map((x)=>(<B key={x} pos={[x,0.48,0]} size={[0.07,0.05,0.3]} color="#ffffff" />))}
  </group>
);
const ClockBox: React.FC<{pos:[number,number,number]}> = ({pos}) => (
  <group position={pos}>
    <B pos={[0,0,0]} size={[1.5,0.85,0.9]} color="#c98d54" rough={0.85} />
    <B pos={[0,0.46,0]} size={[1.56,0.1,0.96]} color="#b57a42" rough={0.85} />
    <AlarmClock pos={[-0.38,0.72,0.1]} s={0.62} color="#e23b3b" />
    <AlarmClock pos={[0.34,0.74,-0.05]} s={0.62} color="#2e7d74" rotZ={0.12} />
  </group>
);
// bed in front of a sleeper: blanket covers body, head stays visible
const Blanket: React.FC<{x:number; color:string; stripe:string}> = ({x,color,stripe}) => (
  <group position={[x,-1.28,0.75]}>
    <B pos={[0,0.42,0]} size={[1.7,0.85,0.85]} color={color} rough={0.92} />
    <B pos={[0,0.8,0.05]} size={[1.72,0.14,0.88]} color={stripe} rough={0.92} />
    <B pos={[0,0.12,0.46]} size={[1.5,0.3,0.04]} color={stripe} rough={0.92} />
  </group>
);
const Pillow: React.FC<{x:number; y?:number}> = ({x,y=-0.62}) => (
  <B pos={[x,y,-0.25]} size={[1.15,0.42,0.55]} color="#ffffff" rot={[0,0,0.05]} rough={0.95} />
);
const Zzz: React.FC<{pos:[number,number,number]; t?:number}> = ({pos,t=0}) => (
  <group position={[pos[0] + Math.sin(t * 0.8) * 0.05, pos[1] + Math.sin(t * 1.1) * 0.07, pos[2]]}>
    {[0,1,2].map((i)=>(
      <group key={i} position={[i*0.24,i*0.26,0]} scale={0.7+i*0.35}>
        <B pos={[0,0.11,0]} size={[0.3,0.07,0.03]} color="#bfe8ff" />
        <B pos={[0,0,0]} size={[0.3,0.07,0.03]} color="#bfe8ff" rot={[0,0,-0.85]} />
        <B pos={[0,-0.11,0]} size={[0.3,0.07,0.03]} color="#bfe8ff" />
      </group>
    ))}
  </group>
);

// ---------- tidur rebahan: horizontal di kasur, mata tertutup, selimut ----------
// Kepala di kiri (rotZ positif memiringkan badan ke kiri), kaki ke kanan tertutup selimut.
const LyingBed: React.FC<{x:number; color:string; stripe:string; headboard?:string}> = ({x,color,stripe,headboard='#6b4a8a'}) => (
  <group position={[x,0,0.3]}>
    <B pos={[-1.02,-0.55,-0.18]} size={[0.2,1.3,1.0]} color={headboard} />
    <B pos={[0,-0.98,0]} size={[2.15,0.34,1.05]} color="#f2e8ff" rough={0.9} />
    <B pos={[-0.68,-0.7,-0.05]} size={[0.78,0.3,0.9]} color="#ffffff" rough={0.95} />
    {/* selimut menutupi badan bawah sampai kaki */}
    <B pos={[0.42,-0.92,0.14]} size={[1.25,0.34,1.02]} color={color} rough={0.92} />
    <B pos={[-0.16,-0.78,0.16]} size={[0.16,0.14,1.04]} color={stripe} rough={0.92} />
  </group>
);
const Sleeper: React.FC<{who:'pip'|'milo'; p:Pose; x:number; y?:number; rotZ?:number; s?:number; t:number; waking?:boolean}> =
({who,p,x,y=-0.3,rotZ=1.32,s=0.88,t,waking=false}) => {
  const breath = 1 + 0.014 * Math.sin(t * 1.35); // napas pelan saja, tanpa pantulan
  const pose = {...p, x:0, y:0, rotY:0, eyeOpen: waking ? p.eyeOpen : Math.min(p.eyeOpen,0.08),
    armL: waking ? p.armL : 0.25, armR: waking ? p.armR : 0.25, armLZ: waking ? p.armLZ : 0.18, armRZ: waking ? p.armRZ : 0.18};
  return (
    <group position={[x,y,0.38]} rotation={[0,0,rotZ]} scale={[s,s*breath,s]}>
      {who === 'pip' ? <Pip p={pose} /> : <Milo p={pose} />}
    </group>
  );
};

// ---------- video2 backdrops (location changes every scene) ----------
const NightBedroom: React.FC<{wall:string; blanket:string; stripe:string; curtain:string; poster:[string,string]}> =
({wall,blanket,stripe,curtain,poster}) => (
  <group>
    <Room wall={wall} floor="#4a3a5e" rug="#5e4a7a" trim="#372a47" />
    <Win x={1.55} sky="#1d2a52" glow="#16223f" curtain={curtain} />
    <Pic x={-1.5} y={2.65} c1={poster[0]} c2={poster[1]} />
    <Shelf x={-1.3} y={1.55} />
    {/* stars outside feel: small dots on wall side */}
    {[[-0.4,3.3],[0.2,3.55],[0.75,3.25]].map(([x,y],i)=>(
      <mesh key={i} position={[x,y,-2.15]}><sphereGeometry args={[0.045,10,8]} />
        <meshStandardMaterial color="#fff3c4" emissive="#ffd98a" emissiveIntensity={1.6} /></mesh>
    ))}
    {/* nightstand */}
    <group position={[2.0,-1.28,-1.25]}>
      <B pos={[0,0.42,0]} size={[0.85,0.85,0.8]} color="#6b4a8a" />
      <B pos={[0,0.62,0.42]} size={[0.65,0.3,0.04]} color="#54386e" />
      <mesh position={[0,0.62,0.46]}><sphereGeometry args={[0.06,12,10]} /><Clay color="#f4d35e" /></mesh>
    </group>
    <Plant x={-2.1} s={0.8} />
  </group>
);
const Hallway: React.FC = () => (
  <group>
    <Room wall="#e8dcc8" floor="#8a6a4a" rug="#b5443c" trim="#c9b896" />
    {/* Milo's door center-right with sticky notes */}
    <group position={[1.05,0.3,-2.18]}>
      <B pos={[0,0,0]} size={[1.5,3.6,0.12]} color="#7a4a2b" />
      <B pos={[0,0.75,0.08]} size={[1.15,1.7,0.05]} color="#8a5a3b" />
      <B pos={[0,-1.05,0.08]} size={[1.15,1.2,0.05]} color="#8a5a3b" />
      <mesh position={[-0.55,0,0.14]}><sphereGeometry args={[0.09,14,10]} /><Clay color="#f4c542" rough={0.3} /></mesh>
    </group>
    {/* Pip's door left, slightly open glow */}
    <group position={[-1.75,0.3,-2.18]}>
      <B pos={[0,0,0]} size={[1.3,3.6,0.12]} color="#2e7d74" />
      <B pos={[0,0.75,0.08]} size={[0.98,1.7,0.05]} color="#359488" />
      <mesh position={[0.45,0,0.14]}><sphereGeometry args={[0.09,14,10]} /><Clay color="#f4c542" rough={0.3} /></mesh>
      <B pos={[0.72,-0.2,0.1]} size={[0.1,3.2,0.05]} color="#ffd98a" />
    </group>
    <Pic x={-0.15} y={2.9} c1="#f7ead0" c2="#e2725b" w={0.62} />
    <FloorLamp x={2.25} shade="#f4d35e" />
    <Plant x={-2.35} s={0.85} />
  </group>
);
const DawnBedroom: React.FC = () => (
  <group>
    <Room wall="#f2c9a8" floor="#7a5a6e" rug="#c98a6a" trim="#5e4453" />
    <Win x={1.55} sky="#ffb37a" glow="#ffcf9e" curtain="#e2725b" />
    <Pic x={-1.5} y={2.65} c1="#cdbcf0" c2="#7a4fd0" />
    <Shelf x={-1.3} y={1.55} />
    <group position={[2.0,-1.28,-1.25]}>
      <B pos={[0,0.42,0]} size={[0.85,0.85,0.8]} color="#8a5a3b" />
      <B pos={[0,0.62,0.42]} size={[0.65,0.3,0.04]} color="#6f4527" />
    </group>
    <Plant x={-2.1} s={0.8} />
  </group>
);
const DayBedroom: React.FC = () => (
  <group>
    <Room wall="#d9c8f0" floor="#8a6a9a" rug="#a88ac8" trim="#6e5482" />
    <Win x={1.55} sky="#a8d8f0" glow="#cfeaf8" curtain="#7a4fd0" />
    <Pic x={-1.5} y={2.65} c1="#f2c6de" c2="#f4d35e" />
    <Shelf x={-1.3} y={1.55} />
    <group position={[2.0,-1.28,-1.25]}>
      <B pos={[0,0.42,0]} size={[0.85,0.85,0.8]} color="#8a5a3b" />
      <B pos={[0,0.62,0.42]} size={[0.65,0.3,0.04]} color="#6f4527" />
    </group>
    {/* empty made bed — Milo is out */}
    <group position={[1.15,-1.28,-1.45]}>
      <B pos={[-1.05,0.8,0]} size={[0.24,1.7,1.1]} color="#6b4a8a" />
      <B pos={[0,0.4,0]} size={[2.3,0.5,1.2]} color="#f2e8ff" rough={0.9} />
      <B pos={[0.25,0.56,0.05]} size={[1.9,0.3,1.26]} color="#7a4fd0" rough={0.9} />
      <B pos={[-0.7,0.74,0]} size={[0.8,0.3,0.95]} color="#ffffff" rough={0.95} />
    </group>
    <Plant x={-2.1} s={0.8} />
  </group>
);
const SplitWall: React.FC = () => (
  <group position={[0.08,0.9,-0.9]}>
    <B pos={[0,0,0]} size={[0.34,4.6,0.5]} color="#8a7a9e" rough={0.9} />
    <B pos={[0,2.32,0]} size={[0.5,0.16,0.66]} color="#6e5f82" />
  </group>
);
const Backdrop: React.FC<{idx:number}> = ({idx}) => {
  switch (idx) {
    case 0: return <NightBedroom wall="#3d4a7a" blanket="#2e7d74" stripe="#f4d35e" curtain="#26355e" poster={['#bfe3f2','#e2725b']} />; // kamar Pip malam
    case 1: return <Hallway />;                                            // lorong pintu Milo
    case 2: return <LivingRoom wall="#bfe0d4" sofa="#2e7d74" cushion="#3f9a8d" rug="#e2725b" sky="#a8d8f0" curtain="#f4d35e" lamp="#f4d35e" />; // ruang tamu
    case 3: return <Bedroom />;                                            // kamar komentator
    case 4: return <MorningKitchen />;                                     // dapur pagi, kotak alarm
    case 5: return <DayBedroom />; // kamar Milo SIANG, Milo pergi — Pip tanam alarm
    case 6: return <LivingRoom wall="#f6d9b8" sofa="#c65a3a" cushion="#d97a52" rug="#2e7d74" sky="#ffd9a0" curtain="#2e7d74" lamp="#e2725b" />; // CTA ruang tamu hangat
    case 7: return <Detective />;                                          // ruangan detektif
    case 8: return <DawnBedroom />;                                        // kamar Milo subuh
    case 9: return <NightBedroom wall="#3d4a7a" blanket="#2e7d74" stripe="#f4d35e" curtain="#26355e" poster={['#bfe3f2','#e2725b']} />; // kamar Pip tenang
    default: return <LivingRoom wall="#f6e3c8" sofa="#2e7d74" cushion="#3f9a8d" rug="#f4d35e" sky="#bfe8ff" curtain="#e2725b" lamp="#f4d35e" />; // ruang tamu PAGI penutup
  }
};

// ---------- scenes ----------
const Scene: React.FC<{t: number}> = ({t}) => {
  const idx = Math.max(0, SEGS.findIndex((s, i) => t < (SEGS[i + 1]?.start ?? TOTAL)));
  const lt = t - SEGS[idx].start;
  let pip = blink(base(t, -1.05), t);
  let milo = blink(base(t, 0.85), t + 1);
  milo = {...milo, eyeOpen: Math.min(milo.eyeOpen, 0.55)};
  let showPip = true, showMilo = true;
  const extras: React.ReactNode[] = [];
  let camX = 0; const camZ = 7.45;

  if (idx === 0) {
    // hook: Pip awake in bed, Milo asleep other side, alarm ringing between
    const wake = easeInOut(seg(lt, 1.6, 2.6));
    pip = talk({...pip, x: -0.88, y: -0.32, rotY: 0.3,
      eyeOpen: lerp(0.15, 1, wake), eyeScale: lerp(1, 1.22, wake),
      browY: lerp(0, 0.14, wake), browAngry: easeInOut(seg(lt, 3.2, 4.2)) * 0.8,
      mouth: lt < 2.4 ? 'closed' : 'frown', mouthScale: 1.05,
      headTurn: 0.35 * wake, pupilX: 0.04 * wake,
      armLZ: 1.5, armRZ: 1.5, armL: -0.4 + Math.sin(lt * 3.2) * 0.18 * (1 - wake), armR: -0.4 - Math.sin(lt * 3.2) * 0.18 * (1 - wake)}, t, lt > 2.6);
    milo = {...milo, eyeOpen: 0.05, mouth: 'o', mouthScale: 0.5, headTilt: 0.05, armLZ: 0.45, armRZ: 0.45};
    showMilo = false; // Milo REBAHAN tidur nyenyak, mata tertutup
    extras.push(<SplitWall key="wall" />);
    extras.push(<Pillow key="pp" x={-0.95} />);
    extras.push(<Blanket key="bp" x={-0.95} color="#2e7d74" stripe="#f4d35e" />);
    extras.push(<LyingBed key="bedm" x={1.18} color="#7a4fd0" stripe="#f06bb4" />);
    extras.push(<Sleeper key="sleepm" who="milo" p={milo} x={1.18} t={t} />);
    extras.push(<AlarmClock key="ac" pos={[1.78, 0.72, 0.75]} s={0.95} ring={lt > 1.2 ? t : 0} />);
    if (lt > 1.2) extras.push(<BeepRings key="br" pos={[1.78, 0.72, 0.9]} t={t} />);
    extras.push(<group key="z" position={[0.52,0.3,0.6]} scale={0.55}><Zzz pos={[0,0,0]} t={t} /></group>);
  } else if (idx === 1) {
    // hallway: Pip knocks, sticky notes, Milo peeks sleepy, running shoes untouched
    const knock = easeInOut(seg(lt, 0.4, 1.2));
    const knockPulse = Math.sin(lt * 7) * 0.2 * knock * (1 - easeInOut(seg(lt, 3.6, 4.4)));
    pip = talk({...pip, x: -0.75 + knock * 0.12, rotY: 0.45, browAngry: 0.55, browY: -0.04,
      headTilt: knockPulse * 0.12, headTurn: 0.3,
      mouth: 'frown', mouthScale: 0.95,
      armR: lerp(-0.4, -2.15, knock) + knockPulse, armRZ: -0.45, armL: 0.25, armLZ: 0.8}, t, lt > 1.4);
    milo = {...milo, x: 1.35 + Math.sin(lt * 0.9) * 0.09, rotY: -0.35, eyeOpen: 0.45, headTilt: 0.14 + Math.sin(lt * 1.3) * 0.05, headTurn: -0.25, pupilX: -0.04,
      mouth: 'o', mouthScale: 0.6, armLZ: 0.6, armRZ: 0.6};
    const notes: Array<[number,number,string,number]> = [
      [0.72,1.35,'#f4d35e',-0.1],[1.25,1.5,'#f4a9c8',0.12],[1.55,1.05,'#a8e6cf',-0.06],
      [0.85,0.85,'#f4d35e',0.08],[1.4,0.55,'#ffd23e',-0.14]];
    const n = Math.min(notes.length, 1 + Math.floor(seg(lt, 1.6, 3.4) * notes.length));
    notes.slice(0, n).forEach(([x,y,c,r],i)=>extras.push(<Sticky key={i} pos={[x,y,-2.02]} color={c} rotZ={r} t={t} />));
    extras.push(<Phone key="ph" pos={[-0.05, 0.15, 0.95]} rotZ={-0.15} />);
    extras.push(<Shoe key="sh" pos={[1.75, -1.22, 0.55]} />);
    extras.push(<Zzz key="z" pos={[1.85, 1.05, 0.5]} t={t} />);
  } else if (idx === 2 || idx === 3 || idx === 7) {
    const kind = idx === 2 ? 1 : idx === 3 ? 2 : 3;
    extras.push(<Commenter key="c" kind={kind} p={alive(talk({
      ...base(t, 0), y: 0.12, eyeScale: 1.12,
      browAngry: idx === 2 ? 0.75 : 0.15, browY: idx === 3 ? 0.12 : 0,
      headTilt: 0.03, armL: -0.5, armR: -0.5, armLZ: 1.5, armRZ: 1.5,
    }, t), t, kind * 1.3, 1.15)} />);
    pip = {...pip, x: -1.58, y: -0.25, rotY: 0.5, mouth: idx === 7 ? 'smirk' : 'o', mouthScale: 0.8, eyeScale: 1.1};
    milo = {...milo, x: 1.68, y: -0.2, rotY: -0.5, mouth: 'frown', browY: 0.1, eyeOpen: 0.35, headTilt: 0.12};
  } else if (idx === 4) {
    // kitchen morning: Pip with box of ten clocks, plotting smile
    showMilo = false;
    const lift = easeInOut(seg(lt, 1.8, 3.0));
    pip = talk({...pip, x: lerp(-1.55, -0.85, easeInOut(seg(lt, 0.2, 1.8))), rotY: 0.3, mouth: 'smirk', mouthScale: 1.05,
      eyeOpen: 0.8, browY: 0.06, headTilt: 0.05,
      armL: lerp(0.2, -1.35, lift), armR: lerp(0.2, -1.35, lift),
      armLZ: lerp(0.6, -0.55, lift), armRZ: lerp(0.6, -0.55, lift)}, t);
    if (lt < 2.0) pip = walk(pip, t, 0, 5.5, 1 - easeInOut(seg(lt, 1.5, 2.0)));
    extras.push(<ClockBox key="box" pos={[0.75, lerp(-0.95, -0.55, lift) + Math.sin(t * 1.7) * 0.02 * lift, 0.85]} />);
    extras.push(<AlarmClock key="a1" pos={[1.7, -0.85, 0.7]} s={0.8} color="#f4a9c8" />);
    extras.push(<AlarmClock key="a2" pos={[-1.85, -0.85, 0.7]} s={0.8} color="#3a6bd9" rotZ={-0.1} />);
    camX = 0.1;
  } else if (idx === 5) {
    // Milo's room: Pip plants clocks, Milo fast asleep
    const plant = easeInOut(seg(lt, 0.6, 2.2));
    const roam = easeInOut(seg(lt, 2.2, 3.0));
    pip = talk({...pip, x: lerp(-1.5, -0.55, plant) + Math.sin(lt * 1.15) * 0.7 * roam,
      rotY: 0.5 + Math.cos(lt * 1.15) * 0.35 * roam,
      mouth: 'smirk', mouthScale: 0.9, eyeOpen: 0.85, headTilt: 0.1 + Math.sin(lt * 2.2) * 0.05,
      headTurn: Math.cos(lt * 1.15) * 0.2 * roam,
      armR: lerp(0.2, -1.8, plant) + Math.sin(lt * 3.4) * 0.22 * plant, armRZ: -0.5, armL: -0.5, armLZ: 0.9}, t, lt > 2.4);
    pip = walk(pip, t, 0, 5.5, Math.max(plant * (1 - roam), roam * 0.85));
    showMilo = false; // Milo pergi siang hari, kamarnya kosong
    extras.push(<ClockBox key="box" pos={[-1.7, -0.95, 0.8]} />);
    if (lt > 1.2) extras.push(<AlarmClock key="a1" pos={[0.55, -0.35, 0.95]} s={0.72} />);
    if (lt > 2.6) { extras.push(<Shoe key="sh" pos={[-1.75, -1.22, 0.6]} />);
      extras.push(<AlarmClock key="a2" pos={[-1.75, -0.72, 0.75]} s={0.6} color="#2e7d74" />); }
    if (lt > 4.0) extras.push(<AlarmClock key="a3" pos={[1.15, 0.15, 0.55]} s={0.72} color="#3a6bd9" rotZ={0.15} />);
  } else if (idx === 6) {
    const point = easeInOut(seg(lt, 0.3, 1.0));
    pip = talk({...pip, x: -0.45, rotY: 0.1, eyeScale: 1.15, mouth: 'grin', mouthScale: 1,
      armR: lerp(0, -1.55, point), armRZ: lerp(0.3, -0.15, point),
      armL: -0.4, armLZ: 1.6, headTilt: 0.03}, t);
    milo = {...milo, x: 1.25, rotY: -0.3, mouth: 'frown', eyeOpen: 0.45, headTilt: 0.12,
      armLZ: 1.7, armRZ: 1.7, armL: -0.5, armR: -0.5};
    extras.push(<AlarmClock key="ac" pos={[0.45, 1.7 + Math.sin(t * 1.6) * 0.04, 0.8]} s={0.85} ring={t} />);
  } else if (idx === 8) {
    // dawn: alarms cascade, Milo awake hunting, Pip peeks smug
    const hunt = easeInOut(seg(lt, 2.8, 5.2));
    const rise = easeInOut(seg(lt, 1.5, 3.1)); // rebahan -> duduk -> berdiri, halus satu arah
    const huntRun = easeInOut(seg(lt, 3.4, 4.2));
    milo = {...milo, x: lerp(1.1, 0.35, hunt) + Math.sin((lt - 3.4) * 1.9) * 0.75 * huntRun,
      y: lerp(-0.3, 0.02, rise), rotY: (-0.4 + Math.cos((lt - 3.4) * 1.9) * 0.55 * huntRun) * rise,
      eyeOpen: lerp(0.05, 1.05, easeInOut(seg(lt, 0.9, 2.1))), eyeScale: 1.2,
      browY: 0.14 * rise, mouth: 'o', mouthScale: lerp(0.5, 1.1, rise), headTilt: lerp(0.05, -0.08, hunt),
      armL: lerp(0.3, -1.9, hunt), armR: lerp(0.3, -1.4, hunt), armLZ: lerp(0.45, 1.4, hunt), armRZ: lerp(0.45, 1.2, hunt)};
    pip = talk({...pip, x: -1.3, rotY: 0.5, mouth: 'smirk', mouthScale: 1.05,
      eyeOpen: 0.75, browY: 0.06, armLZ: 1.15, armRZ: 1.15, armL: -0.55, armR: -0.55}, t, lt > 3.4);
    extras.push(<LyingBed key="bedm" x={1.18} color="#7a4fd0" stripe="#f06bb4" headboard="#8a5a3b" />);
    if (rise < 1) { showMilo = false;
      extras.push(<Sleeper key="risem" who="milo" p={{...milo, eyeOpen: Math.max(milo.eyeOpen, 0.05)}}
        x={lerp(1.18, 0.75, rise)} y={lerp(-0.3, -0.12, rise)} rotZ={lerp(1.32, 0, rise)} s={lerp(0.88, 1, rise)} t={t} waking />);
    }
    if (rise >= 1) milo = walk(milo, t, 0, 7, Math.max(hunt * (1 - huntRun), huntRun));
    extras.push(<AlarmClock key="a0" pos={[1.95, 0.35, 0.8]} s={0.95} ring={t} />);
    if (lt > 1.2) extras.push(<BeepRings key="b0" pos={[1.95, 0.35, 0.95]} t={t} />);
    extras.push(<AlarmClock key="a1" pos={[-0.35, -0.9, 0.85]} s={0.8} color="#2e7d74" rotZ={0.2} ring={lt > 2.6 ? t : 0} />);
    extras.push(<AlarmClock key="a2" pos={[0.85, -0.95, 0.9]} s={0.8} color="#3a6bd9" rotZ={-0.15} ring={lt > 3.6 ? t : 0} />);
    extras.push(<Shoe key="sh" pos={[-1.0, -1.22, 0.65]} />);
    if (lt > 2.6) extras.push(<BeepRings key="b1" pos={[-0.35, -0.9, 1.0]} t={t} />);
  } else if (idx === 9) {
    // quiet night: Milo deletes alarm on phone, Pip sleeps peacefully
    const del = easeInOut(seg(lt, 1.2, 2.6));
    milo = talk({...milo, x: 0.95, y: -0.3, rotY: -0.35, eyeOpen: 0.85, headTilt: 0.16,
      mouth: lt > 3.4 ? 'grin' : 'closed', mouthScale: 0.85,
      armR: lerp(0.2, -1.7, del) + Math.sin(lt * 6) * 0.09 * del * (1 - easeInOut(seg(lt, 4.6, 5.4))), armRZ: -0.45, armL: -1.2, armLZ: -0.5}, t, lt > 3.2 && lt < 5.2);
    pip = {...pip, eyeOpen: lerp(0.35, 0.05, easeInOut(seg(lt, 2.8, 4.6))),
      mouth: 'grin', mouthScale: 0.75, headTilt: 0.05, armLZ: 0.45, armRZ: 0.45};
    showPip = false; // Pip REBAHAN tidur, mata tertutup
    extras.push(<SplitWall key="wall" />);
    extras.push(<LyingBed key="bedp" x={-0.98} color="#2e7d74" stripe="#f4d35e" />);
    extras.push(<Sleeper key="sleepp" who="pip" p={pip} x={-0.98} t={t} waking={lt < 4.6} />);
    extras.push(<Pillow key="pm" x={0.95} />);
    extras.push(<Blanket key="bm" x={0.95} color="#7a4fd0" stripe="#f06bb4" />);
    extras.push(<Phone key="ph" pos={[0.35, 0.35 + Math.sin(t * 1.7) * 0.015, 0.95]} rotZ={0.12 + Math.sin(lt * 6) * 0.02 * del} del={easeInOut(seg(lt, 2.2, 4.4))} />);
    if (lt > 4.8) extras.push(<Zzz key="z" pos={[-1.62, 0.28, 0.6]} t={t} />);
    extras.push(<AlarmClock key="ac" pos={[1.95, -0.9, 0.7]} s={0.8} color="#8a8a8a" rotZ={1.35} />);
  } else {
    const shrug = easeInOut(seg(lt, 0.5, 1.6));
    pip = talk({...pip, x: -0.55, rotY: 0.12, eyeScale: 1.12, browY: 0.1,
      mouth: lt > 3.8 ? 'smirk' : 'o', mouthScale: 0.9,
      armLZ: lerp(0.3, 2.1, shrug) + Math.sin(lt * 2.2) * 0.16 * shrug, armRZ: lerp(0.3, 2.1, shrug) + Math.sin(lt * 2.2) * 0.16 * shrug,
      armL: -0.45 * shrug, armR: -0.45 * shrug, headTilt: (0.03 + Math.sin(lt * 1.4) * 0.05) * shrug}, t);
    milo = {...milo, x: 1.15, rotY: -0.3, eyeOpen: 0.45, headTilt: 0.14, mouth: 'grin', mouthScale: 0.8,
      armLZ: lerp(0.3, 1.9, shrug) + Math.sin(lt * 2.2 + 1) * 0.14 * shrug, armRZ: lerp(0.3, 1.9, shrug) + Math.sin(lt * 2.2 + 1) * 0.14 * shrug, armL: -0.4 * shrug, armR: -0.4 * shrug};
    extras.push(<AlarmClock key="ac" pos={[0.3, 1.95 + Math.sin(t * 1.6) * 0.045, 0.8]} s={0.9} rotZ={Math.sin(t * 1.3) * 0.06} />);
    extras.push(<Zzz key="z" pos={[1.6, 1.0, 0.5]} t={t} />);
  }

  // lapisan hidup: semua karakter bangun bergerak halus terus (tidur rebahan tidak ikut)
  if (showPip) pip = alive(pip, t, 0, idx === 0 ? 0.45 : idx === 4 ? 0.4 : idx === 6 ? 0.55 : 1);
  if (showMilo && idx !== 8) milo = alive(milo, t, 2.1, idx === 9 ? 0.4 : idx === 1 ? 0.7 : 1);
  if (showMilo && idx === 8) milo = alive(milo, t, 2.1, 0.35);

  return (
    <>
      <Backdrop idx={idx} />
      {showMilo && <Milo p={milo} />}
      {showPip && <Pip p={pip} />}
      {extras}
      <group position={[camX, 1.38, camZ]} />
    </>
  );
};

export const Full: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  const idx = Math.max(0, SEGS.findIndex((s, i) => t < (SEGS[i + 1]?.start ?? TOTAL)));
  const camX = idx === 4 ? 0.1 : 0;
  const dark = idx === 7;
  const night = idx === 0 || idx === 9;
  const bg = dark ? '#232a3d' : night ? '#3d4a7a' : idx === 8 ? '#f2c9a8' : idx === 3 ? '#cdbcf0' : idx === 10 ? '#d9c8f0' : '#f2d8ae';
  return (
    <AbsoluteFill style={{backgroundColor: bg}}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{fov: 46, position: [camX, 1.38, 7.45], near: 0.1, far: 60}}
        gl={{antialias: true}}
        shadows
        onCreated={({camera}) => camera.lookAt(0, 0.55, 0)}
      >
        <color attach="background" args={[bg]} />
        <ambientLight intensity={dark ? 0.42 : night ? 0.62 : 0.85} />
        <hemisphereLight args={['#fff2dd', '#8a5a3b', 0.55]} />
        <directionalLight
          position={[3.5, 6, 5]} intensity={dark ? 0.85 : night ? 1.25 : 1.9} color="#ffe3b3" castShadow
          shadow-mapSize-width={1024} shadow-mapSize-height={1024}
          shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={6} shadow-camera-bottom={-3}
        />
        <pointLight position={[0, 3.5, 1.2]} intensity={14} color="#ffb84d" distance={9} decay={1.8} />
        <pointLight position={[2.05, 0.8, -0.6]} intensity={5} color="#bfe8d4" distance={4} decay={1.8} />
        <Scene t={t} />
      </ThreeCanvas>
      <Overlay t={t} />
      <Audio src={staticFile('final-mix-video2.wav')} />
    </AbsoluteFill>
  );
};
