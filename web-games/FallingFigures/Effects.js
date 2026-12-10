import * as Settings from './Settings.js';
import * as Storage from './Storage.js';

const ctx = new AudioContext();
const buffers = new Map();

export async function loadSound(name, url) {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to load ${url}: ${res.status}`);
    const data = await res.arrayBuffer();
    const buffer = await ctx.decodeAudioData(data);
    buffers.set(name, buffer);
    return buffer;
}

export async function preloadSounds(manifest) {
    // manifest = { hit: '/sounds/hit.mp3', jump: '/sounds/jump.mp3', ... }
    await Promise.all(
        Object.entries(manifest).map(([name, url]) => loadSound(name, url))
    );
}

export function playSound(name, { volume = 1, rate = 1, loop = false, pan = 0 } = {}) {
    const buffer = buffers.get(name);
    if (!buffer) {
        console.warn(`Sound "${name}" not loaded`);
        return null;
    }

    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = rate ?? 1;
    src.loop = loop ?? false;

    const gain = ctx.createGain();
    gain.gain.value = Settings.calcEffectsVolume(Storage.getStorage(), volume ?? 1);

    const panner = ctx.createStereoPanner();
    panner.pan.value = pan ?? 0; // -1..1

    src.connect(gain).connect(panner).connect(ctx.destination);
    src.start();

    // автоочистка после окончания (чтобы не держать ссылки)
    src.onended = () => {
        src.disconnect();
        gain.disconnect();
        panner.disconnect();
    };

    return src; // можно вызвать src.stop() для принудительной остановки
}

function unlockAudio() {
    if (ctx.state === 'suspended') ctx.resume();
    window.removeEventListener('pointerdown', unlockAudio);
    window.removeEventListener('keydown', unlockAudio);
}
window.addEventListener('pointerdown', unlockAudio);
window.addEventListener('keydown', unlockAudio);
