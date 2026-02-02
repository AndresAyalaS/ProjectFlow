export enum PriorityValue {
  LOW = 'LOW',
  MEDIUM = 'MEDIUM',
  HIGH = 'HIGH',
  URGENT = 'URGENT',
}

export class Priority {
  private readonly _value: PriorityValue;

  private constructor(value: PriorityValue) {
    this._value = value;
  }

  static create(value: string): Priority {
    const priority = PriorityValue[value as keyof typeof PriorityValue];
    if (!priority) {
      throw new Error(`Invalid priority: ${value}. Valid values are: ${Object.values(PriorityValue).join(', ')}`);
    }
    return new Priority(priority);
  }

  static low(): Priority {
    return new Priority(PriorityValue.LOW);
  }

  static medium(): Priority {
    return new Priority(PriorityValue.MEDIUM);
  }

  static high(): Priority {
    return new Priority(PriorityValue.HIGH);
  }

  static urgent(): Priority {
    return new Priority(PriorityValue.URGENT);
  }

  get value(): PriorityValue {
    return this._value;
  }

  get weight(): number {
    const weights: Record<PriorityValue, number> = {
      [PriorityValue.LOW]: 1,
      [PriorityValue.MEDIUM]: 2,
      [PriorityValue.HIGH]: 3,
      [PriorityValue.URGENT]: 4,
    };
    return weights[this._value];
  }

  equals(other: Priority): boolean {
    return this._value === other._value;
  }

  toString(): string {
    return this._value;
  }
}
