import { promises as fs } from 'node:fs';
import path from 'node:path';
import { User } from '@/domain/entities/user.entity';
import { FileUserRepository } from '@/infrastructure/implementations/file-based/storage/file-user.repository';
import { afterEach, beforeEach, describe, expect, it } from '@jest/globals';

// Test helper to create users with all required fields
function createTestUser(
  overrides: {
    firstName?: string;
    lastName?: string;
    birthday?: Date;
    timezone?: string;
  } = {}
): User {
  const now = new Date();
  return User.create({
    id: `test-user-${Date.now()}-${Math.random()}`,
    firstName: overrides.firstName || 'John',
    lastName: overrides.lastName || 'Doe',
    birthday: overrides.birthday || new Date('1990-05-15'),
    timezone: overrides.timezone || 'America/New_York',
    createdAt: now,
    updatedAt: now,
    isActive: true,
  });
}

describe('FileUserRepository', () => {
  let repository: FileUserRepository;
  let tempDir: string;

  beforeEach(async () => {
    tempDir = path.join(__dirname, '../../temp', `test-${Date.now()}`);
    repository = new FileUserRepository(tempDir);
  });

  afterEach(async () => {
    try {
      await fs.rm(tempDir, { recursive: true, force: true });
    } catch {
      // Ignore cleanup errors
    }
  });

  describe('save', () => {
    it('should save user successfully', async () => {
      const user = createTestUser();

      const result = await repository.save(user);

      expect(result).toEqual(user);

      // Verify file was created
      const filePath = path.join(tempDir, 'users.json');
      const fileExists = await fs
        .access(filePath)
        .then(() => true)
        .catch(() => false);
      expect(fileExists).toBe(true);
    });

    it('should handle multiple users', async () => {
      const user1 = createTestUser({
        firstName: 'John',
        lastName: 'Doe',
      });

      const user2 = createTestUser({
        firstName: 'Jane',
        lastName: 'Smith',
        birthday: new Date('1992-08-20'),
        timezone: 'Europe/London',
      });

      await repository.save(user1);
      await repository.save(user2);

      const foundUser1 = await repository.findById(user1.id);
      const foundUser2 = await repository.findById(user2.id);

      expect(foundUser1).toEqual(user1);
      expect(foundUser2).toEqual(user2);
    });
  });

  describe('findById', () => {
    it('should return null when user not found', async () => {
      const result = await repository.findById('non-existent-id');
      expect(result).toBeNull();
    });

    it('should return user when found', async () => {
      const user = createTestUser();

      await repository.save(user);
      const result = await repository.findById(user.id);

      expect(result).toEqual(user);
    });
  });

  describe('findByBirthdayAndTimezone', () => {
    it('should find users with matching birthday and timezone', async () => {
      const birthday = new Date('1990-05-15');
      const timezone = 'America/New_York';

      const matchingUser = createTestUser({
        firstName: 'John',
        lastName: 'Doe',
        birthday,
        timezone,
      });

      const differentBirthdayUser = createTestUser({
        firstName: 'Jane',
        lastName: 'Smith',
        birthday: new Date('1992-08-20'),
        timezone,
      });

      const differentTimezoneUser = createTestUser({
        firstName: 'Bob',
        lastName: 'Johnson',
        birthday,
        timezone: 'Europe/London',
      });

      await repository.save(matchingUser);
      await repository.save(differentBirthdayUser);
      await repository.save(differentTimezoneUser);

      const results = await repository.findByBirthdayAndTimezone(5, 15, timezone);

      expect(results).toHaveLength(1);
      expect(results[0]).toEqual(matchingUser);
    });

    it('should return empty array when no matches', async () => {
      const results = await repository.findByBirthdayAndTimezone(12, 25, 'UTC');
      expect(results).toEqual([]);
    });
  });

  describe('update', () => {
    it('should update existing user', async () => {
      const user = createTestUser();

      await repository.save(user);

      const updatedUser = User.create({
        id: user.id,
        firstName: 'John',
        lastName: 'Updated',
        birthday: user.birthday,
        timezone: user.timezone,
        isActive: true,
        createdAt: user.createdAt,
        updatedAt: new Date(),
      });

      const result = await repository.update(updatedUser);

      expect(result).toEqual(updatedUser);
      expect(result.lastName).toBe('Updated');
    });

    it('should throw error when user not found', async () => {
      const user = createTestUser();

      await expect(repository.update(user)).rejects.toThrow('does not exist');
    });
  });

  describe('delete', () => {
    it('should delete existing user', async () => {
      const user = createTestUser();

      await repository.save(user);
      const result = await repository.delete(user.id);

      expect(result).toBe(true);

      const found = await repository.findById(user.id);
      expect(found).toBeNull();
    });

    it('should return false when user not found', async () => {
      const result = await repository.delete('non-existent-id');
      expect(result).toBe(false);
    });
  });
});
