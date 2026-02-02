import { User } from '../entities/User';
import { UniqueId } from '../value-objects';

export interface IUserRepository {
  save(user: User): Promise<void>;
  findById(id: UniqueId): Promise<User | null>;
  findByEmail(email: string): Promise<User | null>;
  findAll(): Promise<User[]>;
  delete(id: UniqueId): Promise<void>;
  countTotal(): Promise<number>;
}
