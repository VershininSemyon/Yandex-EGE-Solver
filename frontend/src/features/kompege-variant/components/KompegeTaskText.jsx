import { useLayoutEffect, useRef } from 'react';
import renderMathInElement from 'katex/contrib/auto-render';
import 'katex/dist/katex.min.css';

const MATH_OPTIONS = {
    delimiters: [
        { left: '$$', right: '$$', display: true },
        { left: '\\[', right: '\\]', display: true },
        { left: '\\(', right: '\\)', display: false },
    ],
    throwOnError: false,
    strict: false,
    trust: false,
};

export const KompegeTaskText = ({ html }) => {
    const contentRef = useRef(null);

    useLayoutEffect(() => {
        renderMathInElement(contentRef.current, MATH_OPTIONS);
    }, [html]);

    return <div ref={contentRef} dangerouslySetInnerHTML={{ __html: html }} />;
};
