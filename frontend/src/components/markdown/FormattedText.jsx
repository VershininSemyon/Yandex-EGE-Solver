import ReactMarkdown from 'react-markdown';
import rehypeKatex from 'rehype-katex';
import remarkBreaks from 'remark-breaks';
import remarkGfm from 'remark-gfm';
import remarkMath from 'remark-math';
import 'katex/dist/katex.min.css';

const REMARK_PLUGINS = [remarkGfm, remarkBreaks, remarkMath];
const REHYPE_PLUGINS = [
    [rehypeKatex, { throwOnError: false, strict: false }],
];

const MarkdownLink = ({ node, ...props }) => {
    void node;
    return <a {...props} target="_blank" rel="noopener noreferrer" />;
};

const MarkdownImage = ({ node, ...props }) => {
    void node;
    return <img {...props} loading="lazy" />;
};

const MARKDOWN_COMPONENTS = {
    a: MarkdownLink,
    img: MarkdownImage,
};

const FormattedText = ({ text }) => {
    if (!text) {
        return null;
    }

    return (
        <ReactMarkdown
            remarkPlugins={REMARK_PLUGINS}
            rehypePlugins={REHYPE_PLUGINS}
            components={MARKDOWN_COMPONENTS}
        >
            {text.replace(/\r\n?/g, '\n')}
        </ReactMarkdown>
    );
};

export default FormattedText;
