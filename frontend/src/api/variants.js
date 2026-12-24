export const fetchYandexVariant = (variantId, headers) => fetch(
    `/api/yandex/variants/${encodeURIComponent(variantId)}`,
    { headers },
);

export const fetchKompegeVariant = (variantId, headers) => fetch(
    `/api/kompege/variants/${encodeURIComponent(variantId)}`,
    { headers },
);
