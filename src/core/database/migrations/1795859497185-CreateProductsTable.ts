import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateProductsTable1795859497185 implements MigrationInterface {
    name = 'CreateProductsTable1795859497185'

    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            CREATE TABLE "products" (
                "id" uuid NOT NULL,
                "name" character varying(150) NOT NULL,
                "slug" character varying(180) NOT NULL,
                "price" bigint NOT NULL,
                "isActive" boolean NOT NULL DEFAULT true,
                "stock" integer NOT NULL DEFAULT '0',
                "createdAt" TIMESTAMP WITH TIME ZONE NOT NULL,
                CONSTRAINT "UQ_464f927ae360106b783ed0b4106" UNIQUE ("slug"),
                CONSTRAINT "PK_0806c755e0aca124e67c0cf6d7d" PRIMARY KEY ("id")
            )
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.query(`
            DROP TABLE "products"
        `);
    }

}
