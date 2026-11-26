import { Injectable } from '@nestjs/common';
import { TransactionManager } from '../../../../core/database/application/ports/transaction.manager.js';
import { ProductRepository } from '../domain/product.repository.js';
import { Product, type CreateProductProps } from '../domain/product.js';
import { ProductSlugAlreadyExistsException } from '../domain/exceptions/product.exception.js';

/**
 * Shape-nya sama dengan props domain, jadi cukup alias (satu sumber kebenaran).
 * Pisahkan menjadi interface sendiri HANYA jika suatu saat isinya berbeda
 * (mis. command membawa categoryId yang harus di-resolve dulu di use case).
 */
export type CreateProductCommand = CreateProductProps;

@Injectable()
export class CreateProductUseCase {
    constructor(
        private readonly products: ProductRepository,
        private readonly transaction: TransactionManager,
    ) {}

    execute(command: CreateProductCommand): Promise<string> {
        return this.transaction.run(async () => {
            const product = Product.create(command);
            if (await this.products.existsBySlug(product.slug)) {
                throw new ProductSlugAlreadyExistsException(product.slug);
            }
            await this.products.save(product);
            return product.id;
        });
    }
}
