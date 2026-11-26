import { Injectable } from '@nestjs/common';
import { TransactionManager } from '../../application/ports/transaction.manager.js';
import { AsyncLocalStorage } from 'node:async_hooks';
import { DataSource, EntityManager } from 'typeorm';
import { InjectDataSource } from '@nestjs/typeorm';

@Injectable()
export class TypeormTransactionManager extends TransactionManager {
    private readonly als = new AsyncLocalStorage<EntityManager>();

    constructor(@InjectDataSource() private readonly dataSource: DataSource) {
        super();
    }

    run<T>(work: () => Promise<T>): Promise<T> {
        // Sudah di dalam transaksi -> ikut transaksi yang sama (nested call)
        if (this.als.getStore()) return work();

        return this.dataSource.transaction((manager) =>
            this.als.run(manager, work),
        );
    }

    /**
     * EntityManager milik transaksi aktif, atau manager default jika tidak
     * sedang di dalam transaksi. Repository WAJIB memakai ini.
     */
    current(): EntityManager {
        return this.als.getStore() ?? this.dataSource.manager;
    }
}
