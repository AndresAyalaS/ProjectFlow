import { UniqueId } from '../value-objects';
import { Task } from './Task';

export interface ProjectProps {
  id?: UniqueId;
  name: string;
  description?: string;
  ownerId: UniqueId;
  teamMemberIds?: UniqueId[];
  createdAt?: Date;
  updatedAt?: Date;
}

export class Project {
  private readonly _id: UniqueId;
  private _name: string;
  private _description: string;
  private _ownerId: UniqueId;
  private _teamMemberIds: UniqueId[];
  private readonly _createdAt: Date;
  private _updatedAt: Date;

  private constructor(props: ProjectProps) {
    this._id = props.id ?? UniqueId.create();
    this._name = props.name;
    this._description = props.description ?? '';
    this._ownerId = props.ownerId;
    this._teamMemberIds = props.teamMemberIds ?? [];
    this._createdAt = props.createdAt ?? new Date();
    this._updatedAt = props.updatedAt ?? new Date();
  }

  static create(props: ProjectProps): Project {
    if (!props.name || props.name.trim().length === 0) {
      throw new Error('Project name is required');
    }
    if (props.name.length > 100) {
      throw new Error('Project name cannot exceed 100 characters');
    }
    return new Project(props);
  }

  static reconstitute(props: Required<Omit<ProjectProps, 'description' | 'teamMemberIds'>> & Pick<ProjectProps, 'description' | 'teamMemberIds'>): Project {
    return new Project(props);
  }

  // Getters
  get id(): UniqueId { return this._id; }
  get name(): string { return this._name; }
  get description(): string { return this._description; }
  get ownerId(): UniqueId { return this._ownerId; }
  get teamMemberIds(): UniqueId[] { return [...this._teamMemberIds]; }
  get createdAt(): Date { return this._createdAt; }
  get updatedAt(): Date { return this._updatedAt; }

  updateName(name: string): void {
    if (!name || name.trim().length === 0) {
      throw new Error('Project name is required');
    }
    if (name.length > 100) {
      throw new Error('Project name cannot exceed 100 characters');
    }
    this._name = name;
    this._updatedAt = new Date();
  }

  updateDescription(description: string): void {
    this._description = description;
    this._updatedAt = new Date();
  }

  changeOwner(newOwnerId: UniqueId): void {
    this._ownerId = newOwnerId;
    this._updatedAt = new Date();
  }

  addTeamMember(userId: UniqueId): void {
    const exists = this._teamMemberIds.some(id => id.equals(userId));
    if (exists) {
      throw new Error('User is already a team member');
    }
    if (userId.equals(this._ownerId)) {
      throw new Error('Owner is automatically part of the team');
    }
    this._teamMemberIds.push(userId);
    this._updatedAt = new Date();
  }

  removeTeamMember(userId: UniqueId): void {
    const index = this._teamMemberIds.findIndex(id => id.equals(userId));
    if (index === -1) {
      throw new Error('User is not a team member');
    }
    this._teamMemberIds.splice(index, 1);
    this._updatedAt = new Date();
  }

  hasAccess(userId: UniqueId): boolean {
    if (userId.equals(this._ownerId)) return true;
    return this._teamMemberIds.some(id => id.equals(userId));
  }

  createTask(title: string, description?: string, assigneeId?: UniqueId): Task {
    // Validar que el asignado tenga acceso al proyecto
    if (assigneeId && !this.hasAccess(assigneeId)) {
      throw new Error('Cannot assign task to user without project access');
    }
    
    return Task.create({
      title,
      description,
      projectId: this._id,
      assigneeId,
    });
  }

  toJSON() {
    return {
      id: this._id.value,
      name: this._name,
      description: this._description,
      ownerId: this._ownerId.value,
      teamMemberIds: this._teamMemberIds.map(id => id.value),
      createdAt: this._createdAt.toISOString(),
      updatedAt: this._updatedAt.toISOString(),
    };
  }
}
