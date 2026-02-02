export enum TaskStatusValue {
  TODO = 'TODO',
  IN_PROGRESS = 'IN_PROGRESS',
  IN_REVIEW = 'IN_REVIEW',
  DONE = 'DONE',
}

export class TaskStatus {
  private readonly _value: TaskStatusValue;

  private constructor(value: TaskStatusValue) {
    this._value = value;
  }

  static create(value: string): TaskStatus {
    const status = TaskStatusValue[value as keyof typeof TaskStatusValue];
    if (!status) {
      throw new Error(`Invalid task status: ${value}. Valid values are: ${Object.values(TaskStatusValue).join(', ')}`);
    }
    return new TaskStatus(status);
  }

  static todo(): TaskStatus {
    return new TaskStatus(TaskStatusValue.TODO);
  }

  static inProgress(): TaskStatus {
    return new TaskStatus(TaskStatusValue.IN_PROGRESS);
  }

  static inReview(): TaskStatus {
    return new TaskStatus(TaskStatusValue.IN_REVIEW);
  }

  static done(): TaskStatus {
    return new TaskStatus(TaskStatusValue.DONE);
  }

  get value(): TaskStatusValue {
    return this._value;
  }

  canTransitionTo(newStatus: TaskStatus): boolean {
    const transitions: Record<TaskStatusValue, TaskStatusValue[]> = {
      [TaskStatusValue.TODO]: [TaskStatusValue.IN_PROGRESS],
      [TaskStatusValue.IN_PROGRESS]: [TaskStatusValue.TODO, TaskStatusValue.IN_REVIEW],
      [TaskStatusValue.IN_REVIEW]: [TaskStatusValue.IN_PROGRESS, TaskStatusValue.DONE],
      [TaskStatusValue.DONE]: [TaskStatusValue.IN_REVIEW],
    };

    return transitions[this._value].includes(newStatus.value);
  }

  equals(other: TaskStatus): boolean {
    return this._value === other._value;
  }

  toString(): string {
    return this._value;
  }
}
