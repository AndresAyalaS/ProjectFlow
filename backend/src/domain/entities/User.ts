import { UniqueId } from '../value-objects';

export interface UserProps {
  id?: UniqueId;
  email: string;
  name: string;
  avatarUrl?: string;
  createdAt?: Date;
  updatedAt?: Date;
}

export class User {
  private readonly _id: UniqueId;
  private _email: string;
  private _name: string;
  private _avatarUrl?: string;
  private readonly _createdAt: Date;
  private _updatedAt: Date;

  private constructor(props: UserProps) {
    this._id = props.id ?? UniqueId.create();
    this._email = props.email;
    this._name = props.name;
    this._avatarUrl = props.avatarUrl;
    this._createdAt = props.createdAt ?? new Date();
    this._updatedAt = props.updatedAt ?? new Date();
  }

  static create(props: UserProps): User {
    if (!props.email || !this.isValidEmail(props.email)) {
      throw new Error('Valid email is required');
    }
    if (!props.name || props.name.trim().length === 0) {
      throw new Error('User name is required');
    }
    return new User(props);
  }

  static reconstitute(props: Required<Omit<UserProps, 'avatarUrl'>> & Pick<UserProps, 'avatarUrl'>): User {
    return new User(props);
  }

  private static isValidEmail(email: string): boolean {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
  }

  // Getters
  get id(): UniqueId { return this._id; }
  get email(): string { return this._email; }
  get name(): string { return this._name; }
  get avatarUrl(): string | undefined { return this._avatarUrl; }
  get createdAt(): Date { return this._createdAt; }
  get updatedAt(): Date { return this._updatedAt; }

  updateName(name: string): void {
    if (!name || name.trim().length === 0) {
      throw new Error('User name is required');
    }
    this._name = name;
    this._updatedAt = new Date();
  }

  updateAvatar(avatarUrl: string): void {
    this._avatarUrl = avatarUrl;
    this._updatedAt = new Date();
  }

  toJSON(): Record<string, unknown> {
    return {
      id: this._id.value,
      email: this._email,
      name: this._name,
      avatarUrl: this._avatarUrl ?? null,
      createdAt: this._createdAt.toISOString(),
      updatedAt: this._updatedAt.toISOString(),
    };
  }
}
