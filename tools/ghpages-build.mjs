// Build with `npm run build -- --base /<base>` so Vite prefixes dynamic imports.
// Then copy dist to out/<base>/ and prefix root-absolute URLs in the site content.
import fs from 'fs'; import path from 'path';
const [src, out, base] = process.argv.slice(2);
const top = fs.readdirSync(src).map(n => n.replace(/\.html$/, '')).map(n => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
const re = new RegExp(`(["'\`(,\\s=])/(?=(${top.join('|')})(?:[/"'\`?#)\\s.,]|$))`, 'g');
const quot = new RegExp(`(&quot;|&#34;)/(?=(${top.join('|')})(?:[/&?#]|$))`, 'g');
const home = new RegExp(`(href=["'])/(["'#?])`, 'g');
const walk = d => fs.readdirSync(d, { withFileTypes: true }).flatMap(e => e.isDirectory() ? walk(path.join(d, e.name)) : [path.join(d, e.name)]);
let n = 0;
for (const f of walk(src)) {
  const rel = path.relative(src, f), to = path.join(out, rel);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  if (/\.(html|css|js|mjs|json|svg|webmanifest)$/.test(f)) {
    let s = fs.readFileSync(f, 'utf8'); const b = s;
    s = s.replace(re, `$1/${base}/`).replace(quot, `$1/${base}/`).replace(home, `$1/${base}/$2`);
    if (s !== b) n++; fs.writeFileSync(to, s);
  } else fs.copyFileSync(f, to);
}
fs.writeFileSync(path.join(out, '.nojekyll'), '');
console.log('rewritten files', n);
