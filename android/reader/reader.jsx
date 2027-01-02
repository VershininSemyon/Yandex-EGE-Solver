import React, { useEffect, useLayoutEffect, useRef } from 'react';
import renderMathInElement from 'katex/contrib/auto-render';
import { createRoot } from 'react-dom/client';
import ReactMarkdown from 'react-markdown';
import rehypeKatex from 'rehype-katex';
import rehypeRaw from 'rehype-raw';
import remarkBreaks from 'remark-breaks';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import '../../frontend/node_modules/katex/dist/katex.min.css';
import './style.css';
const root = createRoot(document.getElementById('content'));
// HTML providers must never pass through Markdown: indentation, underscores in
// image URLs and multiline alt attributes otherwise become code/math syntax.
const allowedTags = new Set('p div span br hr b strong i em u s sub sup ul ol li table thead tbody tfoot tr th td caption colgroup col img a pre code blockquote h1 h2 h3 h4 h5 h6'.split(' '));
function prepareHtml(text) {
    const doc = new DOMParser().parseFromString(text, 'text/html');
    doc.querySelectorAll('script,style,iframe,object,embed,form,input,button,link,meta,base,video,audio').forEach(el => el.remove());
    for (const el of [...doc.body.querySelectorAll('*')]) {
        if (!allowedTags.has(el.localName)) { el.replaceWith(...el.childNodes); continue; }
        for (const attr of [...el.attributes]) {
            if (!['class', 'src', 'href', 'alt', 'title', 'colspan', 'rowspan', 'start'].includes(attr.name)) el.removeAttribute(attr.name);
        }
        for (const name of ['src', 'href']) {
            if (!el.hasAttribute(name)) continue;
            const value = el.getAttribute(name).trim();
            if (!/^https?:\/\//i.test(value) && !(name === 'src' && /^data:image\/(png|jpeg|gif|webp);base64,/i.test(value))) el.removeAttribute(name);
        }
        if (el.localName === 'a') el.setAttribute('rel', 'noreferrer');
    }
    doc.querySelectorAll('table').forEach(table => {
        const wrapper = doc.createElement('div'); wrapper.className = 'table-scroll';
        table.replaceWith(wrapper); wrapper.append(table);
    });
    return doc.body.innerHTML;
}
function HtmlContent({ text }) {
    const ref = useRef(null);
    useLayoutEffect(() => {
        const element = ref.current;
        element.innerHTML = prepareHtml(text);
        renderMathInElement(element, {
            delimiters: [
                {left: '$$', right: '$$', display: true},
                {left: '\\[', right: '\\]', display: true},
                {left: '\\(', right: '\\)', display: false},
                {left: '$', right: '$', display: false},
            ], throwOnError: false, strict: false, trust: false,
        });
        element.querySelectorAll('img').forEach(img => {
            img.addEventListener('error', () => {
                const fallback = document.createElement('span');
                fallback.className = 'image-error';
                fallback.textContent = img.alt || 'Изображение не загрузилось. Проверьте интернет и откройте разбор снова.';
                img.replaceWith(fallback);
            }, { once: true });
        });
    }, [text]);
    return <div ref={ref} className="html-content" />;
}
function Content({ text, html, exporting = false }) {
    // Markdown consumes backslash escapes before KaTeX can see them. Normalize
    // LaTeX delimiters before parsing, leaving fenced/inline code untouched.
    const markdown = text.replace(/(`{3,}[\s\S]*?`{3,}|~{3,}[\s\S]*?~{3,}|`[^`\n]*`)|\\\[([\s\S]*?)\\\]|\\\(([\s\S]*?)\\\)/g,
        (match, code, display, inline) => code ?? (display !== undefined ? `$$${display}$$` : `$${inline}$`));
    return html ? <HtmlContent text={text} /> : <div><ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks, remarkMath]} rehypePlugins={[rehypeRaw, [rehypeKatex, { throwOnError: false, strict: false, trust: false }]]}
        disallowedElements={['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'link', 'meta', 'base', 'video', 'audio']}
        components={{ img: ({node, ...props}) => <img {...props} loading={exporting ? 'eager' : 'lazy'} />, a: ({node, ...props}) => <a {...props} rel="noreferrer" /> }}>
        {markdown}
    </ReactMarkdown></div>;
}
window.renderTask = ({ text, html }) => {
    document.documentElement.classList.remove('export-mode');
    root.render(<Content text={text} html={html} />);
};

// A print job must not start on onPageFinished alone: React, KaTeX and remote
// images have not necessarily finished by then. Android polls this status.
window.exportStatus = { state: 'idle' };
async function prepareExport() {
    try {
        await Promise.race([
            (async () => {
                await document.fonts.ready;
                await Promise.all([...document.querySelectorAll('#content img')].map(async img => {
                    img.loading = 'eager';
                    if (!img.complete) await new Promise((resolve, reject) => {
                        img.addEventListener('load', resolve, {once: true});
                        img.addEventListener('error', () => reject(new Error('image')), {once: true});
                    });
                    if (!img.naturalWidth) throw new Error('image');
                    if (img.decode) await img.decode();
                }));
            })(),
            new Promise((_, reject) => setTimeout(() => reject(new Error('timeout')), 30000)),
        ]);
        if (document.querySelector('.image-error')) throw new Error('image');
        if (document.querySelector('.katex-error')) throw new Error('formula');
        // Scale oversized blocks as vectors rather than cropping scroll areas.
        // The reserved height prevents the next paragraph overlapping the block.
        const pageWidth = document.querySelector('.export-document').clientWidth;
        const blocks = [...document.querySelectorAll('.export-document table, .export-document pre, .export-document .katex-display')];
        for (const block of blocks) {
            if (block.closest('.pdf-fit')) continue;
            const width = Math.max(block.scrollWidth, block.getBoundingClientRect().width);
            if (width <= pageWidth + 1) continue;
            const wrapper = document.createElement('div'); wrapper.className = 'pdf-fit';
            block.replaceWith(wrapper); wrapper.append(block);
            block.style.width = `${width}px`;
            const scale = pageWidth / width;
            wrapper.style.height = `${block.getBoundingClientRect().height * scale}px`;
            block.style.transformOrigin = 'top left'; block.style.transform = `scale(${scale})`;
        }
        // Let layout settle after decoding images and fitting wide content.
        await new Promise(resolve => setTimeout(resolve, 100));
        window.exportStatus = { state: 'ready' };
    } catch (error) {
        window.exportStatus = { state: 'error', message: error.message === 'formula'
            ? 'Не удалось отобразить одну из формул. Проверьте исходный текст задания.'
            : 'Не удалось загрузить изображения или шрифты для PDF. Проверьте интернет и повторите экспорт.' };
    }
}
function ExportDocument({ title, source, tasks, html, detailed }) {
    useEffect(() => { prepareExport(); }, [title, source, tasks, html, detailed]);
    return <article className="export-document">
        <header><p className="pdf-brand">EGE Solver · {source}</p><h1>{title}</h1><p>Заданий: {tasks.length}</p></header>
        {tasks.map((task, index) => <section className="pdf-task" key={index}>
            <h2>Задание {task.number}</h2>
            <div className="pdf-answers"><strong>Ответ: </strong>{task.answers.length
                ? task.answers.map(answer => String(answer).replace(/\\n/g, '\n')).join('; ')
                : 'не найден'}</div>
            {detailed && <>
                {task.id && <p className="pdf-meta">ID: {task.id}</p>}
                {task.info.map(([label, value], i) => <p className="pdf-meta" key={i}>{label}: {value}</p>)}
                {task.text && <section><h3>Условие</h3><Content text={task.text} html={html} exporting /></section>}
                {task.solution && <section><h3>Решение</h3><Content text={task.solution} html={html} exporting /></section>}
            </>}
        </section>)}
    </article>;
}
window.renderExport = payload => {
    window.exportStatus = {state: 'loading'};
    document.documentElement.classList.add('export-mode');
    root.render(<ExportDocument {...payload} />);
};
