import { Injectable } from '@nestjs/common';
import { TransactionManager } from '../../../../core/database/application/ports/transaction.manager.js';
import { ProductRepository } from '../domain/product.repository.js';
import { Product } from '../domain/product.js';
import {
    ProductNotFoundException,
    ProductOutOfStockException,
} from '../domain/exceptions/product.exception.js';

interface DecreaseStockProductCommand {
    id: string;
    quantity: number;
}

@Injectable()
export class DecreaseStockAtomicProductUseCase {
    constructor(
        private readonly transaction: TransactionManager,
        private readonly productRepository: ProductRepository,
    ) {}

    execute({ id, quantity }: DecreaseStockProductCommand): Promise<void> {
        // aturan yang sama dengan Product.decrease()
        Product.assertValidQuantity(quantity);

        return this.transaction.run(async () => {
            const decreased =
                await this.productRepository.decreaseStockIfAvailable(
                    id,
                    quantity,
                );
            if (decreased) return;

            // Tidak ada baris yang ter-update: bedakan "tidak ada" vs "stok kurang"
            const product = await this.productRepository.findById(id);
            if (!product) throw new ProductNotFoundException(id);
            throw new ProductOutOfStockException();
        });
    }
}
