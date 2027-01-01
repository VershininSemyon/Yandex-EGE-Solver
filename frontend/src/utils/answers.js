export const normalizeAnswer = (answer) => String(answer).replace(/\\n/g, '\n');

export const formatAnswers = (tasks) => tasks.map((task) => {
    const answers = task.answers ?? (
        task.key !== undefined && task.key !== null && task.key !== '' ? [task.key] : []
    );
    return `№ ${task.ege_number} — ${answers.length ? answers.map(normalizeAnswer).join('; ') : 'Ответ не найден'}`;
}).join('\n');
