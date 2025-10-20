import type { User } from '@/domain/entities/user.entity';

export interface UserRepositoryInterface {
  save(user: User): Promise<User>;
  findById(id: string): Promise<User | null>;
  findByBirthdayAndTimezone(month: number, day: number, timezone: string): Promise<User[]>;
  update(user: User): Promise<User>;
  delete(id: string): Promise<boolean>;
}
