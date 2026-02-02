import { IProjectRepository } from '../../domain/repositories';
import { Project } from '../../domain/entities';
import { UniqueId } from '../../domain/value-objects';
import { CreateProjectDTO, UpdateProjectDTO, ProjectResponseDTO } from '../dtos';

export class CreateProjectUseCase {
  constructor(private readonly projectRepository: IProjectRepository) {}

  async execute(dto: CreateProjectDTO): Promise<ProjectResponseDTO> {
    const project = Project.create({
      name: dto.name,
      description: dto.description,
      ownerId: UniqueId.fromString(dto.ownerId),
    });

    await this.projectRepository.save(project);

    return project.toJSON();
  }
}

export class UpdateProjectUseCase {
  constructor(private readonly projectRepository: IProjectRepository) {}

  async execute(projectId: string, dto: UpdateProjectDTO): Promise<ProjectResponseDTO> {
    const id = UniqueId.fromString(projectId);
    const project = await this.projectRepository.findById(id);

    if (!project) {
      throw new Error(`Project with id ${projectId} not found`);
    }

    if (dto.name !== undefined) {
      project.updateName(dto.name);
    }
    if (dto.description !== undefined) {
      project.updateDescription(dto.description);
    }
    if (dto.ownerId !== undefined) {
      project.changeOwner(UniqueId.fromString(dto.ownerId));
    }

    await this.projectRepository.save(project);

    return project.toJSON();
  }
}

export class GetProjectByIdUseCase {
  constructor(private readonly projectRepository: IProjectRepository) {}

  async execute(projectId: string): Promise<ProjectResponseDTO | null> {
    const id = UniqueId.fromString(projectId);
    const project = await this.projectRepository.findById(id);

    if (!project) {
      return null;
    }

    return project.toJSON();
  }
}

export class GetAllProjectsUseCase {
  constructor(private readonly projectRepository: IProjectRepository) {}

  async execute(): Promise<ProjectResponseDTO[]> {
    const projects = await this.projectRepository.findAll();
    return projects.map(project => project.toJSON());
  }
}

export class DeleteProjectUseCase {
  constructor(private readonly projectRepository: IProjectRepository) {}

  async execute(projectId: string): Promise<void> {
    const id = UniqueId.fromString(projectId);
    const project = await this.projectRepository.findById(id);

    if (!project) {
      throw new Error(`Project with id ${projectId} not found`);
    }

    await this.projectRepository.delete(id);
  }
}

export class AddTeamMemberUseCase {
  constructor(private readonly projectRepository: IProjectRepository) {}

  async execute(projectId: string, userId: string): Promise<ProjectResponseDTO> {
    const id = UniqueId.fromString(projectId);
    const project = await this.projectRepository.findById(id);

    if (!project) {
      throw new Error(`Project with id ${projectId} not found`);
    }

    project.addTeamMember(UniqueId.fromString(userId));
    await this.projectRepository.save(project);

    return project.toJSON();
  }
}
