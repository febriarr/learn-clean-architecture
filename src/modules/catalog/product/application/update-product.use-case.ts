import { Injectable } from '@nestjs/common';
import { TransactionManager } from '../../../../core/database/application/ports/transaction.manager.js';
import { ProductRepository } from '../domain/product.repository.js';
import type { ProductChanges } from '../domain/product.js';
import {
    ProductNotFoundException,
    ProductSlugAlreadyExistsException,
} from '../domain/exceptions/product.exception.js';

export type UpdateProductCommand = { id: string } & ProductChanges;

@Injectable()
export class UpdateProductUseCase {
    constructor(
        private readonly products: ProductRepository,
        private readonly transaction: TransactionManager,
    ) {}

    execute({ id, ...changes }: UpdateProductCommand): Promise<void> {
        return this.transaction.run(async () => {
            const product = await this.products.findById(id);
            if (product === null) {
                throw new ProductNotFoundException(id);
            }
            const previousSlug = product.slug;
            product.update(changes);
            if (
                product.slug !== previousSlug &&
                (await this.products.existsBySlug(product.slug, product.id))
            ) {
                throw new ProductSlugAlreadyExistsException(product.slug);
            }
            await this.products.save(product);
        });
    }
}
