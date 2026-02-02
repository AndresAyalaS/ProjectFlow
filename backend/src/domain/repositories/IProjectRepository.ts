import { Project } from '../entities/Project';
import { UniqueId } from '../value-objects';

export interface IProjectRepository {
  save(project: Project): Promise<void>;
  findById(id: UniqueId): Promise<Project | null>;
  findByUserId(userId: UniqueId): Promise<Project[]>;
  findAll(): Promise<Project[]>;
  delete(id: UniqueId): Promise<void>;
  countTotal(): Promise<number>;
}
