import { promises as fs } from 'node:fs';
import { join } from 'node:path';
import type { UserRepositoryInterface } from '@/application';
import { User } from '@/domain/entities/user.entity';

/**
 * Simple file-based user repository
 * Stores users in JSON files for simplicity and portability
 */
export class FileUserRepository implements UserRepositoryInterface {
  private readonly dataFile: string;

  constructor(dataDirectory = './data') {
    this.dataFile = join(dataDirectory, 'users.json');
  }

  async save(user: User): Promise<User> {
    const users = await this.loadUsers();

    // Check if user already exists
    if (users.some(u => u.id === user.id)) {
      throw new Error(`User with ID ${user.id} already exists`);
    }

    users.push(user);
    await this.saveUsers(users);
    return user;
  }

  async findById(id: string): Promise<User | null> {
    const users = await this.loadUsers();
    return users.find(user => user.id === id) || null;
  }

  async findByBirthdayAndTimezone(month: number, day: number, timezone: string): Promise<User[]> {
    const users = await this.loadUsers();
    return users.filter(
      user => user.hasBirthdayOn(month, day) && user.timezone === timezone && user.isActive
    );
  }

  async update(user: User): Promise<User> {
    const users = await this.loadUsers();
    const index = users.findIndex(u => u.id === user.id);

    if (index === -1) {
      throw new Error(`User with ID ${user.id} does not exist`);
    }

    users[index] = user;
    await this.saveUsers(users);
    return user;
  }

  async delete(id: string): Promise<boolean> {
    const users = await this.loadUsers();
    const index = users.findIndex(user => user.id === id);

    if (index === -1) {
      return false;
    }

    users.splice(index, 1);
    await this.saveUsers(users);
    return true;
  }

  private async loadUsers(): Promise<User[]> {
    try {
      const data = await fs.readFile(this.dataFile, 'utf-8');
      const usersData = JSON.parse(data);

      // Convert plain objects back to User entities
      return usersData.map(
        (userData: {
          id: string;
          firstName: string;
          lastName: string;
          birthday: string;
          timezone: string;
          createdAt: string;
          updatedAt: string;
          isActive: boolean;
        }) =>
          User.create({
            id: userData.id,
            firstName: userData.firstName,
            lastName: userData.lastName,
            birthday: new Date(userData.birthday),
            timezone: userData.timezone,
            createdAt: new Date(userData.createdAt),
            updatedAt: new Date(userData.updatedAt),
            isActive: userData.isActive,
          })
      );
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
        return []; // File doesn't exist yet
      }
      throw new Error(
        `Failed to load users: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  private async saveUsers(users: User[]): Promise<void> {
    try {
      await this.ensureDataDirectory();

      // Convert User entities to plain objects for JSON storage
      const usersData = users.map(user => ({
        id: user.id,
        firstName: user.firstName,
        lastName: user.lastName,
        birthday: user.birthday.toISOString(),
        timezone: user.timezone,
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt.toISOString(),
        isActive: user.isActive,
      }));

      await fs.writeFile(this.dataFile, JSON.stringify(usersData, null, 2), 'utf-8');
    } catch (error) {
      throw new Error(
        `Failed to save users: ${error instanceof Error ? error.message : 'Unknown error'}`
      );
    }
  }

  private async ensureDataDirectory(): Promise<void> {
    const dataDir = join(this.dataFile, '..');
    try {
      await fs.access(dataDir);
    } catch {
      await fs.mkdir(dataDir, { recursive: true });
    }
  }
}
