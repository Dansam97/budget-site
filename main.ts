// Hearth & Ledger — a household budget site, handed in as a make.fun entry.
//
// The site itself is the app/ folder beside this file: plain static files
// (HTML, CSS and ES modules, no build step) that a browser opens at
// app/index.html and that load nothing over the network. This program is
// only the envelope: it copies app/ and screenshots/ into the output
// directory and writes dossier.json there with the vendored make.fun
// library, exactly as the scorer expects — the dossier must come out byte
// for byte the way the library writes it, so vendor/makefun-frontend.ts
// stays untouched.
//
// Outside the grader's container, MAKEFUN_OUTPUT_DIR stands in for /output:
//   mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
// Serve the site locally with `node serve.ts` (http://localhost:8080).

import { cpSync, existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildDossier } from './vendor/makefun-frontend.ts';

const here = fileURLToPath(new URL('.', import.meta.url));
const out = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The site's files, copied as they are.
mkdirSync(out, { recursive: true });
cpSync(join(here, 'app'), join(out, 'app'), { recursive: true });

// The screenshots, in their own folder beside the site.
mkdirSync(join(out, 'screenshots'), { recursive: true });
if (existsSync(join(here, 'screenshots'))) {
  cpSync(join(here, 'screenshots'), join(out, 'screenshots'), { recursive: true });
}

// The dossier the judge reads, built under the scorer's own caps: at most
// 4 screenshots of 256 KiB each, at most 993 files and 16 MiB under app/,
// and the source text the library quotes capped at 160 KiB.
const dossier = buildDossier(out, {
  text_max_bytes: 163840,
  screenshots: { max: 4, max_bytes: 262144 },
  app_max_files: 993,
  app_max_bytes: 16777216,
});
writeFileSync(join(out, 'dossier.json'), dossier);

const shots = existsSync(join(out, 'screenshots')) ? readdirSync(join(out, 'screenshots')).length : 0;
console.log(`Hearth & Ledger handed in: app/ copied, ${shots} screenshots, dossier.json ${Buffer.byteLength(dossier)} bytes -> ${out}`);
