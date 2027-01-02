#!/usr/bin/env python3
"""Exercise the packaged export renderer and inspect an actual multipage PDF.

Needs Chromium and Poppler (pdfinfo, pdftotext, pdfimages). No network or CDN.
"""
import argparse
import re
from pathlib import Path
import shutil
import subprocess
import tempfile

parser = argparse.ArgumentParser()
parser.add_argument('--browser', default='chromium')
args = parser.parse_args()
assets = Path(__file__).resolve().parent.parent / 'app/src/main/assets/reader'
with tempfile.TemporaryDirectory(prefix='ege-pdf-') as temp:
    folder = Path(temp)
    shutil.copytree(assets, folder / 'reader')
    page = folder / 'reader/index.html'
    page.write_text(page.read_text().replace('</body>', '<script src="test.js"></script></body>'))
    (page.parent / 'test.js').write_text(r'''
const image = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+a3ioAAAAASUVORK5CYII=';
const task = {number:1,id:'sample',answers:['42\\n43'],info:[['Источник','ФИПИ']],text:'',solution:''};
const doc = {title:'Проверка PDF <без HTML>',source:'Тест',html:false,detailed:true,tasks:[]};
const wait = ms => new Promise(resolve => setTimeout(resolve, ms));
async function ready(expected = 'ready') {
    for (let i = 0; i < 100; i++) {
        await wait(50);
        if (window.exportStatus.state === expected) return;
        if (window.exportStatus.state === 'error' && expected !== 'error') throw Error(window.exportStatus.message);
    }
    throw Error('Export never reached ' + expected);
}
function check(value, message) { if (!value) throw Error(message); }
(async () => {
    window.renderExport({...doc,tasks:[{...task,text:'# Markdown\n\n$x^2$ и \\(y^3\\)\n\n|A|B|\n|---|---|\n|1|2|',solution:'$$\\frac{1}{2}$$'}]});
    await ready();
    check(document.querySelectorAll('.katex').length === 3, 'Markdown/LaTeX delimiters');
    check(document.querySelector('table'), 'Markdown table');
    check(document.querySelector('h1').textContent === doc.title, 'Title escaping');
    check(document.querySelector('.pdf-answers').textContent.includes('42\n43'), 'Multiline answer');
    window.renderExport({...doc,html:true,tasks:[{...task,text:'<img src="data:image/png;base64,invalid">'}]});
    await ready('error');
    window.renderExport({...doc,detailed:false,tasks:[{...task,text:'SECRET_CONDITION',solution:'SECRET_SOLUTION'}]});
    await ready();
    check(!document.body.innerText.includes('SECRET_'), 'Answers-only mode');
    const cells = Array.from({length:30}, (_, i) => '<td>CELL_' + String(i).padStart(2,'0') + '</td>').join('');
    const tasks = Array.from({length:8}, (_, i) => ({...task,number:i+1,
        text:'<p>Условие ' + (i+1) + '. Формула \\(7^{2027}+\\frac{1}{2}\\).</p><p><img class="math" src="'+image+'"></p>' +
        '<p>Проверка переносов текста и страниц. '.repeat(12) + '</p><table><tr>'+cells+'</tr></table><script>window.injected=true</script>',
        solution:'<p>Решение: $x^2$ и $$\\sqrt{16}=4$$.</p>'}));
    window.renderExport({...doc,html:true,tasks});
    await ready();
    check(document.querySelectorAll('.pdf-task').length === 8, 'All tasks');
    check(document.querySelectorAll('.katex').length === 24, 'HTML math');
    check(document.querySelectorAll('.pdf-fit').length === 8, 'Wide table fitting');
    check(!window.injected, 'Script rejection');
    check([...document.images].every(img => img.complete && img.naturalWidth), 'Decoded images');
    check(document.querySelectorAll('.pdf-fit')[0].getBoundingClientRect().width <= document.querySelector('.export-document').clientWidth + 1, 'Page width');
    const style = document.createElement('style'); style.textContent = '@page {size:A4; margin:10mm}'; document.head.append(style);
    document.body.dataset.pdfTests = 'passed';
})().catch(error => { document.body.dataset.pdfTests = 'failed'; document.body.dataset.error = error.message; });
''')
    common = [args.browser, '--headless', '--no-sandbox', '--disable-gpu',
              '--disable-background-networking', f'--user-data-dir={folder / "profile"}',
              '--virtual-time-budget=12000', '--no-pdf-header-footer']
    result = subprocess.run([*common, '--dump-dom', page.as_uri()], capture_output=True, text=True, timeout=45)
    if 'data-pdf-tests="passed"' not in result.stdout:
        print(re.findall(r'data-error="([^"]*)"', result.stdout))
        print(result.stdout[-3000:])
        print(result.stderr[-1500:])
        raise SystemExit('PDF renderer regression failed')
    pdf = folder / 'variant.pdf'
    subprocess.run([*common, f'--print-to-pdf={pdf}', page.as_uri()], capture_output=True, text=True, timeout=45, check=True)
    info = subprocess.check_output(['pdfinfo', str(pdf)], text=True)
    pages = int(next(line.split(':', 1)[1] for line in info.splitlines() if line.startswith('Pages:')))
    assert pages > 1, info
    text = subprocess.check_output(['pdftotext', '-layout', str(pdf), '-'], text=True)
    for expected in ('Задание 1', 'Задание 8', 'Решение', 'CELL_29', 'ФИПИ', '<без HTML>'):
        assert expected in text, f'Missing PDF content: {expected}'
    assert 'SECRET_' not in text and '$$' not in text and r'\frac' not in text, text
    images = subprocess.check_output(['pdfimages', '-list', str(pdf)], text=True)
    assert len(images.strip().splitlines()) > 2, 'No embedded images in PDF'
    print(f'PASS: {pages}-page PDF, selectable Cyrillic, HTML, Markdown, LaTeX, images, wide tables, failed-image blocking and answers-only mode')
