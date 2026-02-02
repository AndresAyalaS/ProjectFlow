import { Repository, DataSource } from 'typeorm';
import { IUserRepository } from '../../../domain/repositories';
import { User } from '../../../domain/entities';
import { UniqueId } from '../../../domain/value-objects';
import { UserEntity } from '../entities';

export class PostgresUserRepository implements IUserRepository {
  private readonly repository: Repository<UserEntity>;

  constructor(dataSource: DataSource) {
    this.repository = dataSource.getRepository(UserEntity);
  }

  async save(user: User): Promise<void> {
    const entity = this.toEntity(user);
    await this.repository.save(entity);
  }

  async findById(id: UniqueId): Promise<User | null> {
    const entity = await this.repository.findOne({
      where: { id: id.value },
    });

    if (!entity) {
      return null;
    }

    return this.toDomain(entity);
  }

  async findByEmail(email: string): Promise<User | null> {
    const entity = await this.repository.findOne({
      where: { email },
    });

    if (!entity) {
      return null;
    }

    return this.toDomain(entity);
  }

  async findAll(): Promise<User[]> {
    const entities = await this.repository.find({
      order: { name: 'ASC' },
    });

    return entities.map(entity => this.toDomain(entity));
  }

  async delete(id: UniqueId): Promise<void> {
    await this.repository.delete(id.value);
  }

  async countTotal(): Promise<number> {
    return this.repository.count();
  }

  private toEntity(user: User): UserEntity {
    const entity = new UserEntity();
    entity.id = user.id.value;
    entity.email = user.email;
    entity.name = user.name;
    entity.avatarUrl = user.avatarUrl;
    entity.createdAt = user.createdAt;
    entity.updatedAt = user.updatedAt;
    return entity;
  }

  private toDomain(entity: UserEntity): User {
    return User.reconstitute({
      id: UniqueId.fromString(entity.id),
      email: entity.email,
      name: entity.name,
      avatarUrl: entity.avatarUrl,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    });
  }
}
