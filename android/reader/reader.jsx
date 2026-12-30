import React from 'react';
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
window.renderTask = ({ text, html }) => {
    // Discard full-document wrappers from KomEGE before rendering the fragment.
    const value = html ? new DOMParser().parseFromString(text, 'text/html').body.innerHTML : text;
    root.render(<ReactMarkdown remarkPlugins={[remarkGfm, remarkBreaks, remarkMath]} rehypePlugins={[rehypeRaw, [rehypeKatex, { throwOnError: false, strict: false }]]}
        disallowedElements={['script', 'style', 'iframe', 'object', 'embed', 'form', 'input', 'button', 'link', 'meta', 'base', 'video', 'audio']}
        components={{ img: ({node, ...props}) => <img {...props} loading="lazy" />, a: ({node, ...props}) => <a {...props} rel="noreferrer" /> }}>
        {value}
    </ReactMarkdown>);
};
