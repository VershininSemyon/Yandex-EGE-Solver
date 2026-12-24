const DIFFICULTY_LABELS = {
    0: 'Лёгкое',
    1: 'Среднее',
    2: 'Сложное',
    3: 'Гроб',
};

export const getDifficultyLabel = (difficulty) => {
    if (difficulty === null || difficulty === undefined) {
        return '—';
    }

    return DIFFICULTY_LABELS[difficulty] ?? difficulty;
};

export const extractHtmlBody = (html) => {
    if (!html) {
        return '';
    }

    const bodyMatch = html.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    return bodyMatch ? bodyMatch[1] : html;
};
