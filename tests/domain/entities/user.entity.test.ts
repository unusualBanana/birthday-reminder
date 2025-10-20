import { User } from '../../../src/domain/entities/user.entity';
import { ValidationError } from '../../../src/domain/types';

// Helper function to create valid user data
const createValidUserData = (overrides: Record<string, unknown> = {}) => ({
  id: 'user-123',
  firstName: 'John',
  lastName: 'Doe',
  birthday: new Date('1990-03-15'),
  timezone: 'America/New_York',
  createdAt: new Date(),
  updatedAt: new Date(),
  isActive: true,
  ...overrides,
});

describe('User Domain Entity', () => {
  describe('constructor and validation', () => {
    it('should create valid user with all required fields', () => {
      const user = User.create(createValidUserData());

      expect(user.id).toBe('user-123');
      expect(user.firstName).toBe('John');
      expect(user.lastName).toBe('Doe');
      expect(user.birthday).toEqual(new Date('1990-03-15'));
      expect(user.timezone).toBe('America/New_York');
      expect(user.isActive).toBe(true);
      expect(user.createdAt).toBeInstanceOf(Date);
      expect(user.updatedAt).toBeInstanceOf(Date);
    });

    it('should create user with custom dates and active status', () => {
      const createdAt = new Date('2023-01-01');
      const updatedAt = new Date('2023-01-02');
      const birthday = new Date('1985-12-25');

      const user = User.create(
        createValidUserData({
          birthday,
          isActive: false,
          createdAt,
          updatedAt,
        })
      );

      expect(user.birthday).toBe(birthday);
      expect(user.isActive).toBe(false);
      expect(user.createdAt).toBe(createdAt);
      expect(user.updatedAt).toBe(updatedAt);
    });

    it('should throw error for empty user ID', () => {
      expect(() => {
        User.create(createValidUserData({ id: '' }));
      }).toThrow(ValidationError);
    });

    it('should throw error for whitespace-only user ID', () => {
      expect(() => {
        User.create(createValidUserData({ id: '   ' }));
      }).toThrow(ValidationError);
    });

    it('should throw error for empty first name', () => {
      expect(() => {
        User.create(createValidUserData({ firstName: '' }));
      }).toThrow(ValidationError);
    });

    it('should throw error for whitespace-only first name', () => {
      expect(() => {
        User.create(createValidUserData({ firstName: '   ' }));
      }).toThrow(ValidationError);
    });

    it('should throw error for first name exceeding max length', () => {
      const longName = 'a'.repeat(51); // MAX_NAME_LENGTH + 1
      expect(() => {
        User.create(createValidUserData({ firstName: longName }));
      }).toThrow(ValidationError);
    });

    it('should throw error for empty last name', () => {
      expect(() => {
        User.create(createValidUserData({ lastName: '' }));
      }).toThrow(ValidationError);
    });

    it('should throw error for last name exceeding max length', () => {
      const longName = 'a'.repeat(51); // MAX_NAME_LENGTH + 1
      expect(() => {
        User.create(createValidUserData({ lastName: longName }));
      }).toThrow(ValidationError);
    });

    it('should throw error for invalid birthday date', () => {
      expect(() => {
        User.create(createValidUserData({ birthday: new Date('invalid') }));
      }).toThrow(ValidationError);
    });

    it('should throw error for invalid timezone', () => {
      expect(() => {
        User.create(createValidUserData({ timezone: 'Invalid/Timezone' }));
      }).toThrow(ValidationError);
    });

    it('should throw error for empty timezone', () => {
      expect(() => {
        User.create(createValidUserData({ timezone: '' }));
      }).toThrow(ValidationError);
    });
  });
});
