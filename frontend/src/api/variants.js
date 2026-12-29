export const fetchYandexVariant = (variantId, headers) => fetch(
    `/api/yandex/variants/${encodeURIComponent(variantId)}`,
    { headers },
);

export const solveYandexVariant = (variantId, hour, minute, headers) => fetch(
    `/api/yandex/variants/${encodeURIComponent(variantId)}/solve`,
    {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...headers,
        },
        body: JSON.stringify({ hour, minute }),
    },
);

export const fetchKompegeVariant = (variantId, headers) => fetch(
    `/api/kompege/variants/${encodeURIComponent(variantId)}`,
    { headers },
);

export const solveKompegeVariant = (variantId, hour, minute, headers) => fetch(
    `/api/kompege/variants/${encodeURIComponent(variantId)}/solve`,
    {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            ...headers,
        },
        body: JSON.stringify({ hour, minute }),
    },
);

export const fetchShkolkovoVariant = (variantId, headers) => fetch(
    `/api/shkolkovo/variants/${encodeURIComponent(variantId)}`,
    { headers },
);
