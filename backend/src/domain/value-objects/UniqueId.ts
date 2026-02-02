import { v4 as uuidv4 } from 'uuid';

export class UniqueId {
  private readonly _value: string;

  private constructor(value: string) {
    this._value = value;
  }

  static create(): UniqueId {
    return new UniqueId(uuidv4());
  }

  static fromString(value: string): UniqueId {
    if (!value || value.trim().length === 0) {
      throw new Error('UniqueId cannot be empty');
    }
    return new UniqueId(value);
  }

  get value(): string {
    return this._value;
  }

  equals(other: UniqueId): boolean {
    return this._value === other._value;
  }

  toString(): string {
    return this._value;
  }
}
