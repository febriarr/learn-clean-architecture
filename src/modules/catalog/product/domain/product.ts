import {
    ProductInvalidNameException,
    ProductInvalidPriceException,
    ProductInvalidQuantityException,
    ProductInvalidStockException,
    ProductOutOfStockException,
    ProductStatusUnchangedException,
} from './exceptions/product.exception.js';

import { randomUUID } from 'node:crypto';
import { slugify } from '../../../../common/utils/slugify.js';

/** Invariant Product. Diekspor agar DTO bisa memakai angka yang sama. */
export const PRODUCT_NAME_MAX_LENGTH = 150;
export const PRODUCT_SLUG_MAX_LENGTH = 180;
export const PRODUCT_PRICE_MIN = 1;
export const PRODUCT_PRICE_MAX = Number.MAX_SAFE_INTEGER;
export const PRODUCT_STOCK_MAX = 2_147_483_647;

export interface CreateProductProps {
    name: string;
    price: number;
    isActive: boolean;
    stock: number;
}

export interface ProductProps {
    id: string;
    name: string;
    slug: string;
    price: number;
    isActive: boolean;
    stock: number;
    createdAt: Date;
}

export interface ProductChanges {
    name?: string;
    price?: number;
}

export class Product {
    private readonly _id: string;
    private _name: string;
    private _price: number;
    private _stock: number;
    private _slug: string;
    private _isActive: boolean;
    private readonly _createdAt: Date;

    private constructor(props: ProductProps) {
        this._id = props.id;
        this._name = props.name;
        this._price = props.price;
        this._stock = props.stock;
        this._slug = props.slug;
        this._isActive = props.isActive;
        this._createdAt = props.createdAt;
    }

    static create(input: CreateProductProps): Product {
        const name = Product.normalizeName(input.name);
        Product.assertValidPrice(input.price);
        Product.assertValidStock(input.stock);

        return new Product({
            id: randomUUID(),
            name,
            slug: slugify(name),
            price: input.price,
            isActive: input.isActive,
            stock: input.stock,
            createdAt: new Date(),
        });
    }

    /** Membangun ulang dari data yang sudah tersimpan (tanpa validasi ulang). */
    static restore(props: ProductProps): Product {
        return new Product(props);
    }

    update(changes: ProductChanges): void {
        // Validasi semua perubahan dulu sebelum mengubah state.
        const name =
            changes.name !== undefined
                ? Product.normalizeName(changes.name)
                : undefined;

        if (changes.price !== undefined) {
            Product.assertValidPrice(changes.price);
        }

        // Terapkan perubahan setelah semua validasi lolos.
        if (name !== undefined) {
            this._name = name;
            this._slug = slugify(name);
        }

        if (changes.price !== undefined) {
            this._price = changes.price;
        }
    }

    activate(): void {
        if (this._isActive) {
            throw new ProductStatusUnchangedException('active');
        }

        this._isActive = true;
    }

    deactivate(): void {
        if (!this._isActive) {
            throw new ProductStatusUnchangedException('inactive');
        }

        this._isActive = false;
    }

    decrease(quantity: number): void {
        Product.assertValidQuantity(quantity);
        if (this._stock < quantity) {
            throw new ProductOutOfStockException();
        }

        this._stock -= quantity;
    }

    static assertValidQuantity(quantity: number): void {
        if (
            !Number.isInteger(quantity) ||
            quantity < 1 ||
            quantity > PRODUCT_STOCK_MAX
        ) {
            throw new ProductInvalidQuantityException(
                `quantity must be an integer between 1 and ${PRODUCT_STOCK_MAX}`,
            );
        }
    }

    /** Validasi + normalisasi nama. Mengembalikan nama yang sudah di-trim. */
    private static normalizeName(name: string): string {
        if (typeof name !== 'string') {
            throw new ProductInvalidNameException('name must be a string');
        }

        const trimmed = name.trim();

        if (!trimmed) {
            throw new ProductInvalidNameException('name is required');
        }

        if (trimmed.length > PRODUCT_NAME_MAX_LENGTH) {
            throw new ProductInvalidNameException(
                `name must be at most ${PRODUCT_NAME_MAX_LENGTH} characters`,
            );
        }

        const slug = slugify(trimmed);

        if (!slug) {
            throw new ProductInvalidNameException(
                'name must contain at least one letter or number',
            );
        }

        // Normalisasi unicode bisa membuat slug lebih panjang dari nama
        if (slug.length > PRODUCT_SLUG_MAX_LENGTH) {
            throw new ProductInvalidNameException(
                'name produces a slug that is too long',
            );
        }

        return trimmed;
    }

    private static assertValidPrice(price: number): void {
        if (!Number.isInteger(price)) {
            throw new ProductInvalidPriceException('price must be an integer');
        }

        if (price < PRODUCT_PRICE_MIN || price > PRODUCT_PRICE_MAX) {
            throw new ProductInvalidPriceException(
                `price must be between ${PRODUCT_PRICE_MIN} and ${PRODUCT_PRICE_MAX}`,
            );
        }
    }

    private static assertValidStock(stock: number): void {
        if (!Number.isInteger(stock)) {
            throw new ProductInvalidStockException('stock must be an integer');
        }

        if (stock < 0 || stock > PRODUCT_STOCK_MAX) {
            throw new ProductInvalidStockException(
                `stock must be between 0 and ${PRODUCT_STOCK_MAX}`,
            );
        }
    }

    get id(): string {
        return this._id;
    }

    get name(): string {
        return this._name;
    }

    get slug(): string {
        return this._slug;
    }

    get price(): number {
        return this._price;
    }

    get stock(): number {
        return this._stock;
    }

    get isActive(): boolean {
        return this._isActive;
    }

    get createdAt(): Date {
        return this._createdAt;
    }
}
