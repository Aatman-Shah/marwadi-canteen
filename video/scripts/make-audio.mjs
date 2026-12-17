import fs from 'fs';
import path from 'path';

const sampleRate = 44100;
const duration = 48; // seconds
const total = sampleRate * duration;
const left = new Float32Array(total);
const right = new Float32Array(total);

const note = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
const clamp = (v) => Math.max(-1, Math.min(1, v));

function env(t, a, d, s, r, len) {
  if (t < 0 || t > len) return 0;
  if (t < a) return t / a;
  if (t < a + d) return 1 - (1 - s) * ((t - a) / d);
  if (t < len - r) return s;
  return s * Math.max(0, (len - t) / r);
}

function addTone(freq, start, len, vol, pan = 0, type = 'sine', detune = 0, attack = 0.02, rel = 0.2) {
  const s0 = Math.floor(start * sampleRate);
  const n = Math.floor(len * sampleRate);
  for (let i = 0; i < n; i++) {
    const idx = s0 + i;
    if (idx < 0 || idx >= total) continue;
    const t = i / sampleRate;
    const e = env(t, attack, 0.15, 0.65, rel, len);
    const phase = 2 * Math.PI * freq * (1 + detune) * t;
    let v;
    if (type === 'soft') v = Math.sin(phase) * 0.82 + Math.sin(phase * 2) * 0.12 + Math.sin(phase * 3) * 0.06;
    else if (type === 'pluck') v = Math.sin(phase) * 0.7 + Math.sin(phase * 2) * 0.2 + Math.sin(phase * 4) * 0.1;
    else v = Math.sin(phase);
    const sample = v * e * vol;
    left[idx] += sample * (0.8 - pan * 0.3);
    right[idx] += sample * (0.8 + pan * 0.3);
  }
}

function addKick(start, vol = 0.16) {
  const s0 = Math.floor(start * sampleRate);
  const n = Math.floor(0.25 * sampleRate);
  for (let i = 0; i < n; i++) {
    const idx = s0 + i;
    if (idx < 0 || idx >= total) continue;
    const t = i / sampleRate;
    const f = 95 * Math.exp(-t * 32) + 38;
    const e = Math.exp(-t * 16);
    const v = Math.sin(2 * Math.PI * f * t) * e * vol;
    left[idx] += v; right[idx] += v;
  }
}
function addSnare(start, vol = 0.05) {
  const s0 = Math.floor(start * sampleRate);
  const n = Math.floor(0.12 * sampleRate);
  for (let i = 0; i < n; i++) {
    const idx = s0 + i;
    if (idx < 0 || idx >= total) continue;
    const t = i / sampleRate;
    const e = Math.exp(-t * 28);
    const noise = (Math.random() * 2 - 1) * e * vol;
    const tone = Math.sin(2 * Math.PI * 180 * t) * Math.exp(-t * 40) * vol * 0.4;
    left[idx] += noise + tone; right[idx] += noise * 0.9 + tone;
  }
}
function addHat(start, vol = 0.025, open=false) {
  const s0 = Math.floor(start * sampleRate);
  const n = Math.floor((open ? 0.12 : 0.035) * sampleRate);
  for (let i = 0; i < n; i++) {
    const idx = s0 + i;
    if (idx < 0 || idx >= total) continue;
    const t = i / sampleRate;
    const e = Math.exp(-t * (open ? 25 : 95));
    const v = (Math.random() * 2 - 1) * e * vol;
    left[idx] += v; right[idx] += v * 0.85;
  }
}
function addPad(freqs, start, len, vol) {
  for (const f of freqs) {
    addTone(f, start, len, vol, -0.2, 'soft', -0.0015, 0.08, 0.5);
    addTone(f, start, len, vol, 0.2, 'soft', 0.0015, 0.08, 0.5);
    addTone(f * 2, start, len, vol * 0.08, 0.0, 'sine', 0, 0.08, 0.5);
  }
}

// Progression: Cmaj7, Am7, Fmaj7, Gadd9 (uplifting, modern SaaS)
const chords = [
  [note(60), note(64), note(67), note(71)],
  [note(57), note(60), note(64), note(67)],
  [note(53), note(57), note(60), note(64)],
  [note(55), note(59), note(62), note(67)],
];
const bar = 2.4;
const progressionLen = chords.length * bar;
for (let rep = 0; rep < Math.ceil(duration / progressionLen) + 1; rep++) {
  for (let c = 0; c < chords.length; c++) {
    const start = rep * progressionLen + c * bar;
    if (start > duration) break;
    const energy = Math.min(1, 0.6 + rep * 0.08);
    addPad(chords[c], start, bar * 1.02, 0.028 * energy);
    // bass
    addTone(chords[c][0] / 2, start, 0.55, 0.075, 0, 'soft', 0, 0.01, 0.15);
    addTone(chords[c][0] / 2, start + bar/2, 0.45, 0.06, 0, 'soft', 0, 0.01, 0.15);
    // arp
    const arp = [0,1,2,3,2,1,2,3].map((i, idx) => ({f: chords[c][i%chords[c].length] * 2, t: start + idx * (bar/8)}));
    arp.forEach(({f,t}, idx) => addTone(f, t, 0.22, 0.022 * energy, -0.25 + idx*0.07, 'pluck', 0, 0.005, 0.12));
  }
}

// drums - modern light beat
for (let t = 0; t < duration; t += 0.6) {
  const barPos = (t % bar);
  addKick(t, 0.14);
  if (Math.abs(barPos - 1.2) < 0.05) addSnare(t, 0.05);
  addHat(t, 0.02);
  addHat(t + 0.3, 0.012);
  if (Math.abs((t % 2.4)) < 0.05) addHat(t + 0.15, 0.018, true);
}

// melody - simple, memorable, positive
const melody = [
  [76,0.0,0.4],[79,0.45,0.35],[81,0.9,0.8],[79,1.8,0.3],[76,2.15,0.5],
  [74,2.8,0.35],[76,3.25,0.35],[79,3.7,0.8],[77,4.6,0.35],[74,5.05,0.55],
  [72,5.8,0.4],[76,6.25,0.4],[79,6.75,0.9],[81,7.75,0.35],[79,8.15,0.8],
  [76,9.1,0.9]
];
for (let rep = 0; rep < 5; rep++) {
  const offset = rep * 9.6;
  for (const [m, s, l] of melody) {
    const start = offset + s;
    if (start > duration - 1) break;
    const f = note(m);
    addTone(f, start, l, 0.038, 0.18, 'soft', 0.001, 0.015, 0.25);
    addTone(f*2, start, l*0.6, 0.008, -0.1, 'sine', 0, 0.01, 0.2);
  }
}
// sparkle accents
for (let t = 2; t < duration - 2; t += 4.8) {
  addTone(note(88), t, 0.5, 0.012, 0.4, 'sine', 0, 0.01, 0.35);
  addTone(note(91), t + 0.12, 0.45, 0.009, -0.35, 'sine', 0, 0.01, 0.35);
}

// master fade + soft limit
for (let i = 0; i < total; i++) {
  const t = i / sampleRate;
  let g = 1;
  const fin = 1.8, fout = 2.8;
  if (t < fin) g = Math.pow(t / fin, 1.5);
  if (t > duration - fout) g = Math.max(0, Math.pow((duration - t) / fout, 1.2));
  // gentle sidechain-like pump
  const beat = (t % 0.6) / 0.6;
  const pump = 0.92 + 0.08 * Math.min(1, beat * 4);
  left[i] = clamp(left[i] * g * 0.88 * pump);
  right[i] = clamp(right[i] * g * 0.88 * pump);
}

const outPath = process.argv[2] || 'public/music.wav';
fs.mkdirSync(path.dirname(outPath), { recursive: true });
const dataSize = total * 2 * 2;
const buf = Buffer.alloc(44 + dataSize);
buf.write('RIFF', 0);
buf.writeUInt32LE(36 + dataSize, 4);
buf.write('WAVE', 8);
buf.write('fmt ', 12);
buf.writeUInt32LE(16, 16);
buf.writeUInt16LE(1, 20);
buf.writeUInt16LE(2, 22);
buf.writeUInt32LE(sampleRate, 24);
buf.writeUInt32LE(sampleRate * 4, 28);
buf.writeUInt16LE(4, 32);
buf.writeUInt16LE(16, 34);
buf.write('data', 36);
buf.writeUInt32LE(dataSize, 40);
for (let i = 0; i < total; i++) {
  const o = 44 + i * 4;
  buf.writeInt16LE(Math.round(clamp(left[i]) * 32767), o);
  buf.writeInt16LE(Math.round(clamp(right[i]) * 32767), o + 2);
}
fs.writeFileSync(outPath, buf);
console.log('WROTE', outPath, 'bytes=', buf.length);
