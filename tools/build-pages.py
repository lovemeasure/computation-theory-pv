#!/usr/bin/env python3
"""公開済み資料をGitHub Pages用に変換する。外部音源や動画はコピーしない。"""
from html import escape
from pathlib import Path
import re
import shutil
import markdown

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / '_site'
GITHUB = 'https://github.com/lovemeasure/computation-theory-pv/blob/main/'
CSS = '''body{max-width:1100px;margin:40px auto;padding:0 20px;font:16px/1.8 system-ui,sans-serif;color:#222}
a{color:#0865c2}img{max-width:100%;height:auto}table{display:block;overflow:auto;border-collapse:collapse}
td,th{border:1px solid #ccc;padding:6px 10px}pre{overflow:auto;padding:16px;background:#f4f5f7}
code{font-size:.9em}blockquote{border-left:3px solid #bbb;padding-left:16px;color:#555}
nav{margin-bottom:32px}h1,h2,h3{line-height:1.4}'''


def build():
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir()
    files = [ROOT / name for name in ['README.md', 'THIRD_PARTY.md', 'LICENSE', 'c/README.md', 'tools/review-player/README.md']]
    files.extend(p for p in (ROOT / 'docs').rglob('*') if p.is_file())
    files.extend(p for p in (ROOT / 'tools/review-player').iterdir() if p.suffix == '.html')
    targets = {p: (Path('index.html') if p == ROOT / 'README.md' else p.relative_to(ROOT).with_suffix('.html') if p.suffix == '.md' else p.relative_to(ROOT)) for p in files}

    def link(match, source):
        attr, quote, value = match.groups()
        if re.match(r'(?:[a-z]+:|#|/)', value, re.I):
            return match.group(0)
        path, sep, fragment = value.partition('#')
        resolved = (source.parent / path).resolve()
        if resolved in targets:
            import os
            value = os.path.relpath(targets[resolved], targets[source].parent) + (sep + fragment if sep else '')
        elif resolved.is_file() and resolved.is_relative_to(ROOT):
            value = GITHUB + resolved.relative_to(ROOT).as_posix() + (sep + fragment if sep else '')
        return f'{attr}={quote}{value}{quote}'

    for source, relative in targets.items():
        dest = OUT / relative
        dest.parent.mkdir(parents=True, exist_ok=True)
        if source.suffix not in ['.md', '.html']:
            shutil.copy2(source, dest)
            continue
        text = source.read_text()
        if source.suffix == '.md':
            body = markdown.markdown(text, extensions=['tables', 'fenced_code', 'toc'])
            home = '../' * len(relative.parent.parts) + 'index.html'
            title = next((line.lstrip('# ') for line in text.splitlines() if line.startswith('# ')), source.stem)
            text = f'<!doctype html><html lang="ja"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>{escape(title)}</title><style>{CSS}</style></head><body><nav><a href="{home}">計算理論PV</a> · <a href="{GITHUB}{source.relative_to(ROOT).as_posix()}">GitHubで読む</a></nav><main>{body}</main></body></html>'
        text = re.sub(r'(href|src)=(["\x27])([^"\x27]+)\2', lambda m: link(m, source), text)
        dest.write_text(text)
    (OUT / '.nojekyll').touch()
    print(f'{len(targets)} files built in {OUT}')


if __name__ == '__main__':
    build()
