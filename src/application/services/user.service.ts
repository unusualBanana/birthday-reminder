import type { UserRepositoryInterface } from '@/application';
import { User } from '@/domain/entities/user.entity';
import type { CreateUserDataType } from '@/domain/schemas/user.schema';
// biome-ignore lint/style/useImportType: EventBirthdaySchedulerService is used for method calls, not just types
import { EventBirthdaySchedulerService } from './event-birthday-scheduler.service';

export class UserService {
  constructor(
    private readonly userRepository: UserRepositoryInterface,
    private readonly eventBirthdayScheduler: EventBirthdaySchedulerService,
    private readonly idGenerator: () => string = () => crypto.randomUUID()
  ) {}

  async createUser(userData: CreateUserDataType): Promise<User> {
    const user = User.create({
      id: this.idGenerator(),
      firstName: userData.firstName,
      lastName: userData.lastName,
      birthday: userData.birthday,
      timezone: userData.timezone,
      createdAt: new Date(),
      updatedAt: new Date(),
      isActive: true,
    });

    const savedUser = await this.userRepository.save(user);

    // Schedule birthday event for the new user
    await this.eventBirthdayScheduler.onUserCreated(savedUser);

    return savedUser;
  }

  async updateUser(
    id: string,
    updates: Partial<Pick<CreateUserDataType, 'firstName' | 'lastName' | 'birthday' | 'timezone'>>
  ): Promise<User> {
    const existingUser = await this.userRepository.findById(id);
    if (!existingUser) {
      throw new Error('User not found');
    }

    const updatedUser = User.create({
      id: existingUser.id,
      firstName: updates.firstName ?? existingUser.firstName,
      lastName: updates.lastName ?? existingUser.lastName,
      birthday: updates.birthday ?? existingUser.birthday,
      timezone: updates.timezone ?? existingUser.timezone,
      createdAt: existingUser.createdAt,
      updatedAt: new Date(),
      isActive: existingUser.isActive,
    });

    const savedUser = await this.userRepository.update(updatedUser);

    // Update birthday event scheduling
    await this.eventBirthdayScheduler.onUserUpdated(savedUser);

    return savedUser;
  }

  async getUserById(id: string): Promise<User | null> {
    return await this.userRepository.findById(id);
  }

  async deleteUser(id: string): Promise<boolean> {
    const existingUser = await this.userRepository.findById(id);
    if (!existingUser) {
      return false;
    }

    const deleted = await this.userRepository.delete(id);

    if (deleted) {
      // Cancel birthday event for the deleted user
      await this.eventBirthdayScheduler.onUserDeleted(id);
    }

    return deleted;
  }

  async getUsersByBirthdayAndTimezone(
    month: number,
    day: number,
    timezone: string
  ): Promise<User[]> {
    return await this.userRepository.findByBirthdayAndTimezone(month, day, timezone);
  }
}
