// Mide la sonoridad de cada efecto de sonido: los renderiza sin conexión en un navegador (Playwright + Vite) y calcula LUFS y
// pico. Uso (con `npm run dev` en marcha, puerto 5195):  NODE_PATH=$(npm root -g) node tools/audio/measure-sfx.cjs > sfx-levels.json
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage();
  p.on('pageerror', (e) => console.error('pageerror', e.message));
  await p.goto(process.env.BASE_URL || 'http://127.0.0.1:5195/audio-harness.html');
  await p.waitForFunction(() => window.__ready === true, null, { timeout: 60000 });
  const out = await p.evaluate(async () => {
    const { castSound, hitSound, cueSound } = window.__sfx;
    const { loudness, peakDb } = window.__loud;
    const SR = 44100;
    const measure = async (play) => {
      const runs = [];
      for (let i = 0; i < 5; i++) {
        const c = new OfflineAudioContext(1, SR * 3, SR);
        play({ c, dest: c.destination, t: 0.01 });
        const buf = await c.startRendering();
        const ch = buf.getChannelData(0);
        runs.push({ lufs: loudness([ch], SR, 0.1), peak: peakDb([ch]) });
      }
      runs.sort((x, y) => x.lufs - y.lufs);
      const mid = runs[Math.floor(runs.length / 2)];
      return { lufs: +mid.lufs.toFixed(2), peak: +Math.max(...runs.map((r) => r.peak)).toFixed(2) };
    };
    const result = {};
    const types = ['fire', 'water', 'electric', 'grass', 'ice', 'poison', 'ground', 'rock', 'flying', 'psychic', 'bug', 'ghost', 'dragon', 'dark', 'steel', 'fairy', 'fighting', 'normal'];
    result['cast:physical'] = await measure((o) => castSound(o, 'normal', 'physical'));
    for (const t of types) result[`cast:${t}`] = await measure((o) => castSound(o, t, 'special'));
    for (const [name, e] of [['resisted', 0.5], ['normal', 1], ['super', 2]])
      for (const crit of [false, true]) result[`hit:${name}${crit ? ':crit' : ''}`] = await measure((o) => hitSound(o, e, crit));
    for (const cue of window.__cues) result[`cue:${cue}`] = await measure((o) => cueSound(o, cue));
    return result;
  });
  console.log(JSON.stringify(out, null, 1));
  await b.close();
})();
