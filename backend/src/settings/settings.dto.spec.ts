import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { UpdateSettingsDto } from './settings.dto.js';

describe('UpdateSettingsDto', () => {
  it('accepts a partial update with valid values', () => {
    const dto = plainToInstance(UpdateSettingsDto, {
      currency: 'EUR',
      notificationsEnabled: false,
    });

    expect(validateSync(dto)).toHaveLength(0);
  });

  it('rejects null for non-nullable settings', () => {
    const dto = plainToInstance(UpdateSettingsDto, {
      organizationName: null,
    });

    expect(validateSync(dto)).not.toHaveLength(0);
  });
});
