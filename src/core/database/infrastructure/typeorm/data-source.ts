import 'reflect-metadata';
import { join } from 'node:path';
import { DataSource } from 'typeorm';

// naik ke folder src/, lalu pakai slash supaya glob juga jalan di Windows
const srcDir = join(import.meta.dirname, '../../../..').replace(/\\/g, '/');

export default new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT ?? 5432),
    username: process.env.DB_USERNAME,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_DATABASE,
    entities: [`${srcDir}/modules/**/infrastructure/*.entity.{ts,js}`],
    migrations: [`${srcDir}/core/database/migrations/*.{ts,js}`],
    synchronize: false,
});
