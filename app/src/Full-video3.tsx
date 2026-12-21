import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Arm, Brows, Clay, Eye, Leg, Milo, Mouth, Pip, Pose, easeInOut, lerp, seg} from './Hook';

// Video 3 SENDOK — visual persis script Gutii, jangan diubah.
// Karakter script: Biru Toska (protagonis), Si Oranye (teman sekamar), Hijau Lime (komentator).
// Timing Piper VO (audio3spoon/segments.json) + 0.3s gaps, total 30.539s
export const SEGS3 = [
  {sp: 0, start: 0, dur: 3.699, text: 'Every spoon in our kitchen is GONE. Not one single spoon left!'},
  {sp: 0, start: 3.999, dur: 2.167, text: 'I know it was you. Where are all the spoons?!'},
  {sp: 1, start: 6.466, dur: 5.023, text: 'Check the trash can. Roommates who hate washing dishes throw spoons away.'},
  {sp: 0, start: 11.789, dur: 5.773, text: 'So I tore the couch apart... and found DOZENS of spoons hidden inside! Forty spoons. And snack wrappers.'},
  {sp: 2, start: 17.862, dur: 2.577, text: 'I was too lazy to wash just one spoon!'},
  {sp: 0, start: 20.739, dur: 1.788, text: 'Forty spoons... because of ONE spoon?!'},
  {sp: 3, start: 22.827, dur: 4.605, text: '40 spoons?! He was literally building a silverware army.'},
  {sp: 0, start: 27.732, dur: 1.807, text: 'What would you do? Drop your theories!'},
];
export const TOTAL3 = 30.539;
const SEGS = SEGS3;
const TOTAL = TOTAL3;
const SPEAKERS = [
  {user: 'u/SpoonVictim', color: '#12b5a5', accent: '#0e7c86'},
  {user: 'u/SpoonGhost', color: '#a8d93a', accent: '#3f9155'},
  {user: 'u/OrangeRoommate', color: '#f5821f', accent: '#26355e'},
  {user: 'u/DishWasherHero', color: '#f06bb4', accent: '#f4d35e'},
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
      {sp === 2 && <div style={{position: 'absolute', top: -16, left: '50%', transform: 'translateX(-50%)', width: 86, height: 40, borderRadius: '50px 50px 8px 8px', background: '#26355e'}} />}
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

// ---------- karakter script: Biru Toska / Si Oranye / Hijau Lime ----------
const Blob: React.FC<{p:Pose; color:string; belly:string; sleeve:string; shoe:string; shape?:'round'|'tall'|'square'; red?:number; z?:number; s?:number}> =
({p,color,belly,sleeve,shoe,shape='round',red=0,z=0.38,s=1}) => (
  <group position={[p.x,p.y,z]} rotation={[0,p.rotY,0]} scale={[p.squashX*s,p.squashY*s,s]}>
    <Leg side={-1} rotX={p.legL} color={color} shoe={shoe} />
    <Leg side={1} rotX={p.legR} color={color} shoe={shoe} />
    {shape === 'square' ? (
      <mesh position={[0,0.05,0]} castShadow><boxGeometry args={[1.35,1.5,1.15]} /><Clay color={color} /></mesh>
    ) : shape === 'tall' ? (
      <mesh position={[0,0.08,0]} scale={[0.92,1,0.88]} castShadow>
        <capsuleGeometry args={[0.66,0.62,10,32]} /><Clay color={color} /></mesh>
    ) : (
      <mesh position={[0,0,0]} scale={[1,1.08,0.92]} castShadow>
        <sphereGeometry args={[0.74,40,30]} /><Clay color={color} /></mesh>
    )}
    <mesh position={[0,-0.34,0.55]} scale={[0.72,0.95,0.42]}>
      <sphereGeometry args={[0.42,28,20]} /><Clay color={belly} /></mesh>
    {red > 0 && (
      <mesh position={[0,0.22,0.5]} scale={[0.95,0.8,0.45]}>
        <sphereGeometry args={[0.55,28,20]} />
        <meshPhysicalMaterial color="#ff5a4d" transparent opacity={red*0.38} roughness={0.4} clearcoat={0.5} />
      </mesh>
    )}
    <Arm side={-1} rotX={p.armL} rotZ={p.armLZ} color={color} sleeve={sleeve} />
    <Arm side={1} rotX={p.armR} rotZ={p.armRZ} color={color} sleeve={sleeve} />
    <group position={[0,0.28,0]} rotation={[p.headTilt,p.headTurn,0]}>
      <Eye x={-0.24} open={p.eyeOpen} scale={p.eyeScale} px={p.pupilX} py={p.pupilY} />
      <Eye x={0.24} open={p.eyeOpen} scale={p.eyeScale} px={p.pupilX} py={p.pupilY} />
      <Brows y={p.browY} angry={p.browAngry} color="#2b1a12" />
      <mesh position={[-0.47,-0.16,0.48]} scale={[1,0.7,0.4]}><sphereGeometry args={[0.11,16,12]} /><Clay color={belly} /></mesh>
      <mesh position={[0.47,-0.16,0.48]} scale={[1,0.7,0.4]}><sphereGeometry args={[0.11,16,12]} /><Clay color={belly} /></mesh>
      <Mouth kind={p.mouth} s={p.mouthScale} />
      {/* hair tuft */}
      {[[0,0.72,0,0.15],[-0.24,0.64,0.04,-0.45],[0.25,0.65,-0.02,0.5]].map(([x,y,zz,r],i)=>(
        <mesh key={i} position={[x,y,zz]} rotation={[0,0,r]} castShadow>
          <capsuleGeometry args={[0.1,0.22,6,14]} /><Clay color={sleeve} rough={0.5} /></mesh>
      ))}
    </group>
  </group>
);
// karakter versi 1 pilihan Gutii: Toska hoodie kuning (Pip) + Oranye piyama mint (Milo)
const Toska: React.FC<{p:Pose; red?:number; z?:number; s?:number}> = ({p,red=0,z,s=1}) => (
  <group position={[0,0,(z ?? 0.38) - 0.38]} scale={s}>
    <Pip p={p} />
    {red > 0 && (
      <mesh position={[p.x, p.y + 0.3, 0.95]} scale={[1.0, 0.85, 0.4]}>
        <sphereGeometry args={[0.55, 28, 20]} />
        <meshPhysicalMaterial color="#ff5a4d" transparent opacity={red * 0.35} roughness={0.4} clearcoat={0.5} />
      </mesh>
    )}
  </group>
);
const Orange: React.FC<{p:Pose; z?:number; s?:number}> = ({p,z,s=1}) => (
  <group position={[0,0,z ?? 0.38]} scale={s}>
    <Milo p={p} />
  </group>
);
const Lime: React.FC<{p:Pose; z?:number; s?:number}> = ({p,z,s}) => (
  <Blob p={p} color="#a8d93a" belly="#d8f29a" sleeve="#3f9155" shoe="#26355e" shape="square" z={z} s={s} />
);

// ---------- props sendok ----------
const Spoon: React.FC<{pos:[number,number,number]; rot?:[number,number,number]; s?:number}> = ({pos,rot=[0,0,0],s=1}) => (
  <group position={pos} rotation={rot} scale={s}>
    <Cy pos={[0,-0.22,0]} r={0.035} h={0.55} color="#d7dee8" />
    <mesh position={[0,0.22,0]} scale={[0.85,1.25,0.32]} castShadow>
      <sphereGeometry args={[0.14,20,14]} />
      <meshPhysicalMaterial color="#eef3f9" roughness={0.08} clearcoat={1} metalness={0.55} />
    </mesh>
    <mesh position={[0,0.22,0.035]} scale={[0.62,1.0,0.2]}>
      <sphereGeometry args={[0.14,20,14]} />
      <meshPhysicalMaterial color="#c3d2e2" roughness={0.12} clearcoat={1} metalness={0.5} />
    </mesh>
  </group>
);
const Fork: React.FC<{pos:[number,number,number]; rotZ?:number}> = ({pos,rotZ=0}) => (
  <group position={pos} rotation={[0,0,rotZ]}>
    <Cy pos={[0,-0.24,0]} r={0.035} h={0.52} color="#d7dee8" />
    <B pos={[0,0.1,0]} size={[0.2,0.16,0.04]} color="#eef3f9" rough={0.2} />
    {[-0.075,-0.025,0.025,0.075].map((x)=>(
      <B key={x} pos={[x,0.32,0]} size={[0.035,0.3,0.035]} color="#eef3f9" rough={0.2} />
    ))}
  </group>
);
const Knife: React.FC<{pos:[number,number,number]; rotZ?:number}> = ({pos,rotZ=0}) => (
  <group position={pos} rotation={[0,0,rotZ]}>
    <Cy pos={[0,-0.3,0]} r={0.045} h={0.42} color="#5b3a24" />
    <mesh position={[0.03,0.22,0]} scale={[0.55,1.6,0.16]} castShadow>
      <sphereGeometry args={[0.16,20,14]} />
      <meshPhysicalMaterial color="#eef3f9" roughness={0.1} clearcoat={1} metalness={0.55} />
    </mesh>
  </group>
);
const CutleryDrawer: React.FC<{pos:[number,number,number]; open:number; t:number}> = ({pos,open,t}) => (
  <group position={pos}>
    {/* counter + cabinet */}
    <B pos={[0,-0.55,-0.35]} size={[3.4,1.5,1.1]} color="#3e6b5e" rough={0.55} />
    <B pos={[0,0.28,-0.35]} size={[3.55,0.13,1.25]} color="#e8c184" rough={0.4} />
    {[-1.05,1.05].map((x)=>(
      <B key={x} pos={[x,-0.72,0.22]} size={[1.15,0.95,0.04]} color="#356052" rough={0.55} />
    ))}
    {/* drawer pulled out toward camera, ONLY forks + knives, zero spoons */}
    <group position={[0,0.02,lerp(0.05,0.95,open)]} rotation={[0.32,0,0]}>
      <B pos={[0,-0.18,0]} size={[2.2,0.12,1.15]} color="#a06a42" rough={0.5} />
      <B pos={[0,0.02,0.6]} size={[2.2,0.52,0.09]} color="#8a5a3b" rough={0.5} />
      <B pos={[-1.08,0.02,0]} size={[0.09,0.52,1.15]} color="#8a5a3b" rough={0.5} />
      <B pos={[1.08,0.02,0]} size={[0.09,0.52,1.15]} color="#8a5a3b" rough={0.5} />
      <B pos={[0,0.02,-0.55]} size={[2.2,0.52,0.09]} color="#8a5a3b" rough={0.5} />
      <Cy pos={[0,0.05,0.72]} r={0.04} h={0.7} color="#f4c542" rot={[0,0,Math.PI/2]} />
      {/* dividers */}
      {[-0.36,0.36].map((x)=>(
        <B key={x} pos={[x,-0.02,0]} size={[0.05,0.3,1.05]} color="#c98d54" />
      ))}
      {/* forks scattered left+middle, knives right — NO spoons */}
      <Fork pos={[-0.78,0.22,0.15]} rotZ={1.35} />
      <Fork pos={[-0.62,0.26,-0.22]} rotZ={1.7} />
      <Fork pos={[-0.15,0.22,0.2]} rotZ={1.45} />
      <Fork pos={[0.08,0.27,-0.25]} rotZ={1.85} />
      <Knife pos={[0.68,0.23,0.12]} rotZ={1.5} />
      <Knife pos={[0.88,0.27,-0.2]} rotZ={1.75} />
      <Knife pos={[-0.9,0.25,-0.3]} rotZ={1.6} />
    </group>
    {/* cereal bowl on counter, NO spoon */}
    <group position={[1.25,0.48,0.05]}>
      <mesh castShadow><cylinderGeometry args={[0.5,0.32,0.34,26]} /><Clay color="#e2725b" rough={0.35} /></mesh>
      <mesh position={[0,0.16,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[0.45,26]} />
        <meshPhysicalMaterial color="#ffffff" roughness={0.08} clearcoat={1} /></mesh>
      {[-0.26,-0.04,0.2,0.32,-0.16,0.08].map((x,i)=>(
        <mesh key={i} position={[x,0.2+Math.sin(t*1.3+i*1.9)*0.012,(i%3-1)*0.15]} rotation={[Math.PI/2,0,i]}>
          <torusGeometry args={[0.07,0.03,8,18]} /><Clay color="#e8a33d" rough={0.55} /></mesh>
      ))}
    </group>
    <Cy pos={[-1.35,0.58,-0.5]} r={0.17} h={0.44} color="#f4d35e" />
  </group>
);
const Phone2: React.FC<{pos:[number,number,number]; rotZ?:number; t?:number}> = ({pos,rotZ=0,t=0}) => (
  <group position={pos} rotation={[0,0,rotZ]}>
    <B pos={[0,0,0]} size={[0.42,0.8,0.07]} color="#26355e" rough={0.3} />
    <mesh position={[0,0.03,0.045]}><planeGeometry args={[0.34,0.66]} />
      <meshStandardMaterial color="#bfe8ff" emissive="#7fc4e8" emissiveIntensity={0.75} roughness={0.3} /></mesh>
    {[0.2,0.02,-0.16].map((y,i)=>(
      <B key={y} pos={[Math.sin(t*3+i*2)*0.03,y,0.06]} size={[0.24,0.07,0.02]} color={i===1?'#f5821f':'#ffffff'} />
    ))}
  </group>
);
const BowlStack: React.FC<{pos:[number,number,number]}> = ({pos}) => (
  <group position={pos}>
    {[0,0.24,0.48,0.72].map((y,i)=>(
      <mesh key={y} position={[Math.sin(i*2.4)*0.05,y,0]} rotation={[0,0,Math.sin(i*3)*0.07]} castShadow>
        <cylinderGeometry args={[0.46,0.3,0.26,24]} />
        <Clay color={['#e2725b','#f4d35e','#7fb8a4','#f06bb4'][i]} rough={0.4} />
      </mesh>
    ))}
  </group>
);
const SpoonPile: React.FC<{pos:[number,number,number]; t:number; s?:number; n?:number}> = ({pos,t,s=1,n=16}) => (
  <group position={pos} scale={s}>
    {Array.from({length:n}).map((_,i)=>{
      const a = i*2.399; const r = 0.16+((i*37)%10)*0.075;
      return (
        <Spoon key={i}
          pos={[Math.cos(a)*r, ((i*29)%5)*0.07 + Math.sin(t*1.8+i)*0.008, Math.sin(a)*r*0.55]}
          rot={[Math.PI/2.25, 0, a]} s={0.92} />
      );
    })}
    {/* sparkles */}
    {[[-0.55,0.55,0.2],[0.3,0.75,0.25],[0.75,0.45,0.1]].map(([x,y,z],i)=>(
      <mesh key={i} position={[x,y+Math.sin(t*2.4+i*2.1)*0.05,z]} rotation={[0,0,t*0.7+i]} scale={0.8+Math.sin(t*3+i)*0.25}>
        <octahedronGeometry args={[0.09]} />
        <meshBasicMaterial color="#fff3a0" />
      </mesh>
    ))}
  </group>
);
const SnackWrapper: React.FC<{pos:[number,number,number]; color:string; rotZ:number}> = ({pos,color,rotZ}) => (
  <group position={pos} rotation={[0.3,0.2,rotZ]}>
    <B pos={[0,0,0]} size={[0.55,0.4,0.07]} color={color} rough={0.35} />
    <B pos={[0,0.22,0]} size={[0.57,0.08,0.09]} color="#e8e8e8" rough={0.4} />
    <B pos={[0,-0.22,0]} size={[0.57,0.08,0.09]} color="#e8e8e8" rough={0.4} />
    <mesh position={[0,0,0.05]}><circleGeometry args={[0.12,18]} /><meshStandardMaterial color="#fff6e8" roughness={0.6} /></mesh>
  </group>
);
const Drops: React.FC<{pos:[number,number,number]; t:number; color?:string; n?:number}> = ({pos,t,color='#8fd8ff',n=4}) => (
  <group position={pos}>
    {Array.from({length:n}).map((_,i)=>{
      const ph = (t*0.9+i/n)%1;
      return (
        <mesh key={i} position={[(i-(n-1)/2)*0.34, -ph*0.55, 0.1]} scale={[0.65,1.35,0.65]}>
          <sphereGeometry args={[0.06,12,10]} />
          <meshPhysicalMaterial color={color} roughness={0.05} clearcoat={1} transparent opacity={0.95-ph*0.5} />
        </mesh>
      );
    })}
  </group>
);
const TrashCan: React.FC<{pos:[number,number,number]}> = ({pos}) => (
  <group position={pos}>
    <mesh castShadow><cylinderGeometry args={[0.42,0.34,0.95,24]} /><Clay color="#9aa3ad" rough={0.35} /></mesh>
    <mesh position={[0,0.5,0]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[0.42,0.045,10,28]} /><Clay color="#7a828c" rough={0.35} /></mesh>
    <mesh position={[0,0.48,0]} rotation={[-Math.PI/2,0,0]}><circleGeometry args={[0.38,24]} />
      <meshStandardMaterial color="#3a3f47" roughness={0.9} /></mesh>
    <Spoon pos={[0.12,0.72,0.05]} rot={[0.4,0,0.55]} s={0.85} />
    <mesh position={[-0.18,0.62,-0.05]} scale={[1,0.8,1]}><sphereGeometry args={[0.16,14,10]} /><Clay color="#fff6e8" rough={0.9} /></mesh>
  </group>
);
const KitchenBg: React.FC = () => (
  <group>
    <Room wall="#f2d8ae" floor="#8a5a3b" rug="#b5443c" trim="#6f4527" />
    <Win x={-1.75} sky="#ffd9a0" glow="#ffe3b3" curtain="#e2725b" />
    <Shelf x={0.9} y={2.8} />
    <Pic x={-0.55} y={2.7} c1="#bfe3f2" c2="#e2725b" w={0.65} />
    <Plant x={2.25} s={0.85} />
  </group>
);

// ---------- scenes persis script ----------
const Scene3: React.FC<{t:number}> = ({t}) => {
  const idx = Math.max(0, SEGS.findIndex((s,i)=>t < (SEGS[i+1]?.start ?? TOTAL)));
  const lt = t - SEGS[idx].start;
  let tos = blink(base(t,-1.0), t);
  let ora = blink(base(t,0.9), t+1);
  let showTos = true, showOra = true;
  const extras: React.ReactNode[] = [];
  let backdrop: React.ReactNode = null;

  if (idx === 0) {
    // POV goyang HP: laci dibuka kasar -> mangkuk sereal -> wajah Toska pegang kepala
    backdrop = <KitchenBg />;
    const yank = easeInOut(seg(lt,0.25,0.85));
    const face = easeInOut(seg(lt,2.35,2.95));
    showOra = false;
    if (face < 1) {
      // tangan Toska dari bawah frame menarik laci
      extras.push(<CutleryDrawer key="dr" pos={[lerp(-0.25,0.15,easeInOut(seg(lt,1.2,2.2))),-0.25,0.55]} open={yank} t={t} />);
      extras.push(
        <group key="hand" position={[lerp(-0.9,-0.35,yank),-0.55+Math.sin(lt*9)*0.03,1.85]} rotation={[0,0,0.5]}>
          <mesh castShadow><capsuleGeometry args={[0.17,0.75,6,16]} /><Clay color="#12b5a5" /></mesh>
          <mesh position={[0.08,0.52,0]} castShadow><sphereGeometry args={[0.2,18,14]} /><Clay color="#12b5a5" /></mesh>
          {[-0.13,0,0.13].map((dx)=>(
            <mesh key={dx} position={[0.08+dx,0.72,0.05]} rotation={[0.5,0,dx*2]} castShadow>
              <capsuleGeometry args={[0.055,0.16,4,10]} /><Clay color="#12b5a5" /></mesh>
          ))}
        </group>
      );
      showTos = false;
    }
    if (face > 0) {
      tos = talk({...tos, x:0, y:lerp(-0.35,0.05,face), rotY:0,
        eyeScale:1.45, eyeOpen:1, browY:0.18, browAngry:0.3,
        mouth:'o', mouthScale:1.7, headTilt:Math.sin(lt*7)*0.05,
        armL:-0.7, armR:-0.7, armLZ:2.45, armRZ:2.45}, t, lt > 2.9);
      showTos = true;
      extras.push(<CutleryDrawer key="dr2" pos={[1.55,-1.05,0.1]} open={1} t={t} />);
    }
  } else if (idx === 1) {
    // ruang tengah: Toska berkacak pinggang menunjuk, Oranye santai sofa main HP
    backdrop = <LivingRoom wall="#bfe0d4" sofa="#2e7d74" cushion="#3f9a8d" rug="#e2725b" sky="#ffd9a0" curtain="#f4d35e" lamp="#f4d35e" />;
    const point = easeInOut(seg(lt,0.25,0.9));
    const handsUp = easeInOut(seg(lt,1.15,1.7)) * (1 - easeInOut(seg(lt,2.15,2.7)));
    tos = talk({...tos, x:-1.05, rotY:0.42,
      eyeOpen:0.62, eyeScale:1.05, browAngry:0.85, browY:-0.05,
      mouth:'frown', mouthScale:1.0, headTilt:0.06, headTurn:0.3, pupilX:0.04,
      armL:-0.35, armLZ:2.15, // berkacak pinggang
      armR: lerp(0.2,-1.72,point)+Math.sin(lt*4.2)*0.13*point, armRZ:-0.3}, t);
    ora = {...ora, x:0.95, y:-0.38, rotY:-0.3,
      eyeOpen: lerp(0.55,1,handsUp), eyeScale: lerp(1,1.25,handsUp),
      browY:0.12*handsUp, headTilt: lerp(0.22,-0.05,handsUp), headTurn:-0.25*handsUp,
      pupilY: lerp(-0.05,0.02,handsUp),
      mouth: handsUp > 0.4 ? 'o' : 'grin', mouthScale:0.85,
      armL: lerp(-1.25,-2.5,handsUp), armR: lerp(-1.25,-2.5,handsUp),
      armLZ: lerp(-0.55,1.15,handsUp), armRZ: lerp(-0.55,1.15,handsUp),
      legL:0.55, legR:-0.25};
    extras.push(<Phone2 key="ph" pos={[0.95,-0.15+handsUp*0.55,1.05]} rotZ={-0.12+handsUp*0.5} t={t} />);
    extras.push(<BowlStack key="bs1" pos={[-1.95,-1.25,0.55]} />);
    extras.push(<BowlStack key="bs2" pos={[2.0,-1.25,0.45]} />);
    extras.push(<BowlStack key="bs3" pos={[0.15,-1.25,1.15]} />);
  } else if (idx === 2) {
    // split-screen: kotak Reddit pojok atas (overlay), Lime pegang dagu lalu lompat kaget
    backdrop = <LivingRoom wall="#d9c8f0" sofa="#7a4fd0" cushion="#9678d8" rug="#f4d35e" sky="#a8d8f0" curtain="#7a4fd0" lamp="#f4d35e" />;
    const jumpT = seg(lt,3.55,4.35);
    const jump = Math.sin(jumpT*Math.PI) * (lt > 3.55 && lt < 4.6 ? 1 : 0);
    const lime = alive(talk({...base(t,0.85), y:-0.1+jump*0.55,
      eyeScale: lerp(1.05,1.5,jump), eyeOpen:1, browY: lerp(0.05,0.2,jump),
      mouth: jump > 0.35 ? 'o' : 'smirk', mouthScale: lerp(0.85,1.5,jump),
      headTilt: lerp(0.1,-0.06,jump),
      armR: lerp(-2.3,-2.7,jump), armRZ: lerp(-1.25,1.2,jump), // pegang dagu -> tangan ke atas
      armL: lerp(-0.6,-2.7,jump), armLZ: lerp(1.5,1.2,jump),
      legL: jump*0.7, legR: -jump*0.7}, t), t, 1.3, 0.85);
    extras.push(<Lime key="lime" p={lime} />);
    extras.push(<TrashCan key="tc" pos={[-1.35,-0.85,0.75]} />);
    tos = {...tos, x:-2.0, y:-0.3, rotY:0.55, eyeScale:1.15, browY:0.12, mouth:'o', mouthScale:0.9};
    showOra = false;
  } else if (idx === 3) {
    // low angle: bongkar sofa, bantal diangkat, sendok berkilau, Toska terduduk, Oranye kabur berjinjit
    backdrop = <LivingRoom wall="#f6d9b8" sofa="#c65a3a" cushion="#d97a52" rug="#2e7d74" sky="#ffb37a" curtain="#2e7d74" lamp="#e2725b" />;
    const lift = easeInOut(seg(lt,0.7,2.0));
    const reveal = easeInOut(seg(lt,1.9,2.7));
    const sit = easeInOut(seg(lt,3.1,4.0));
    const flee = easeInOut(seg(lt,3.4,5.6));
    tos = talk({...tos,
      x: lerp(-0.75,-1.25,sit), y: lerp(0.02,-0.62,sit),
      rotY: lerp(0.4,0.15,sit),
      eyeScale: lerp(1.05,1.4,reveal), browY:0.16*reveal,
      mouth: reveal > 0.35 ? 'o' : 'frown', mouthScale: lerp(0.9,1.65,reveal),
      headTilt: lerp(0.18,-0.08,sit),
      armL: lerp(-1.9,-0.4,sit), armR: lerp(-1.9,-0.4,sit),
      armLZ: lerp(-0.7,1.6,sit), armRZ: lerp(-0.7,1.6,sit),
      legL: sit*1.25, legR: sit*1.05}, t, lt > 2.6);
    ora = {...ora,
      x: lerp(1.35,2.35,flee), y: lerp(-0.05,0.12,flee)+Math.abs(Math.sin(lt*6))*0.05*flee,
      rotY: lerp(-0.4,-1.15,flee),
      eyeOpen:0.95, eyeScale:1.25, browY:0.14,
      mouth:'o', mouthScale:0.9, headTilt:0.1,
      armL:-1.4, armR:-1.4, armLZ:0.9, armRZ:0.9,
      legL: Math.sin(lt*6)*0.5*flee, legR: -Math.sin(lt*6)*0.5*flee};
    // sofa cushion lifted by Toska
    extras.push(
      <group key="cush" position={[lerp(0.15,-1.05,lift), lerp(-0.55,1.25,lift), 0.45]} rotation={[lift*-0.5,0,lift*0.35]}>
        <B pos={[0,0,0]} size={[1.35,0.42,1.05]} color="#d97a52" rough={0.9} />
        <B pos={[0,0.24,0]} size={[1.2,0.1,0.9]} color="#e89a72" rough={0.9} />
      </group>
    );
    if (reveal > 0.05) {
      extras.push(<SpoonPile key="sp" pos={[0.35,-0.52,0.95]} t={t} s={0.55+reveal*0.6} n={18} />);
      extras.push(<SnackWrapper key="sw1" pos={[-0.25,-0.8,1.05]} color="#e23b3b" rotZ={0.4} />);
      extras.push(<SnackWrapper key="sw2" pos={[1.0,-0.85,0.95]} color="#3a6bd9" rotZ={-0.5} />);
      extras.push(<SnackWrapper key="sw3" pos={[0.55,-0.62,1.15]} color="#f4d35e" rotZ={0.9} />);
    }
    if (sit > 0.4) extras.push(<Drops key="tears" pos={[-1.25,0.35,1.0]} t={t} color="#8fd8ff" n={3} />);
    if (flee > 0.1) extras.push(<Drops key="sweat" pos={[ora.x,1.15,0.9]} t={t} color="#bfe8ff" n={4} />);
  } else if (idx === 4) {
    // two-shot: Oranye alasan garuk kepala angkat bahu tangan ke dada mata melirik atas
    backdrop = <LivingRoom wall="#bfe0d4" sofa="#2e7d74" cushion="#3f9a8d" rug="#e2725b" sky="#ffd9a0" curtain="#f4d35e" lamp="#f4d35e" />;
    const scratch = easeInOut(seg(lt,0.3,1.0)) * (1-easeInOut(seg(lt,1.7,2.2)));
    const chest = easeInOut(seg(lt,1.6,2.2));
    ora = talk({...ora, x:0.95, rotY:-0.35,
      eyeOpen:0.8, pupilY:0.055, pupilX:-0.04, // melirik atas hindari kontak mata
      browY:0.13, headTilt:0.14+Math.sin(lt*5)*0.05*scratch,
      mouth:'grin', mouthScale:0.95,
      armR: lerp(-2.75,-1.55,chest)+Math.sin(lt*11)*0.16*scratch, armRZ: lerp(-1.15,-0.75,chest),
      armL: lerp(-0.6,-1.55,chest), armLZ: lerp(1.7,-0.75,chest)}, t);
    tos = {...tos, x:-1.15, rotY:0.45, eyeOpen:0.6, browAngry:0.95, browY:-0.06,
      mouth:'frown', mouthScale:1.1, headTilt:0.05,
      armL:-0.35, armLZ:2.15, armR:-1.72+Math.sin(lt*4)*0.12, armRZ:-0.3};
    extras.push(<SpoonPile key="sp" pos={[0.0,-0.58,1.05]} t={t} s={1.05} n={18} />);
  } else if (idx === 5) {
    // Toska tepuk dahi keras tubuh bergetar (dari script)
    backdrop = <LivingRoom wall="#bfe0d4" sofa="#2e7d74" cushion="#3f9a8d" rug="#e2725b" sky="#ffd9a0" curtain="#f4d35e" lamp="#f4d35e" />;
    const palm = easeInOut(seg(lt,0.35,0.8));
    const shake = palm * (1-easeInOut(seg(lt,1.25,1.75)));
    tos = talk({...tos, x:-0.75+Math.sin(lt*34)*0.022*shake, y:0.02+Math.sin(lt*29)*0.018*shake,
      rotY:0.3, eyeOpen: lerp(0.6,0.12,palm), browAngry:0.9,
      mouth:'frown', mouthScale:1.15, headTilt:0.3*palm,
      armR: lerp(-1.7,-2.85,palm), armRZ: lerp(-0.3,-1.05,palm),
      armL:-0.35, armLZ:2.15}, t, lt > 0.8);
    ora = {...ora, x:1.15, rotY:-0.35, eyeOpen:0.75, pupilY:0.05, browY:0.12,
      mouth:'grin', mouthScale:0.9, headTilt:0.15,
      armL:-1.55, armR:-1.55, armLZ:-0.75, armRZ:-0.75};
    extras.push(<SpoonPile key="sp" pos={[0.25,-0.58,1.05]} t={t} s={1.05} n={18} />);
    return finish(backdrop, showTos, tos, showOra, ora, extras, t, idx, 1);
  } else {
    // close-up Toska sandar meja tangan di dagu berkedip heran tunjuk bawah (idx 6 komentar, 7 CTA)
    backdrop = <KitchenBg />;
    const cta = idx === 7;
    const pointDown = cta ? easeInOut(seg(lt,0.35,0.9)) : 0;
    tos = talk({...tos, x:-0.55, y:0.08, rotY:0.12,
      eyeScale:1.22, browY:0.14,
      mouth: cta ? 'grin' : 'o', mouthScale: cta ? 1.05 : 1.0,
      headTilt:0.08+Math.sin(lt*1.6)*0.04,
      armR: lerp(-2.2,0.8,pointDown), armRZ: lerp(-0.95,0.3,pointDown),
      armL:-0.85, armLZ:-0.55}, t, cta);
    ora = {...ora, x:1.65, y:-0.1, rotY:-0.4, eyeOpen:0.6, headTilt:0.14,
      mouth:'grin', mouthScale:0.85, armL:-1.55, armR:-1.55, armLZ:-0.75, armRZ:-0.75};
    extras.push(<B key="table" pos={[-0.55,-0.95,1.05]} size={[2.3,0.14,0.95]} color="#a06a42" rough={0.45} />);
    extras.push(<SpoonPile key="sp" pos={[0.55,-0.6,1.0]} t={t} s={0.95} n={16} />);
    extras.push(<Spoon key="hero" pos={[1.38,0.55+Math.sin(t*1.8)*0.05,0.9]} rot={[0,0,-0.5+Math.sin(t*1.4)*0.08]} s={1.35} />);
  }
  return finish(backdrop, showTos, tos, showOra, ora, extras, t, idx, 0);
};
const finish = (backdrop:React.ReactNode, showTos:boolean, tos:Pose, showOra:boolean, ora:Pose,
  extras:React.ReactNode[], t:number, idx:number, red:number) => {
  const t2 = showTos ? alive(tos, t, 0, idx === 0 ? 0.35 : 0.9) : tos;
  const o2 = showOra ? alive(ora, t, 2.1, idx === 3 ? 0.4 : 0.85) : ora;
  return (
    <>
      {backdrop}
      {showOra && <Orange p={o2} />}
      {showTos && <Toska p={t2} red={red} />}
      {extras}
    </>
  );
};

export const Full3: React.FC = () => {
  const frame = useCurrentFrame();
  const {fps, width, height} = useVideoConfig();
  const t = frame / fps;
  const idx = Math.max(0, SEGS.findIndex((s,i)=>t < (SEGS[i+1]?.start ?? TOTAL)));
  const lt = t - SEGS[idx].start;
  // kamera persis script: POV goyang adegan1, low angle naik adegan4, close-up adegan6
  let camX = 0, camY = 1.38, camZ = 7.45, lookY = 0.55, shakeX = 0, shakeY = 0, rotZ = 0;
  if (idx === 0) {
    const face = easeInOut(seg(lt,2.35,2.95));
    camZ = lerp(6.1,6.7,face); camY = lerp(1.05,1.3,face); lookY = lerp(0.15,0.5,face);
    camX = Math.sin(lt*2.3)*0.22*(1-face*0.5);
    shakeX = Math.sin(lt*13.7)*0.035; shakeY = Math.cos(lt*11.3)*0.03; rotZ = Math.sin(lt*9.1)*0.012;
  } else if (idx === 3) {
    const rise = easeInOut(seg(lt,0.4,3.2));
    camY = lerp(0.25,1.35,rise); camZ = lerp(6.6,7.45,rise); lookY = lerp(0.05,0.55,rise);
  } else if (idx >= 6) {
    camZ = 6.55; camY = 1.3; lookY = 0.5;
  } else if (idx === 2) {
    camZ = 7.7;
  }
  const bounce = Math.abs(Math.sin(t*5.2));
  return (
    <AbsoluteFill style={{backgroundColor: '#f2d8ae', fontFamily: 'Arial, Helvetica, sans-serif'}}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{fov: 46, position: [camX+shakeX, camY+shakeY, camZ], near: 0.1, far: 60}}
        gl={{antialias: true}}
        shadows
        onCreated={({camera}) => { camera.lookAt(camX*0.6, lookY, 0); camera.rotation.z += rotZ; }}
      >
        <color attach="background" args={['#f2d8ae']} />
        <ambientLight intensity={0.88} />
        <hemisphereLight args={['#fff2dd', '#8a5a3b', 0.55]} />
        <directionalLight
          position={[3.5, 6, 5]} intensity={1.9} color="#ffe3b3" castShadow
          shadow-mapSize-width={1024} shadow-mapSize-height={1024}
          shadow-camera-left={-5} shadow-camera-right={5} shadow-camera-top={6} shadow-camera-bottom={-3}
        />
        <pointLight position={[0, 3.5, 1.2]} intensity={14} color="#ffb84d" distance={9} decay={1.8} />
        <pointLight position={[1.2, 0.6, 0.6]} intensity={6} color="#bfe8d4" distance={4.5} decay={1.8} />
        <Scene3 t={t} />
      </ThreeCanvas>
      {idx === 2 && (
        <div style={{
          position:'absolute', top:64, left:56, width:640, background:'rgba(255,249,242,0.97)',
          borderRadius:32, borderTop:'10px solid #a8d93a', boxShadow:'0 18px 44px rgba(0,0,0,0.28)',
          padding:'26px 32px', boxSizing:'border-box',
        }}>
          <div style={{fontSize:34, fontWeight:800, color:'#0b5fff'}}>u/SpoonGhost</div>
          <div style={{fontSize:42, fontWeight:700, color:'#1a1a1b', lineHeight:1.25, marginTop:10}}>
            Check the trash can. Roommates who hate washing dishes throw spoons away.
          </div>
        </div>
      )}
      {idx >= 6 && (
        <div style={{position:'absolute', top:86, left:0, right:0, textAlign:'center', pointerEvents:'none'}}>
          <div style={{
            display:'inline-block', fontSize:84, fontWeight:900, color:'#ffe135',
            textShadow:'4px 4px 0 #000, -4px 4px 0 #000, 4px -4px 0 #000, -4px -4px 0 #000, 0 7px 0 #000',
            transform:`translateY(${-bounce*26}px) rotate(${Math.sin(t*5.2)*2.2}deg) scale(${1+bounce*0.05})`,
          }}>WHAT WOULD YOU DO?</div>
          <div style={{
            marginTop:16, fontSize:66, fontWeight:900, color:'#ffffff',
            textShadow:'4px 4px 0 #000, -4px 4px 0 #000, 4px -4px 0 #000, -4px -4px 0 #000, 0 7px 0 #000',
            transform:`translateY(${-Math.abs(Math.sin(t*5.2+1.4))*22}px) rotate(${Math.sin(t*5.2+1.4)*2}deg)`,
          }}>DROP YOUR THEORIES!</div>
        </div>
      )}
      <Overlay t={t} />
      <Audio src={staticFile('final-mix-video3.wav')} />
    </AbsoluteFill>
  );
};
