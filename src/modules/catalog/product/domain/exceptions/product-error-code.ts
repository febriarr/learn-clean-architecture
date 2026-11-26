export const ProductErrorCode = {
    NOT_FOUND: 'PRODUCT_NOT_FOUND',
    OUT_OF_STOCK: 'PRODUCT_OUT_OF_STOCK',
    SLUG_TAKEN: 'PRODUCT_SLUG_TAKEN',
    STATUS_UNCHANGED: 'PRODUCT_STATUS_UNCHANGED',
    INVALID_PRICE: 'PRODUCT_INVALID_PRICE',
    INVALID_STOCK: 'PRODUCT_INVALID_STOCK',
    INVALID_NAME: 'PRODUCT_INVALID_NAME',
} as const;

export type ProductErrorCode =
    (typeof ProductErrorCode)[keyof typeof ProductErrorCode];
