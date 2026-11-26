import {
    IsBoolean,
    IsInt,
    IsNotEmpty,
    IsNumber,
    IsString,
    Max,
    MaxLength,
    Min,
} from 'class-validator';
import { Trim } from '../../../../../common/presentation/validation/decorators.js';
import type { CreateProductCommand } from '../../application/create-product.use-case.js';
import {
    PRODUCT_NAME_MAX_LENGTH,
    PRODUCT_PRICE_MAX,
    PRODUCT_PRICE_MIN,
    PRODUCT_STOCK_MAX,
} from '../../domain/product.js';

/**
 * `implements CreateProductCommand` -> jika command berubah, compiler
 * memaksa DTO ini ikut berubah. Tidak perlu mapper selama shape-nya sama.
 *
 * Validasi di sini = validasi FORMAT request (fail fast, pesan per field).
 * Invariant bisnis tetap dijaga oleh domain (Product.create).
 */
export class CreateProductDto implements CreateProductCommand {
    @Trim()
    @IsString()
    @IsNotEmpty()
    @MaxLength(PRODUCT_NAME_MAX_LENGTH)
    name: string;

    @IsInt()
    @Min(PRODUCT_PRICE_MIN)
    @Max(PRODUCT_PRICE_MAX)
    price: number;

    @IsBoolean()
    isActive: boolean;

    @IsInt()
    @Min(0)
    @Max(PRODUCT_STOCK_MAX)
    stock: number;
}
