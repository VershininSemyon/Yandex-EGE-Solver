import { useRef } from 'react';
import { VariantActions } from './VariantActions';

export const VariantResults = ({ title, source, variantId, tasks, isDetailed, header, children }) => {
    const resultRef = useRef(null);

    return (
        <div ref={resultRef} className="result-container fade-in">
            <h3 className="variant-title">{title}</h3>
            <p className="print-meta">{source} · {variantId} · Заданий: {tasks.length}</p>
            <VariantActions tasks={tasks} resultRef={resultRef} />
            {header}
            <div
                className={`tasks-grid ${
                    isDetailed ? 'tasks-grid-detailed' : ''
                }`}
            >
                {children}
            </div>
        </div>
    );
};
