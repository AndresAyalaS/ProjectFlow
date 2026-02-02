import { Task } from '../entities/Task';
import { UniqueId, TaskStatus } from '../value-objects';

export interface ITaskRepository {
  save(task: Task): Promise<void>;
  findById(id: UniqueId): Promise<Task | null>;
  findByProjectId(projectId: UniqueId): Promise<Task[]>;
  findByAssigneeId(assigneeId: UniqueId): Promise<Task[]>;
  findByStatus(status: TaskStatus): Promise<Task[]>;
  findOverdueTasks(): Promise<Task[]>;
  findByProjectIdAndStatus(projectId: UniqueId, status: TaskStatus): Promise<Task[]>;
  delete(id: UniqueId): Promise<void>;
  countByStatus(): Promise<Map<string, number>>;
  countOverdue(): Promise<number>;
  countTotal(): Promise<number>;
}
