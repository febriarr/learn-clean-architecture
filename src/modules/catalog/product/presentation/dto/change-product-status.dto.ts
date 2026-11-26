import { IsBoolean } from 'class-validator';
import type { ChangeProductStatusCommand } from '../../application/change-product-status.use-case.js';

export class ChangeProductStatusDto implements Omit<
    ChangeProductStatusCommand,
    'id'
> {
    @IsBoolean()
    isActive: boolean;
}
