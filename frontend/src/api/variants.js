export const fetchYandexVariant = (variantId, headers) => fetch(
    `/api/yandex/variants/${encodeURIComponent(variantId)}`,
    { headers },
);

export const fetchKompegeVariant = (variantId, headers) => fetch(
    `/api/kompege/variants/${encodeURIComponent(variantId)}`,
    { headers },
);

export const fetchShkolkovoVariant = (variantId, headers) => fetch(
    `/api/shkolkovo/variants/${encodeURIComponent(variantId)}`,
    { headers },
);
