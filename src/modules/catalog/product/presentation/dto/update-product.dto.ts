import {
    IsInt,
    IsNotEmpty,
    IsString,
    Max,
    MaxLength,
    Min,
} from 'class-validator';
import {
    IsUndefinable,
    Trim,
} from '../../../../../common/presentation/validation/decorators.js';
import {
    PRODUCT_NAME_MAX_LENGTH,
    PRODUCT_PRICE_MAX,
    PRODUCT_PRICE_MIN,
    type ProductChanges,
} from '../../domain/product.js';

/**
 * Catatan: dengan @nestjs/mapped-types ini bisa ditulis
 *   PartialType(PickType(CreateProductDto, ['name', 'price'] as const))
 * Ditulis manual di sini agar tidak menambah dependency; `implements`
 * tetap menjaga shape-nya sinkron dengan domain.
 */
export class UpdateProductDto implements ProductChanges {
    @IsUndefinable()
    @Trim()
    @IsString()
    @IsNotEmpty()
    @MaxLength(PRODUCT_NAME_MAX_LENGTH)
    name?: string;

    @IsUndefinable()
    @IsInt()
    @Min(PRODUCT_PRICE_MIN)
    @Max(PRODUCT_PRICE_MAX)
    price?: number;
}
