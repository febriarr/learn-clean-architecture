import { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { DataSource } from 'typeorm';

import { AppModule } from '../src/app.module.js';
import { ProductEntity } from '../src/modules/catalog/product/infrastructure/product.entity.js';
import { ProductErrorCode } from '../src/modules/catalog/product/domain/exceptions/product-error-code.js';

const CONCURRENT_REQUESTS = 10;

describe.each([
    {
        name: 'Pessimistic Locking',
        endpoint: (id: string) => `/products/${id}/decrease`,
    },
    {
        name: 'Atomic Conditional Update',
        endpoint: (id: string) => `/products/${id}/decrease/atomic`,
    },
])('$name - Race Condition E2E', ({ endpoint }) => {
    let app: INestApplication<App> | undefined;
    let dataSource: DataSource;
    let productId: string | undefined;

    beforeAll(async () => {
        const moduleFixture: TestingModule = await Test.createTestingModule({
            imports: [AppModule],
        }).compile();

        app = moduleFixture.createNestApplication();

        // listen() (bukan sekadar init()) agar server sudah punya port sebelum
        // request paralel dikirim. Tanpa ini, supertest mencoba listen() di setiap
        // request dan request kedua gagal dengan ERR_SERVER_ALREADY_LISTEN.
        await app.listen(0);

        dataSource = app.get(DataSource);
    });

    beforeEach(async () => {
        const response = await request(app!.getHttpServer())
            .post('/products')
            .send({
                // nama unik -> slug tidak bentrok dengan sisa data run sebelumnya
                name: `Race Condition Product ${randomUUID()}`,
                price: 150000,
                isActive: true,
                stock: 1,
            })
            .expect(201);

        productId = response.body.id;
    });

    afterEach(async () => {
        // Guard: delete({ id: undefined }) berisiko menghapus tanpa filter
        if (productId) {
            await dataSource
                .getRepository(ProductEntity)
                .delete({ id: productId });
        }
        productId = undefined;
    });

    afterAll(async () => {
        await app?.close();
    });

    it('should prevent stock overselling with concurrent requests', async () => {
        const url = endpoint(productId!);

        const responses = await Promise.all(
            Array.from({ length: CONCURRENT_REQUESTS }, () =>
                request(app!.getHttpServer()).patch(url).send({ quantity: 1 }),
            ),
        );

        const succeeded = responses.filter((r) => r.status === 204);
        const failed = responses.filter((r) => r.status !== 204);

        // Stok 1 -> tepat satu request boleh berhasil
        expect(succeeded).toHaveLength(1);
        expect(failed).toHaveLength(CONCURRENT_REQUESTS - 1);

        // Semua yang gagal harus karena stok habis, bukan karena error lain
        for (const response of failed) {
            expect(response.status).toBe(422);
            expect(response.body.code).toBe(ProductErrorCode.OUT_OF_STOCK);
        }

        // Pastikan state di database benar
        const product = await dataSource
            .getRepository(ProductEntity)
            .findOneByOrFail({ id: productId! });

        expect(product.stock).toBe(0);
    });
});
