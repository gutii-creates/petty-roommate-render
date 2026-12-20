import React from 'react';
import {AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import {Arm, Bottle, Brows, Clay, Eye, Kitchen, Leg, Milo, Mouth, Pip, Pose, backOut, easeInOut, easeOut, lerp, seg} from './Hook';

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
  x, y: 0.02 + Math.sin(t * 2.4 + x) * 0.012, rotY: 0,
  squashX: 1, squashY: 1, headTilt: 0, headTurn: 0,
  eyeOpen: 0.95, eyeScale: 1, pupilX: 0, pupilY: 0,
  browY: 0, browAngry: 0, mouth: 'closed', mouthScale: 1,
  armL: 0, armR: 0, armLZ: 0.3, armRZ: 0.3, legL: 0.04, legR: -0.04,
});
// talking mouth flap
const talk = (p: Pose, t: number, on = true): Pose => on
  ? {...p, mouth: Math.sin(t * 13) > -0.2 ? 'o' : 'closed', mouthScale: 0.55 + Math.abs(Math.sin(t * 13)) * 0.35}
  : p;
const blink = (p: Pose, t: number): Pose => (t % 2.9) > 2.78 ? {...p, eyeOpen: 0.12} : p;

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
  const pop = 1 + 0.08 * Math.sin(Math.min(1, Math.max(0, local / 0.25)) * Math.PI) * (local < 0.25 ? 1 : 0);
  const slide = easeOut(Math.min(1, t / 0.25));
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
              const h = speaking ? 16 + Math.abs(Math.sin(t * 9 + i * 1.35)) * 62 : 14;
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
    const gulp = Math.max(0, Math.sin(lt * 11)) * (lt < 2.7 ? 1 : 0);
    const lower = easeInOut(seg(lt, 2.7, 3.25));
    milo = {...milo, x: 0.72, rotY: -0.18, squashX: 1 + gulp * 0.035, squashY: 1 - gulp * 0.04,
      headTilt: lerp(-0.42, 0.06, lower), headTurn: lerp(0.1, -0.38, easeOut(seg(lt, 2.75, 3.1))),
      eyeOpen: lt < 2.7 ? 0.16 : lerp(0.1, 1, backOut(seg(lt, 2.7, 3.0))),
      eyeScale: lt < 2.7 ? 1 : 1.28, browY: lerp(0.02, 0.13, seg(lt, 2.7, 3.0)),
      mouth: lt < 4.0 ? 'o' : 'grin', mouthScale: 0.75,
      armRZ: lerp(-1.95, 0.4, lower), armR: lerp(-0.35, -0.55, lower)};
    bottle = {juice: lerp(0.92, 0.2, easeInOut(seg(lt, 0.1, 2.6))),
      pos: [lerp(1.17, 1.42, lower), lerp(0.76, 0.02, lower) + gulp * 0.03, 0.85],
      rotZ: lerp(1.95, 0.15, lower), rotX: lerp(-0.35, 0.1, lower)};
    const walkP = easeInOut(seg(lt, 1.3, 2.7));
    const walking = lt > 1.3 && lt < 2.7 ? 1 : 0;
    const step = Math.sin(lt * 10.5);
    const shock = backOut(seg(lt, 2.7, 3.05));
    const angry = easeOut(seg(lt, 3.9, 4.4));
    pip = {...pip, x: lerp(-2.5, -1.08, walkP), rotY: lerp(0.55, 0.28, walkP),
      y: 0.02 + Math.abs(step) * 0.07 * walking + (lt > 2.7 && lt < 3.25 ? Math.sin(seg(lt, 2.7, 3.25) * Math.PI) * 0.16 : 0),
      eyeScale: lt < 2.7 ? 1 : lerp(1, 1.32, shock) - angry * 0.14,
      browY: lerp(0, 0.14, shock) - angry * 0.16, browAngry: angry,
      mouth: lt < 2.7 ? 'smirk' : lt < 3.9 ? 'o' : 'frown',
      mouthScale: lt < 2.7 ? 0.9 : lt < 3.9 ? 1.25 : 1.05,
      armL: walking ? step * 0.75 : 0, armR: walking ? -step * 0.75 : 0,
      armLZ: lerp(0.3, 2.55, shock) - angry * 1.85, armRZ: lerp(0.3, 2.55, shock) - angry * 1.1,
      legL: walking ? step * 0.85 : 0, legR: walking ? -step * 0.85 : 0};
    camX = lerp(0.55, 0.05, easeInOut(seg(lt, 1.2, 3.2)));
    camZ = lerp(8.2, 7.4, easeInOut(seg(lt, 0, dur)));
  } else if (idx === 1) {
    // empty bottle: Pip shakes bottle, one drop; label + hide behind milk pantomime
    showMilo = false;
    const shake = lt > 0.6 && lt < 2.2 ? Math.sin(lt * 26) * 0.5 : 0;
    const sad = easeOut(seg(lt, 2.2, 2.8));
    pip = talk({...pip, x: -0.35, rotY: 0.15, headTilt: shake * 0.12 + sad * 0.18,
      eyeScale: lerp(1.25, 0.95, sad), browY: lerp(0.12, -0.05, sad),
      mouth: lt < 2.2 ? 'o' : 'frown', mouthScale: 1,
      armR: -2.4 + shake * 0.4, armRZ: -0.5, armL: 0.2, armLZ: 0.9}, t, lt > 2.8);
    bottle = {juice: 0.03, pos: [0.55, 1.05 + Math.abs(shake) * 0.08, 0.85], rotZ: 2.9 + shake * 0.3, rotX: 0};
    const dripP = seg(lt, 1.5, 2.15);
    if (dripP > 0 && dripP < 1) extras.push(<Drop key="d" pos={[0.62, lerp(0.55, -1.1, dripP * dripP), 0.85]} color="#ff8c1a" s={1.3} />);
    if (lt > 3.4) extras.push(<TapeStrip key="lab" pos={[0.55, 0.95, 1.06]} len={0.42} rotZ={-0.2} />);
    camZ = lerp(7.8, 7.0, easeInOut(seg(lt, 0, dur))); camX = -0.1;
  } else if (idx === 2 || idx === 3 || idx === 7) {
    // commenter close-up, Pip/Milo small reacting at edges
    commenter = idx === 2 ? 1 : idx === 3 ? 2 : 3;
    const popIn = backOut(seg(lt, 0, 0.45));
    const bounce = Math.abs(Math.sin(lt * 5.2)) * 0.06;
    extras.push(<Commenter key="c" kind={commenter} p={talk({
      ...base(t, 0), y: 0.12 + bounce - (1 - popIn) * 1.6, squashX: 0.9 + popIn * 0.1, squashY: 0.9 + popIn * 0.1,
      eyeScale: 1.12, browAngry: idx === 2 ? 0.75 : 0.15, browY: idx === 3 ? 0.12 : 0,
      headTilt: Math.sin(lt * 3.1) * 0.07,
      armL: -0.5 + Math.sin(lt * 6) * 0.35, armR: -0.5 - Math.sin(lt * 6) * 0.35,
      armLZ: 1.5, armRZ: 1.5,
    }, t)} />);
    pip = {...pip, x: -1.58, y: -0.25, rotY: 0.5, mouth: idx === 7 ? 'smirk' : 'o', mouthScale: 0.8, eyeScale: 1.1};
    milo = {...milo, x: 1.68, y: -0.2, rotY: -0.5, mouth: 'frown', browY: 0.1, eyeOpen: 0.9};
    camZ = lerp(7.6, 7.0, easeInOut(seg(lt, 0, dur)));
  } else if (idx === 4) {
    // fake coughing next to fridge, Milo recoils disgusted
    const cough = (lt > 1.7 && lt < 2.05) || (lt > 2.3 && lt < 2.65) || (lt > 2.9 && lt < 3.3) ? 1 : 0;
    pip = talk({...pip, x: -0.85, rotY: 0.35, headTilt: cough * 0.38, squashY: 1 - cough * 0.09,
      squashX: 1 + cough * 0.07, eyeOpen: cough ? 0.15 : 0.95,
      mouth: cough ? 'o' : 'smirk', mouthScale: cough ? 1.2 : 0.9,
      armR: -1.9, armRZ: -0.4, armL: 0.3}, t, !cough);
    if (cough) extras.push(<Drop key="sp" pos={[-0.1, 0.75, 1.0]} color="#bfe8ff" s={1.6} />);
    const recoil = easeOut(seg(lt, 1.8, 2.4));
    milo = {...milo, x: lerp(0.95, 1.45, recoil), rotY: -0.4, headTilt: -0.16 * recoil,
      eyeOpen: lerp(0.55, 1.05, recoil), eyeScale: 1.15, browY: 0.12 * recoil,
      mouth: 'frown', mouthScale: 1.15, armLZ: lerp(0.3, 1.9, recoil), armRZ: lerp(0.3, 1.9, recoil),
      armL: -0.6 * recoil, armR: -0.6 * recoil};
    camZ = lerp(7.7, 7.1, easeInOut(seg(lt, 0, dur)));
  } else if (idx === 5) {
    // lick jam rim + scoop peanut butter, Milo maximal disgust
    const lick = lt > 0.8 && lt < 2.3 ? Math.sin(lt * 7) : 0;
    const scoop = easeInOut(seg(lt, 2.7, 3.6));
    pip = talk({...pip, x: -0.8, rotY: 0.3, headTilt: 0.22 + lick * 0.08,
      eyeOpen: lt < 2.3 ? 0.25 : 0.95, mouth: lt < 2.3 ? 'o' : 'smirk', mouthScale: 0.85,
      armL: -1.7, armLZ: -0.55, armR: lerp(0.2, -2.2, scoop), armRZ: lerp(0.4, -0.7, scoop)}, t, lt > 3.6);
    extras.push(<Jar key="jam" pos={[-0.05, 0.62, 0.95]} body="#c62f4d" lid="#f4d35e" tilt={0.25} />);
    extras.push(<Jar key="pb" pos={[0.55, -0.55, 0.95]} body="#d98a4b" lid="#8a5a3b" />);
    if (lt > 3.4) extras.push(<mesh key="pbblob" position={[0.1, 0.95, 1.0]} scale={[1, 0.8, 1]}>
      <sphereGeometry args={[0.11, 14, 10]} /><Clay color="#c97b3d" /></mesh>);
    const gag = Math.sin(Math.min(1, seg(lt, 1.2, 2.0)) * Math.PI);
    milo = {...milo, x: 1.35, rotY: -0.45, squashY: 1 - gag * 0.07, headTilt: -0.2,
      eyeOpen: 1.05, eyeScale: 1.2, browY: 0.14, mouth: 'frown', mouthScale: 1.35,
      armLZ: 2.0, armRZ: 2.0, armL: -0.7, armR: -0.7};
    camZ = lerp(7.7, 6.9, easeInOut(seg(lt, 0, dur))); camX = 0.15;
  } else if (idx === 6) {
    // CTA: Pip points at camera, Milo thumbs-down-ish shrug behind
    const point = backOut(seg(lt, 0.3, 0.8));
    pip = talk({...pip, x: -0.45, rotY: 0.1, eyeScale: 1.15, mouth: 'grin', mouthScale: 1,
      armR: lerp(0, -1.55, point), armRZ: lerp(0.3, -0.15, point),
      armL: -0.4, armLZ: 1.6, headTilt: Math.sin(lt * 4) * 0.05}, t);
    milo = {...milo, x: 1.25, rotY: -0.3, mouth: 'frown', armLZ: 1.7, armRZ: 1.7, armL: -0.5, armR: -0.5};
    extras.push(<mesh key="heart" position={[-0.45, 1.85 + Math.sin(lt * 5) * 0.08, 0.9]} scale={[1, 1, 0.55]}>
      <sphereGeometry args={[0.17, 18, 14]} /><Clay color="#e23b3b" /></mesh>);
    camZ = lerp(7.4, 6.8, easeInOut(seg(lt, 0, dur)));
  } else if (idx === 8) {
    // Milo tapes labels + splits shelves, Pip watches smug
    const tapeP = easeInOut(seg(lt, 1.0, 4.6));
    const press = Math.abs(Math.sin(lt * 6)) * (lt > 1 && lt < 4.6 ? 1 : 0);
    milo = {...milo, x: lerp(0.3, 0.92, tapeP), rotY: -0.55, headTilt: 0.14,
      eyeOpen: 0.8, mouth: lt > 4.8 ? 'grin' : 'closed', mouthScale: 0.85,
      armR: -1.8 - press * 0.35, armRZ: -0.3, armL: -1.2, armLZ: -0.5,
      squashY: 1 - press * 0.03};
    pip = talk({...pip, x: -1.12, rotY: 0.45, mouth: 'smirk', mouthScale: 1,
      eyeOpen: 0.7, browY: 0.05, armLZ: 1.15, armRZ: 1.15, armL: -0.55, armR: -0.55}, t, lt < 1 || lt > 4.8);
    // tape lines + labels appearing on fridge front
    const n = Math.floor(seg(lt, 1.0, 4.6) * 3.99);
    for (let i = 0; i < n; i++) {
      extras.push(<TapeStrip key={`tp${i}`} pos={[1.78, 1.15 - i * 0.8, -0.72]} len={1.25} rotZ={i % 2 ? 0.03 : -0.03} />);
      extras.push(<TapeStrip key={`lb${i}`} pos={[1.35, 1.32 - i * 0.8, -0.70]} len={0.4} rotZ={0.12} />);
    }
    extras.push(<group key="marker" position={[1.38, 0.85 + press * 0.1, 0.55]} rotation={[0, 0, -0.7]}>
      <mesh><capsuleGeometry args={[0.05, 0.3, 4, 10]} /><Clay color="#26355e" /></mesh>
    </group>);
    camZ = lerp(7.8, 7.2, easeInOut(seg(lt, 0, dur))); camX = 0.2;
  } else if (idx === 9) {
    // juice safe: Pip hugs full bottle, Milo hands off, kingdom crown sparkle
    const hug = easeInOut(seg(lt, 0.4, 1.2));
    pip = talk({...pip, x: -0.7, rotY: 0.2, eyeOpen: 0.35, mouth: 'grin', mouthScale: 1.05,
      headTilt: 0.16, armL: lerp(0, -1.5, hug), armR: lerp(0, -1.5, hug),
      armLZ: lerp(0.3, -0.75, hug), armRZ: lerp(0.3, -0.75, hug),
      squashY: 1 + Math.sin(lt * 4.5) * 0.02}, t, lt > 2.2);
    bottle = {juice: 0.95, pos: [-0.7, 0.05, 1.05], rotZ: 0.12, rotX: 0};
    milo = {...milo, x: 1.3, rotY: -0.35, mouth: 'closed', eyeOpen: 0.5,
      armLZ: 1.8, armRZ: 1.8, armL: -0.4, armR: -0.4, headTilt: -0.08};
    if (lt > 3.2) extras.push(<group key="crown" position={[-0.7, 1.62 + Math.sin(lt * 5) * 0.05, 0.5]} rotation={[0, 0, 0.1]}>
      <mesh><cylinderGeometry args={[0.3, 0.34, 0.2, 20]} /><Clay color="#f4c542" rough={0.25} /></mesh>
      {[-0.22, 0, 0.22].map((x) => (
        <mesh key={x} position={[x, 0.2, 0]}><coneGeometry args={[0.09, 0.24, 12]} /><Clay color="#f4c542" rough={0.25} /></mesh>
      ))}
    </group>);
    camZ = lerp(7.6, 7.0, easeInOut(seg(lt, 0, dur)));
  } else {
    // theory shrug close-up Pip, Milo shrugs too
    const shrug = Math.sin(Math.min(1, seg(lt, 0.5, 1.4)) * Math.PI * 0.5);
    pip = talk({...pip, x: -0.55, rotY: 0.12, eyeScale: 1.12, browY: 0.1,
      mouth: lt > 3.4 ? 'smirk' : 'o', mouthScale: 0.9,
      armLZ: lerp(0.3, 2.1, shrug), armRZ: lerp(0.3, 2.1, shrug),
      armL: -0.45 * shrug, armR: -0.45 * shrug, headTilt: Math.sin(lt * 3) * 0.06}, t);
    milo = {...milo, x: 1.15, rotY: -0.3, eyeOpen: 0.85, mouth: 'grin', mouthScale: 0.8,
      armLZ: lerp(0.3, 1.9, shrug), armRZ: lerp(0.3, 1.9, shrug), armL: -0.4 * shrug, armR: -0.4 * shrug};
    extras.push(<mesh key="q" position={[0.3, 2.0 + Math.sin(lt * 4) * 0.09, 0.8]} scale={[0.8, 1, 0.5]}>
      <torusGeometry args={[0.2, 0.075, 12, 28, Math.PI * 1.35]} /><Clay color="#f4c542" rough={0.3} /></mesh>);
    camZ = lerp(7.3, 6.6, easeInOut(seg(lt, 0, dur)));
  }

  return (
    <>
      <Kitchen fridgeGlow={1} />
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
  const camZ = lerp(7.9, 7.05, easeInOut(Math.min(1, lt / dur)));
  const camX = idx === 1 ? -0.1 : idx === 5 || idx === 8 ? 0.18 : idx === 0 ? lerp(0.55, 0.05, easeInOut(seg(lt, 1.2, 3.2))) : 0;
  const shake = idx === 0 && lt > 2.7 ? Math.sin(lt * 55) * 0.03 * Math.exp(-(lt - 2.7) * 5) : 0;
  return (
    <AbsoluteFill style={{backgroundColor: '#f2d8ae'}}>
      <ThreeCanvas
        width={width}
        height={height}
        camera={{fov: 46, position: [camX + shake, 1.38 + shake * 0.6, camZ], near: 0.1, far: 60}}
        gl={{antialias: true}}
        shadows
        onCreated={({camera}) => camera.lookAt(0, 0.55, 0)}
      >
        <color attach="background" args={['#f2d8ae']} />
        <ambientLight intensity={0.85} />
        <hemisphereLight args={['#fff2dd', '#8a5a3b', 0.55]} />
        <directionalLight
          position={[3.5, 6, 5]} intensity={1.9} color="#ffe3b3" castShadow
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
