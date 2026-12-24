import { Test, TestingModule } from '@nestjs/testing';
import { getRepositoryToken } from '@nestjs/typeorm';
import { UsersService } from './users.service';
import { User } from './user.entity';
import { BadRequestException, NotFoundException } from '@nestjs/common';

describe('UsersService', () => {
  let service: UsersService;
  const mockRepository = {
    findOne: jest.fn(),
    update: jest.fn(),
  };

  beforeEach(async () => {
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: getRepositoryToken(User),
          useValue: mockRepository,
        },
      ],
    }).compile();

    service = module.get<UsersService>(UsersService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it('should throw NotFoundException for non-existent user', async () => {
    mockRepository.findOne.mockResolvedValue(null);

    await expect(service.findById(999)).rejects.toThrow(NotFoundException);
  });

  it('should find user by phone', async () => {
    const user = { id: 1, phone: '+971501234567', email: 'test@suqly.com' };
    mockRepository.findOne.mockResolvedValue(user);

    const result = await service.findByPhone('+971501234567');
    expect(result).toEqual(user);
  });

  describe('showPhoneContact (Call / WhatsApp on ads)', () => {
    beforeEach(() => jest.clearAllMocks());

    it('turns on only with a verified phone', async () => {
      mockRepository.findOne.mockResolvedValue({ id: 1, phoneVerified: true });
      await service.updateUser(1, { showPhoneContact: true } as any);
      expect(mockRepository.update).toHaveBeenCalledWith(1, { showPhoneContact: true });
    });

    it('refuses to turn on without a verified phone', async () => {
      mockRepository.findOne.mockResolvedValue({ id: 1, phoneVerified: false });
      await expect(service.updateUser(1, { showPhoneContact: true } as any)).rejects.toBeInstanceOf(BadRequestException);
      expect(mockRepository.update).not.toHaveBeenCalled();
    });

    it('can always turn off, and rejects non-boolean values', async () => {
      mockRepository.findOne.mockResolvedValue({ id: 1, phoneVerified: false });
      await service.updateUser(1, { showPhoneContact: false } as any);
      expect(mockRepository.update).toHaveBeenCalledWith(1, { showPhoneContact: false });
      await expect(service.updateUser(1, { showPhoneContact: 'yes' } as any)).rejects.toBeInstanceOf(BadRequestException);
    });
  });
});
