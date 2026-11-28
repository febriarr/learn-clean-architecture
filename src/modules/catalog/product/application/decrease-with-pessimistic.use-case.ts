import { Injectable } from '@nestjs/common';
import { TransactionManager } from '../../../../core/database/application/ports/transaction.manager.js';
import { ProductRepository } from '../domain/product.repository.js';
import { ProductNotFoundException } from '../domain/exceptions/product.exception.js';

interface DecreaseStockProductCommand {
    id: string;
    quantity: number;
}

@Injectable()
export class DecreaseStockProductUseCase {
    constructor(
        private readonly transaction: TransactionManager,
        private readonly productRepository: ProductRepository,
    ) {}

    execute({ id, quantity }: DecreaseStockProductCommand): Promise<void> {
        return this.transaction.run(async () => {
            const product = await this.productRepository.findByIdForUpdate(id);
            if (!product) throw new ProductNotFoundException(id);
            product.decrease(quantity);
            await this.productRepository.save(product);
        });
    }
}
