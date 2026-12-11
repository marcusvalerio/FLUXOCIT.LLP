# Gera static.gen.ts: cada arquivo do dist/ vira um módulo de dados (cópia .bin) embutido no Worker.
import os, mimetypes
root = os.path.join(os.path.dirname(__file__), '..', 'dist')
for ext, ct in (('.wasm','application/wasm'),('.webp','image/webp'),('.js','text/javascript'),('.json','application/json')):
    mimetypes.add_type(ct, ext)
lines, ents = [], []
for d, _, fs in os.walk(root):
    for f in sorted(fs):
        if f.endswith('.bin'): continue
        p = os.path.join(d, f); rel = '/' + os.path.relpath(p, root).replace(os.sep, '/')
        if not os.path.exists(p + '.bin'): os.link(p, p + '.bin')
        i = len(ents); lines.append(f"import f{i} from '../dist{rel}.bin'")
        ct = mimetypes.guess_type(f)[0] or 'application/octet-stream'
        if ct.startswith('text/') or ct in ('application/json', 'image/svg+xml'): ct += '; charset=utf-8'
        ents.append(f"  {rel!r}: [f{i}, {ct!r}],")
open(os.path.join(os.path.dirname(__file__), 'static.gen.ts'), 'w').write(
    '// gerado por gen.py: arquivos do dist/ embutidos\n' + '\n'.join(lines)
    + '\nexport const FILES: Record<string, [ArrayBuffer, string]> = {\n' + '\n'.join(ents) + '\n}\n')
