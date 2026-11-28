import { Injectable } from '@nestjs/common';
import { Not, Repository } from 'typeorm';
import { TypeormTransactionManager } from '../../../../core/database/infrastructure/typeorm/typeorm-transaction.manager.js';
import {
    extractKeyColumns,
    getPostgresError,
    PostgresErrorCode,
} from '../../../../common/infrastructure/database/postgres-error.js';
import type { Product } from '../domain/product.js';
import { ProductRepository } from '../domain/product.repository.js';
import { ProductSlugAlreadyExistsException } from '../domain/exceptions/product.exception.js';
import { ProductEntity } from './product.entity.js';
import { ProductMapper } from './product.mapper.js';

@Injectable()
export class TypeOrmProductRepository extends ProductRepository {
    constructor(private readonly transaction: TypeormTransactionManager) {
        super();
    }

    /**
     * Selalu ambil repository dari EntityManager aktif, supaya query
     * ikut transaksi yang dibuka use case lewat TransactionManager.run().
     */
    private get orm(): Repository<ProductEntity> {
        return this.transaction.current().getRepository(ProductEntity);
    }

    async findById(id: string): Promise<Product | null> {
        const entity = await this.orm.findOne({ where: { id } });
        return entity === null ? null : ProductMapper.toDomain(entity);
    }

    existsBySlug(slug: string, excludeId?: string): Promise<boolean> {
        return this.orm.exists({
            where: excludeId ? { slug, id: Not(excludeId) } : { slug },
        });
    }

    async findByIdForUpdate(id: string): Promise<Product | null> {
        const entity = await this.orm.findOne({
            where: { id },
            lock: {
                mode: 'pessimistic_write',
            },
        });
        return entity === null ? null : ProductMapper.toDomain(entity);
    }

    async decreaseStockIfAvailable(
        id: string,
        quantity: number,
    ): Promise<boolean> {
        const result = await this.orm
            .createQueryBuilder()
            .update()
            .set({ stock: () => '"stock" - :quantity' })
            .where('"id" = :id', { id })
            .andWhere('"stock" >= :quantity', { quantity })
            .execute();

        return (result.affected ?? 0) > 0;
    }

    async save(product: Product): Promise<void> {
        try {
            await this.orm.save(ProductMapper.toPersistence(product));
        } catch (error) {
            // Terjemahkan error DB yang punya makna bisnis menjadi error domain.
            // Error DB lainnya dibiarkan naik ke GlobalExceptionFilter.
            const pg = getPostgresError(error);
            if (
                pg?.code === PostgresErrorCode.UNIQUE_VIOLATION &&
                extractKeyColumns(pg.detail).includes('slug')
            ) {
                throw new ProductSlugAlreadyExistsException(product.slug, {
                    cause: error,
                });
            }
            throw error;
        }
    }
}
