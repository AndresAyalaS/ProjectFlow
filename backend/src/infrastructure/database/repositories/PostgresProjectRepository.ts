import { Repository, DataSource } from 'typeorm';
import { IProjectRepository } from '../../../domain/repositories';
import { Project } from '../../../domain/entities';
import { UniqueId } from '../../../domain/value-objects';
import { ProjectEntity } from '../entities';

export class PostgresProjectRepository implements IProjectRepository {
  private readonly repository: Repository<ProjectEntity>;

  constructor(dataSource: DataSource) {
    this.repository = dataSource.getRepository(ProjectEntity);
  }

  async save(project: Project): Promise<void> {
    const entity = this.toEntity(project);
    await this.repository.save(entity);
  }

  async findById(id: UniqueId): Promise<Project | null> {
    const entity = await this.repository.findOne({
      where: { id: id.value },
    });

    if (!entity) {
      return null;
    }

    return this.toDomain(entity);
  }

  async findByUserId(userId: UniqueId): Promise<Project[]> {
    const entities = await this.repository
      .createQueryBuilder('project')
      .where('project.owner_id = :userId', { userId: userId.value })
      .orWhere(':userId = ANY(project.team_member_ids)', { userId: userId.value })
      .orderBy('project.created_at', 'DESC')
      .getMany();

    return entities.map(entity => this.toDomain(entity));
  }

  async findAll(): Promise<Project[]> {
    const entities = await this.repository.find({
      order: { createdAt: 'DESC' },
    });

    return entities.map(entity => this.toDomain(entity));
  }

  async delete(id: UniqueId): Promise<void> {
    await this.repository.delete(id.value);
  }

  async countTotal(): Promise<number> {
    return this.repository.count();
  }

  private toEntity(project: Project): ProjectEntity {
    const entity = new ProjectEntity();
    entity.id = project.id.value;
    entity.name = project.name;
    entity.description = project.description;
    entity.ownerId = project.ownerId.value;
    entity.teamMemberIds = project.teamMemberIds.map(id => id.value);
    entity.createdAt = project.createdAt;
    entity.updatedAt = project.updatedAt;
    return entity;
  }

  private toDomain(entity: ProjectEntity): Project {
    return Project.reconstitute({
      id: UniqueId.fromString(entity.id),
      name: entity.name,
      description: entity.description,
      ownerId: UniqueId.fromString(entity.ownerId),
      teamMemberIds: entity.teamMemberIds?.map(id => UniqueId.fromString(id)) ?? [],
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    });
  }
}
