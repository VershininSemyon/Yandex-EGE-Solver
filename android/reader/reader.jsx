import React, { useEffect, useRef } from 'react';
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
    useEffect(() => {
        const element = ref.current;
        element.innerHTML = prepareHtml(text);
        renderMathInElement(element, {
            delimiters: [
                {left: '$$', right: '$$', display: true},
                {left: '\\[', right: '\\]', display: true},
                {left: '\\(', right: '\\)', display: false},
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
window.renderTask = ({ text, html }) => {
    root.render(html ? <HtmlContent text={text} /> : <ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks, remarkMath]} rehypePlugins={[rehypeRaw, [rehypeKatex, { throwOnError: false, strict: false }]]}
        disallowedElements={['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'link', 'meta', 'base', 'video', 'audio']}
        components={{ img: ({node, ...props}) => <img {...props} loading="lazy" />, a: ({node, ...props}) => <a {...props} rel="noreferrer" /> }}>
        {text}
    </ReactMarkdown>);
};
