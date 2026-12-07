import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  CreateEquipmentDto,
  UpdateEquipmentCharacteristicsDto,
  UpdateEquipmentDto,
} from './equipments.dto.js';

describe('CreateEquipmentDto', () => {
  it('accepts equipment details without a client-supplied inventory code', async () => {
    const dto = plainToInstance(CreateEquipmentDto, {
      name: 'Écran',
      categoryId: 'b3a5cc4c-cb67-4e31-9a32-bdd42aec9a88',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('rejects a client-supplied inventory code', async () => {
    const dto = plainToInstance(CreateEquipmentDto, {
      code: 'PEEX-00482',
      name: 'Écran',
      categoryId: 'b3a5cc4c-cb67-4e31-9a32-bdd42aec9a88',
    });

    const errors = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });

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

describe('UpdateEquipmentCharacteristicsDto', () => {
  it('accepts a bounded list of named equipment characteristics', async () => {
    const dto = plainToInstance(UpdateEquipmentCharacteristicsDto, {
      characteristics: [{ name: ' RAM ', value: ' 16 Go ' }],
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
    expect(dto.characteristics[0]).toEqual({ name: 'RAM', value: '16 Go' });
  });

  it('rejects empty names and values', async () => {
    const dto = plainToInstance(UpdateEquipmentCharacteristicsDto, {
      characteristics: [{ name: ' ', value: '' }],
    });

    const errors = await validate(dto);

    expect(errors).not.toHaveLength(0);
  });
});
