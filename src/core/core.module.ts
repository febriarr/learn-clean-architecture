import { Global, Module } from '@nestjs/common';
import { TypeormTransactionManager } from './database/infrastructure/typeorm/typeorm-transaction.manager.js';
import { TransactionManager } from './database/application/ports/transaction.manager.js';

@Global()
@Module({
    providers: [
        TypeormTransactionManager,
        {
            provide: TransactionManager,
            useExisting: TypeormTransactionManager,
        },
    ],
    // @Global() tetap butuh `exports`, tanpa ini module lain tidak bisa meng-inject.
    // - TransactionManager        -> dipakai use case (port, layer application)
    // - TypeormTransactionManager -> dipakai repository (infrastructure) untuk current()
    exports: [TransactionManager, TypeormTransactionManager],
})
export class CoreModule {}
