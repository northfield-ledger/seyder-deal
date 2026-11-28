// Lance le site et surveille dist/version sur GitHub : si la version change, on s'arrête et Docker relance (nouveau téléchargement).
import { spawn } from 'node:child_process';
import fs from 'node:fs';
const V = fs.readFileSync(new URL('./version', import.meta.url), 'utf8').trim();
const R = process.env.SITE_DIST;
const c = spawn('node', ['server.js'], { stdio: 'inherit', env: { ...process.env, HOSTNAME: '0.0.0.0', PORT: '3000' } });
c.on('exit', (code) => process.exit(code ?? 1));
if (R) setInterval(async () => {
  try {
    const r = await fetch(`${R}/version?t=${Date.now()}`);
    const n = r.ok ? (await r.text()).trim() : '';
    if (n && n !== V) { console.log('nouvelle version', n); c.kill(); }
  } catch {}
}, 300000);
