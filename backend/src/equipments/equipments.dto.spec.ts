import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  CreateEquipmentDto,
  UpdateEquipmentDto,
} from './equipments.dto.js';

describe('CreateEquipmentDto', () => {
  it('rejects whitespace-only codes after trimming', async () => {
    const dto = plainToInstance(CreateEquipmentDto, {
      code: '   ',
      name: 'Écran',
      categoryId: 'b3a5cc4c-cb67-4e31-9a32-bdd42aec9a88',
    });

    const errors = await validate(dto);

    expect(dto.code).toBe('');
    expect(errors.map((error) => error.property)).toContain('code');
  });
});

describe('UpdateEquipmentDto', () => {
  it('accepts null for nullable fields so the form can clear them', async () => {
    const dto = plainToInstance(UpdateEquipmentDto, {
      acquisitionPrice: null,
      brand: null,
      locationId: null,
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.acquisitionPrice).toBeNull();
  });

  it('rejects invalid supplied operating statuses', async () => {
    const dto = plainToInstance(UpdateEquipmentDto, {
      operatingStatus: null,
    });

    const errors = await validate(dto);

    expect(errors.map((error) => error.property)).toContain('operatingStatus');
  });
});
