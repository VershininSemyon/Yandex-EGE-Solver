#!/usr/bin/env python3
"""Check the exact packaged reader (including its CSP) in a local Chromium."""
import argparse
from pathlib import Path
import shutil
import subprocess
import tempfile

parser = argparse.ArgumentParser()
parser.add_argument('--browser', default='chromium')
args = parser.parse_args()
assets = Path(__file__).resolve().parent.parent / 'app/src/main/assets/reader'
with tempfile.TemporaryDirectory(prefix='ege-reader-') as temp:
    folder = Path(temp)
    for name in ('reader.js', 'reader.css', 'index.html'):
        shutil.copyfile(assets / name, folder / name)
    page = folder / 'index.html'
    page.write_text(page.read_text().replace('</body>', '<script src="test.js"></script></body>'))
    (folder / 'test.js').write_text(r'''
window.renderTask({html:false,text:'# Проверка\n\n$x^2$\n\n|A|B|\n|---|---|\n|1|2|\n\n<script>window.injected=true</script>'});
setTimeout(() => {
  const markdown = document.querySelectorAll('.katex').length > 0 && document.querySelectorAll('table').length === 1 && !window.injected;
  window.renderTask({html:true,text:'<!doctype html><html><head><title>Sample</title></head><body>\n        <p>Школково<img class="math" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII="></p><p>\\(7^{2027}+7^{127}-x\\)</p><table><tr><td>2026</td></tr></table><script>window.injected=true</script></body></html>'});
  setTimeout(() => {
    const image = document.querySelector('img.math');
    const paper = getComputedStyle(document.documentElement).backgroundColor === 'rgb(250, 250, 247)';
    document.body.dataset.passed = String(markdown && document.querySelectorAll('.katex').length > 0 && !document.querySelector('pre') && !window.injected && getComputedStyle(document.querySelector('td')).whiteSpace === 'nowrap' && paper && !!image && getComputedStyle(image).borderTopWidth === '0px' && document.body.innerText.includes('Школково'));
  }, 1500);
}, 1500);
''')
    result = subprocess.run([args.browser, '--headless', '--no-sandbox', '--disable-gpu',
        '--disable-background-networking', f'--user-data-dir={folder / "profile"}',
        '--virtual-time-budget=6000', '--dump-dom', page.as_uri()], capture_output=True, text=True, timeout=40)
    if 'data-passed="true"' not in result.stdout:
        print(result.stderr[-2000:])
        raise SystemExit('Reader check failed')
    print('PASS: packaged CSP, Markdown, KaTeX, tables, script rejection, HTML and light image surface')
