import { UniqueId, TaskStatus, Priority, TaskStatusValue } from '../value-objects';

export interface TaskProps {
  id?: UniqueId;
  title: string;
  description?: string;
  status?: TaskStatus;
  priority?: Priority;
  projectId: UniqueId;
  assigneeId?: UniqueId;
  dueDate?: Date;
  createdAt?: Date;
  updatedAt?: Date;
}

export class Task {
  private readonly _id: UniqueId;
  private _title: string;
  private _description: string;
  private _status: TaskStatus;
  private _priority: Priority;
  private readonly _projectId: UniqueId;
  private _assigneeId?: UniqueId;
  private _dueDate?: Date;
  private readonly _createdAt: Date;
  private _updatedAt: Date;

  private constructor(props: TaskProps) {
    this._id = props.id ?? UniqueId.create();
    this._title = props.title;
    this._description = props.description ?? '';
    this._status = props.status ?? TaskStatus.todo();
    this._priority = props.priority ?? Priority.medium();
    this._projectId = props.projectId;
    this._assigneeId = props.assigneeId;
    this._dueDate = props.dueDate;
    this._createdAt = props.createdAt ?? new Date();
    this._updatedAt = props.updatedAt ?? new Date();
  }

  static create(props: TaskProps): Task {
    if (!props.title || props.title.trim().length === 0) {
      throw new Error('Task title is required');
    }
    if (props.title.length > 200) {
      throw new Error('Task title cannot exceed 200 characters');
    }
    return new Task(props);
  }

  static reconstitute(props: Required<Omit<TaskProps, 'description' | 'assigneeId' | 'dueDate'>> & Pick<TaskProps, 'description' | 'assigneeId' | 'dueDate'>): Task {
    return new Task(props);
  }

  // Getters
  get id(): UniqueId { return this._id; }
  get title(): string { return this._title; }
  get description(): string { return this._description; }
  get status(): TaskStatus { return this._status; }
  get priority(): Priority { return this._priority; }
  get projectId(): UniqueId { return this._projectId; }
  get assigneeId(): UniqueId | undefined { return this._assigneeId; }
  get dueDate(): Date | undefined { return this._dueDate; }
  get createdAt(): Date { return this._createdAt; }
  get updatedAt(): Date { return this._updatedAt; }

  get isOverdue(): boolean {
    if (!this._dueDate) return false;
    if (this._status.value === TaskStatusValue.DONE) return false;
    return new Date() > this._dueDate;
  }

  updateTitle(title: string): void {
    if (!title || title.trim().length === 0) {
      throw new Error('Task title is required');
    }
    if (title.length > 200) {
      throw new Error('Task title cannot exceed 200 characters');
    }
    this._title = title;
    this._updatedAt = new Date();
  }

  updateDescription(description: string): void {
    this._description = description;
    this._updatedAt = new Date();
  }

  changeStatus(newStatus: TaskStatus): void {
    // Permitir cualquier transición para flexibilidad del kanban
    // La regla de negocio canTransitionTo es informativa
    this._status = newStatus;
    this._updatedAt = new Date();
  }

  changePriority(priority: Priority): void {
    this._priority = priority;
    this._updatedAt = new Date();
  }

  assignTo(userId: UniqueId): void {
    this._assigneeId = userId;
    this._updatedAt = new Date();
  }

  unassign(): void {
    this._assigneeId = undefined;
    this._updatedAt = new Date();
  }

  setDueDate(dueDate: Date): void {
    this._dueDate = dueDate;
    this._updatedAt = new Date();
  }

  toJSON() {
    return {
      id: this._id.value,
      title: this._title,
      description: this._description,
      status: this._status.value,
      priority: this._priority.value,
      projectId: this._projectId.value,
      assigneeId: this._assigneeId?.value ?? null,
      dueDate: this._dueDate?.toISOString() ?? null,
      isOverdue: this.isOverdue,
      createdAt: this._createdAt.toISOString(),
      updatedAt: this._updatedAt.toISOString(),
    };
  }
}
