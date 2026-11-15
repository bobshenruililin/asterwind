"""Assemble the shareable playable build of Asterwind (both nights + After Hours + six films)
into dist/play/ (static, no server code, no network) and dist/asterwind-play.zip.

    python3 scripts/build-play.py

Host the folder on any static host (GitHub Pages, Netlify, a USB stick served by `python3 -m http.server`).
The root index.html and v2.html open the played-scene night; legacy.html opens the original journey.
Paths inside keep the repository layout, so nothing is rewritten. Serve the folder
over HTTP: the played scenes fetch their local story/audio files, so file:// is not supported.
Run python3 film/build.py, anthology/build-all.py and hub/build.py first if their sources changed."""
from pathlib import Path
import shutil, zipfile, json, hashlib, subprocess
from play_assets import LAUNCH_TARGETS, verify_play

ROOT = Path(__file__).resolve().parents[1]
SKIP_DIRS = {'qa', 'dist', '__pycache__', 'source', 'incoming', 'review', 'art-standin', 'art-brief', 'templates', 'node_modules', 'reference-v1-originals'}
SKIP_SUFFIX = {'.cjs', '.py', '.md', '.ts', '.mid', '.zip', '.psd', '.txt'}
KEEP_MD = {'PROVENANCE.md'}

def tree(src, dst, extra_skip=()):
    for p in sorted(src.rglob('*')):
        rel = p.relative_to(src)
        if any(part in SKIP_DIRS or part in extra_skip for part in rel.parts[:-1]) or p.is_dir():
            continue
        if p.name.startswith('test') or (p.suffix in SKIP_SUFFIX and p.name not in KEEP_MD):
            continue
        q = dst / rel; q.parent.mkdir(parents=True, exist_ok=True); shutil.copy2(p, q)

BUILT_FROM = ['docs/demos/unfolded', 'docs/demos/played', 'docs/demos/ideas', 'docs/demos/sound-board/music', 'hub', 'anthology', 'film', 'app/assets/fonts', 'scripts']

def source_commit(root):
    """The commit this build comes from, and whether any included path differs from it (None outside a checkout)."""
    git = lambda *a: subprocess.run(['git', '-C', str(root), *a], capture_output=True, text=True, check=True).stdout.strip()
    try:
        if Path(git('rev-parse', '--show-toplevel')).resolve() != Path(root).resolve():
            return None, None
        return git('rev-parse', 'HEAD'), not git('status', '--porcelain', '--', *BUILT_FROM)
    except (OSError, subprocess.CalledProcessError):
        # A host that builds from a clean export of one commit (Vercel) has no .git; it names the commit instead.
        import os
        sha = os.environ.get('VERCEL_GIT_COMMIT_SHA')
        return (sha, True) if sha else (None, None)

def build(root=ROOT):
    root = Path(root).resolve()
    OUT = root / 'dist' / 'play'

    def one(rel):
        q = OUT / rel; q.parent.mkdir(parents=True, exist_ok=True); shutil.copy2(root / rel, q)

    sha, clean = source_commit(root)
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True)
    tree(root / 'docs/demos/unfolded', OUT / 'docs/demos/unfolded')
    tree(root / 'docs/demos/played', OUT / 'docs/demos/played', extra_skip=('art', 'raw'))  # art/ holds review sources; runtime plates are in plates/
    if (root / 'docs/demos/ideas').exists():
        tree(root / 'docs/demos/ideas', OUT / 'docs/demos/ideas')  # the ideas lab: playable sketches that reuse the game's own art and voices
    for f in ['seam-night-sketch.mp3', 'seam-dawn-sketch.mp3', 'PROVENANCE.md']:
        one(f'docs/demos/sound-board/music/{f}')
    tree(root / 'hub', OUT / 'hub')
    one('anthology/progress.js')
    tree(root / 'anthology/episodes', OUT / 'anthology/episodes')
    tree(root / 'film', OUT / 'film')
    for f in ['Kalam-Regular.ttf', 'Kalam-Bold.ttf', 'OFL.txt']:
        one(f'app/assets/fonts/{f}')
    stamp = f'<meta name="asterwind-build" content="{(sha or "unknown")[:12]}{"-modified" if clean is False else ""}">'
    for launch, target in LAUNCH_TARGETS.items():
        (OUT / launch).write_text(f'''<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
    <title>Asterwind</title>{stamp}<meta http-equiv="refresh" content="0; url={target}"><style>body{{background:#08080d;color:#e9c27a;font:16px Georgia,serif;display:grid;place-items:center;height:100vh;margin:0}}a{{color:inherit}}</style></head>
    <body><p><a href="{target}">Asterwind · Leadership</a></p></body></html>\n''', encoding='utf-8')
    (OUT / '.nojekyll').write_text('')
    verify_play(OUT)  # Fail before packaging if a declared runtime asset did not survive export.
    files = sorted(p for p in OUT.rglob('*') if p.is_file())
    manifest = {p.relative_to(OUT).as_posix(): hashlib.sha256(p.read_bytes()).hexdigest()[:16] for p in files}
    (OUT / 'build-manifest.json').write_text(json.dumps({'source_commit': sha, 'source_clean': clean, 'files': len(files), 'bytes': sum(p.stat().st_size for p in files), 'sha256_16': manifest}, indent=1))
    z = root / 'dist' / 'asterwind-play.zip'
    with zipfile.ZipFile(z, 'w', zipfile.ZIP_DEFLATED) as zf:
        for p in sorted(OUT.rglob('*')):
            if p.is_file():
                zf.write(p, Path('asterwind-play') / p.relative_to(OUT))
    print(f'built from {sha[:12] if sha else "an unversioned tree"}' + ('' if clean or sha is None else ' WITH UNCOMMITTED CHANGES (not a publishable build)'))
    print(f'{len(files)} files, {sum(p.stat().st_size for p in files)/1e6:.1f} MB in {OUT.relative_to(root)}; zip {z.stat().st_size/1e6:.1f} MB')
    return OUT, z

if __name__ == '__main__':
    build()
