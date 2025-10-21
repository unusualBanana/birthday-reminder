import type { UserRepositoryInterface } from '@/application';
import { UserService } from '@/application';
import type { EventBirthdaySchedulerService } from '@/application/services/event-birthday-scheduler.service';
import { User } from '@/domain/entities/user.entity';

describe('UserService Application Logic', () => {
  let userService: UserService;
  let mockUserRepository: jest.Mocked<UserRepositoryInterface>;
  let mockEventBirthdayScheduler: {
    onUserCreated: jest.Mock;
    onUserUpdated: jest.Mock;
    onUserDeleted: jest.Mock;
    processBirthdayEvents: jest.Mock;
    cleanupFailedEvents: jest.Mock;
    getEventStatistics: jest.Mock;
    getScheduledEvents: jest.Mock;
  };
  let mockIdGenerator: jest.MockedFunction<() => string>;

  beforeEach(() => {
    mockUserRepository = {
      save: jest.fn(),
      findById: jest.fn(),
      findByBirthdayAndTimezone: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };

    // Create a fresh mock instance for each test
    mockEventBirthdayScheduler = {
      onUserCreated: jest.fn().mockResolvedValue(undefined),
      onUserUpdated: jest.fn().mockResolvedValue(undefined),
      onUserDeleted: jest.fn().mockResolvedValue(undefined),
      processBirthdayEvents: jest.fn().mockResolvedValue(undefined),
      cleanupFailedEvents: jest.fn().mockResolvedValue(undefined),
      getEventStatistics: jest
        .fn()
        .mockResolvedValue({ total: 0, scheduled: 0, processing: 0, completed: 0, failed: 0 }),
      getScheduledEvents: jest.fn().mockResolvedValue([]),
    };

    mockIdGenerator = jest.fn().mockReturnValue('generated-id-123');
    userService = new UserService(
      mockUserRepository,
      mockEventBirthdayScheduler as unknown as EventBirthdaySchedulerService,
      mockIdGenerator
    );
  });

  describe('createUser', () => {
    const validUserData = {
      firstName: 'John',
      lastName: 'Doe',
      birthday: new Date('1990-03-15'),
      timezone: 'Asia/Jakarta',
    };

    it('should create user with generated ID and save to repository', async () => {
      const expectedUser = User.create({
        id: 'generated-id-123',
        firstName: 'John',
        lastName: 'Doe',
        birthday: new Date('1990-03-15'),
        timezone: 'Asia/Jakarta',
        createdAt: new Date(),
        updatedAt: new Date(),
        isActive: true,
      });

      mockUserRepository.save.mockResolvedValue(expectedUser);

      const result = await userService.createUser(validUserData);

      expect(mockIdGenerator).toHaveBeenCalledTimes(1);
      expect(mockUserRepository.save).toHaveBeenCalledWith(
        expect.objectContaining({
          id: 'generated-id-123',
          firstName: 'John',
          lastName: 'Doe',
          birthday: new Date('1990-03-15'),
          timezone: 'Asia/Jakarta',
          isActive: true,
        })
      );
      expect(result).toEqual(expectedUser);
    });

    it('should propagate domain validation errors', async () => {
      const invalidUserData = {
        firstName: '',
        lastName: 'Doe',
        birthday: new Date('1990-03-15'),
        timezone: 'Asia/Jakarta',
      };

      await expect(userService.createUser(invalidUserData)).rejects.toThrow();

      expect(mockUserRepository.save).not.toHaveBeenCalled();
    });

    it('should propagate repository errors', async () => {
      mockUserRepository.save.mockRejectedValue(new Error('Database error'));

      await expect(userService.createUser(validUserData)).rejects.toThrow('Database error');
    });
  });

  describe('updateUser', () => {
    const existingUser = User.create({
      id: '123',
      firstName: 'John',
      lastName: 'Doe',
      birthday: new Date('1990-10-20'),
      timezone: 'Asia/Jakarta',
      createdAt: new Date('2025-10-19T08:00:00Z'),
      updatedAt: new Date('2025-10-20T09:00:00Z'),
      isActive: true,
    });

    it('should update existing user and save changes', async () => {
      const updates = { firstName: 'Jane' };

      mockUserRepository.findById.mockResolvedValue(existingUser);

      const updatedUser = User.create({
        id: existingUser.id,
        firstName: 'Jane',
        lastName: existingUser.lastName,
        birthday: existingUser.birthday,
        timezone: existingUser.timezone,
        createdAt: existingUser.createdAt,
        updatedAt: new Date(),
        isActive: existingUser.isActive,
      });
      mockUserRepository.update.mockResolvedValue(updatedUser);

      const result = await userService.updateUser('123', updates);

      expect(mockUserRepository.findById).toHaveBeenCalledWith('123');
      expect(mockUserRepository.update).toHaveBeenCalledWith(
        expect.objectContaining({
          firstName: 'Jane',
          lastName: 'Doe', // unchanged
          id: '123',
        })
      );
      expect(result.firstName).toBe('Jane');
    });

    it('should throw error when user not found', async () => {
      mockUserRepository.findById.mockResolvedValue(null);

      await expect(userService.updateUser('non-existent', {})).rejects.toThrow('User not found');

      expect(mockUserRepository.update).not.toHaveBeenCalled();
    });

    it('should preserve unchanged fields when updating', async () => {
      const updates = { timezone: 'Asia/Jakarta' };

      mockUserRepository.findById.mockResolvedValue(existingUser);

      const updatedUser = User.create({
        id: existingUser.id,
        firstName: existingUser.firstName,
        lastName: existingUser.lastName,
        birthday: existingUser.birthday,
        timezone: 'Asia/Jakarta',
        createdAt: existingUser.createdAt,
        updatedAt: new Date(),
        isActive: existingUser.isActive,
      });
      mockUserRepository.update.mockResolvedValue(updatedUser);

      const result = await userService.updateUser('123', updates);

      expect(result.firstName).toBe('John'); // unchanged
      expect(result.lastName).toBe('Doe'); // unchanged
      expect(result.timezone).toBe('Asia/Jakarta'); // updated
    });
  });

  describe('getUserById', () => {
    it('should return user when found', async () => {
      const user = User.create({
        id: '123',
        firstName: 'John',
        lastName: 'Doe',
        birthday: new Date('1990-03-15'),
        timezone: 'Asia/Jakarta',
        createdAt: new Date(),
        updatedAt: new Date(),
        isActive: true,
      });

      mockUserRepository.findById.mockResolvedValue(user);

      const result = await userService.getUserById('123');

      expect(mockUserRepository.findById).toHaveBeenCalledWith('123');
      expect(result).toEqual(user);
    });

    it('should return null when user not found', async () => {
      mockUserRepository.findById.mockResolvedValue(null);

      const result = await userService.getUserById('non-existent');

      expect(result).toBeNull();
    });
  });

  describe('deleteUser', () => {
    it('should delete existing user and return true', async () => {
      const user = User.create({
        id: '123',
        firstName: 'John',
        lastName: 'Doe',
        birthday: new Date('1990-03-15'),
        timezone: 'Asia/Jakarta',
        createdAt: new Date(),
        updatedAt: new Date(),
        isActive: true,
      });

      mockUserRepository.findById.mockResolvedValue(user);
      mockUserRepository.delete.mockResolvedValue(true);

      const result = await userService.deleteUser('123');

      expect(mockUserRepository.findById).toHaveBeenCalledWith('123');
      expect(mockUserRepository.delete).toHaveBeenCalledWith('123');
      expect(result).toBe(true);
    });

    it('should return false when user not found', async () => {
      mockUserRepository.findById.mockResolvedValue(null);

      const result = await userService.deleteUser('non-existent');

      expect(mockUserRepository.delete).not.toHaveBeenCalled();
      expect(result).toBe(false);
    });
  });

  describe('getUsersByBirthdayAndTimezone', () => {
    it('should delegate to repository with correct parameters', async () => {
      const users = [
        User.create({
          id: '1',
          firstName: 'John',
          lastName: 'Doe',
          birthday: new Date('1990-03-15'),
          timezone: 'Asia/Jakarta',
          createdAt: new Date(),
          updatedAt: new Date(),
          isActive: true,
        }),
      ];

      mockUserRepository.findByBirthdayAndTimezone.mockResolvedValue(users);

      const result = await userService.getUsersByBirthdayAndTimezone(3, 15, 'Asia/Jakarta');

      expect(mockUserRepository.findByBirthdayAndTimezone).toHaveBeenCalledWith(
        3,
        15,
        'Asia/Jakarta'
      );
      expect(result).toEqual(users);
    });
  });
});
