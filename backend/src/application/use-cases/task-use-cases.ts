import { ITaskRepository } from '../../domain/repositories';
import { IProjectRepository } from '../../domain/repositories';
import { Task } from '../../domain/entities';
import { UniqueId, TaskStatus, Priority } from '../../domain/value-objects';
import { CreateTaskDTO, UpdateTaskDTO, TaskResponseDTO } from '../dtos';

export class CreateTaskUseCase {
  constructor(
    private readonly taskRepository: ITaskRepository,
    private readonly projectRepository: IProjectRepository,
  ) {}

  async execute(dto: CreateTaskDTO): Promise<TaskResponseDTO> {
    // Verificar que el proyecto existe
    const projectId = UniqueId.fromString(dto.projectId);
    const project = await this.projectRepository.findById(projectId);
    
    if (!project) {
      throw new Error(`Project with id ${dto.projectId} not found`);
    }

    // Crear la tarea
    const task = Task.create({
      title: dto.title,
      description: dto.description,
      projectId,
      assigneeId: dto.assigneeId ? UniqueId.fromString(dto.assigneeId) : undefined,
      priority: dto.priority ? Priority.create(dto.priority) : undefined,
      dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
    });

    await this.taskRepository.save(task);

    return task.toJSON();
  }
}

export class UpdateTaskUseCase {
  constructor(private readonly taskRepository: ITaskRepository) {}

  async execute(taskId: string, dto: UpdateTaskDTO): Promise<TaskResponseDTO> {
    const id = UniqueId.fromString(taskId);
    const task = await this.taskRepository.findById(id);

    if (!task) {
      throw new Error(`Task with id ${taskId} not found`);
    }

    // Aplicar actualizaciones
    if (dto.title !== undefined) {
      task.updateTitle(dto.title);
    }
    if (dto.description !== undefined) {
      task.updateDescription(dto.description);
    }
    if (dto.status !== undefined) {
      task.changeStatus(TaskStatus.create(dto.status));
    }
    if (dto.priority !== undefined) {
      task.changePriority(Priority.create(dto.priority));
    }
    if (dto.assigneeId !== undefined) {
      if (dto.assigneeId === null) {
        task.unassign();
      } else {
        task.assignTo(UniqueId.fromString(dto.assigneeId));
      }
    }
    if (dto.dueDate !== undefined) {
      if (dto.dueDate !== null) {
        task.setDueDate(new Date(dto.dueDate));
      }
    }

    await this.taskRepository.save(task);

    return task.toJSON();
  }
}

export class GetTaskByIdUseCase {
  constructor(private readonly taskRepository: ITaskRepository) {}

  async execute(taskId: string): Promise<TaskResponseDTO | null> {
    const id = UniqueId.fromString(taskId);
    const task = await this.taskRepository.findById(id);

    if (!task) {
      return null;
    }

    return task.toJSON();
  }
}

export class GetTasksByProjectUseCase {
  constructor(private readonly taskRepository: ITaskRepository) {}

  async execute(projectId: string): Promise<TaskResponseDTO[]> {
    const id = UniqueId.fromString(projectId);
    const tasks = await this.taskRepository.findByProjectId(id);

    return tasks.map(task => task.toJSON());
  }
}

export class DeleteTaskUseCase {
  constructor(private readonly taskRepository: ITaskRepository) {}

  async execute(taskId: string): Promise<void> {
    const id = UniqueId.fromString(taskId);
    const task = await this.taskRepository.findById(id);

    if (!task) {
      throw new Error(`Task with id ${taskId} not found`);
    }

    await this.taskRepository.delete(id);
  }
}

export class ChangeTaskStatusUseCase {
  constructor(private readonly taskRepository: ITaskRepository) {}

  async execute(taskId: string, newStatus: string): Promise<TaskResponseDTO> {
    const id = UniqueId.fromString(taskId);
    const task = await this.taskRepository.findById(id);

    if (!task) {
      throw new Error(`Task with id ${taskId} not found`);
    }

    const status = TaskStatus.create(newStatus);
    task.changeStatus(status);

    await this.taskRepository.save(task);

    return task.toJSON();
  }
}
