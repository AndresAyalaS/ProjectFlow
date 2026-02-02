import { Repository, DataSource } from 'typeorm';
import { ITaskRepository } from '../../../domain/repositories';
import { Task } from '../../../domain/entities';
import { UniqueId, TaskStatus, Priority, TaskStatusValue } from '../../../domain/value-objects';
import { TaskEntity } from '../entities';

export class PostgresTaskRepository implements ITaskRepository {
  private readonly repository: Repository<TaskEntity>;

  constructor(dataSource: DataSource) {
    this.repository = dataSource.getRepository(TaskEntity);
  }

  async save(task: Task): Promise<void> {
    const entity = this.toEntity(task);
    await this.repository.save(entity);
  }

  async findById(id: UniqueId): Promise<Task | null> {
    const entity = await this.repository.findOne({
      where: { id: id.value },
    });

    if (!entity) {
      return null;
    }

    return this.toDomain(entity);
  }

  async findByProjectId(projectId: UniqueId): Promise<Task[]> {
    const entities = await this.repository.find({
      where: { projectId: projectId.value },
      order: { createdAt: 'DESC' },
    });

    return entities.map(entity => this.toDomain(entity));
  }

  async findByAssigneeId(assigneeId: UniqueId): Promise<Task[]> {
    const entities = await this.repository.find({
      where: { assigneeId: assigneeId.value },
      order: { createdAt: 'DESC' },
    });

    return entities.map(entity => this.toDomain(entity));
  }

  async findByStatus(status: TaskStatus): Promise<Task[]> {
    const entities = await this.repository.find({
      where: { status: status.value },
      order: { createdAt: 'DESC' },
    });

    return entities.map(entity => this.toDomain(entity));
  }

  async findOverdueTasks(): Promise<Task[]> {
    const now = new Date();
    const entities = await this.repository
      .createQueryBuilder('task')
      .where('task.due_date < :now', { now })
      .andWhere('task.status != :done', { done: TaskStatusValue.DONE })
      .orderBy('task.due_date', 'ASC')
      .getMany();

    return entities.map(entity => this.toDomain(entity));
  }

  async findByProjectIdAndStatus(projectId: UniqueId, status: TaskStatus): Promise<Task[]> {
    const entities = await this.repository.find({
      where: {
        projectId: projectId.value,
        status: status.value,
      },
      order: { createdAt: 'DESC' },
    });

    return entities.map(entity => this.toDomain(entity));
  }

  async delete(id: UniqueId): Promise<void> {
    await this.repository.delete(id.value);
  }

  async countByStatus(): Promise<Map<string, number>> {
    const result = await this.repository
      .createQueryBuilder('task')
      .select('task.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('task.status')
      .getRawMany();

    const map = new Map<string, number>();
    
    // Inicializar todos los estados con 0
    Object.values(TaskStatusValue).forEach(status => {
      map.set(status, 0);
    });

    // Actualizar con los valores reales
    result.forEach(row => {
      map.set(row.status, parseInt(row.count, 10));
    });

    return map;
  }

  async countOverdue(): Promise<number> {
    const now = new Date();
    const count = await this.repository
      .createQueryBuilder('task')
      .where('task.due_date < :now', { now })
      .andWhere('task.status != :done', { done: TaskStatusValue.DONE })
      .getCount();

    return count;
  }

  async countTotal(): Promise<number> {
    return this.repository.count();
  }

  private toEntity(task: Task): TaskEntity {
    const entity = new TaskEntity();
    entity.id = task.id.value;
    entity.title = task.title;
    entity.description = task.description;
    entity.status = task.status.value;
    entity.priority = task.priority.value;
    entity.projectId = task.projectId.value;
    entity.assigneeId = task.assigneeId?.value;
    entity.dueDate = task.dueDate;
    entity.createdAt = task.createdAt;
    entity.updatedAt = task.updatedAt;
    return entity;
  }

  private toDomain(entity: TaskEntity): Task {
    return Task.reconstitute({
      id: UniqueId.fromString(entity.id),
      title: entity.title,
      description: entity.description,
      status: TaskStatus.create(entity.status),
      priority: Priority.create(entity.priority),
      projectId: UniqueId.fromString(entity.projectId),
      assigneeId: entity.assigneeId ? UniqueId.fromString(entity.assigneeId) : undefined,
      dueDate: entity.dueDate,
      createdAt: entity.createdAt,
      updatedAt: entity.updatedAt,
    });
  }
}
