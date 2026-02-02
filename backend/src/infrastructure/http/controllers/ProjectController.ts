import { Router, Request, Response, NextFunction } from 'express';
import {
  CreateProjectUseCase,
  UpdateProjectUseCase,
  GetProjectByIdUseCase,
  GetAllProjectsUseCase,
  DeleteProjectUseCase,
  AddTeamMemberUseCase,
  GetDashboardMetricsUseCase,
} from '../../../application/use-cases';
import { WebSocketService, ProjectEventPayload } from '../../websocket';
import { Logger } from '../../logging';

export class ProjectController {
  private router: Router;

  constructor(
    private readonly createProjectUseCase: CreateProjectUseCase,
    private readonly updateProjectUseCase: UpdateProjectUseCase,
    private readonly getProjectByIdUseCase: GetProjectByIdUseCase,
    private readonly getAllProjectsUseCase: GetAllProjectsUseCase,
    private readonly deleteProjectUseCase: DeleteProjectUseCase,
    private readonly addTeamMemberUseCase: AddTeamMemberUseCase,
    private readonly getDashboardMetricsUseCase: GetDashboardMetricsUseCase,
    private readonly webSocketService: WebSocketService,
    private readonly logger: Logger,
  ) {
    this.router = Router();
    this.setupRoutes();
  }

  getRouter(): Router {
    return this.router;
  }

  private setupRoutes(): void {
    this.router.post('/', this.createProject.bind(this));
    this.router.get('/', this.getAllProjects.bind(this));
    this.router.get('/:id', this.getProjectById.bind(this));
    this.router.put('/:id', this.updateProject.bind(this));
    this.router.delete('/:id', this.deleteProject.bind(this));
    this.router.post('/:id/members', this.addTeamMember.bind(this));
  }

  private async createProject(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const project = await this.createProjectUseCase.execute(req.body);

      // Invalidar cache
      await this.getDashboardMetricsUseCase.invalidateCache();

      this.logger.info('Project created', { projectId: project.id });
      res.status(201).json({ success: true, data: project });
    } catch (error) {
      next(error);
    }
  }

  private async getAllProjects(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const projects = await this.getAllProjectsUseCase.execute();
      res.json({ success: true, data: projects });
    } catch (error) {
      next(error);
    }
  }

  private async getProjectById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const project = await this.getProjectByIdUseCase.execute(req.params.id);

      if (!project) {
        res.status(404).json({ success: false, error: 'Project not found' });
        return;
      }

      res.json({ success: true, data: project });
    } catch (error) {
      next(error);
    }
  }

  private async updateProject(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const project = await this.updateProjectUseCase.execute(req.params.id, req.body);

      // Emitir evento WebSocket
      const payload: ProjectEventPayload = {
        projectId: project.id,
        project,
        userId: req.body.userId || 'system',
        timestamp: new Date().toISOString(),
      };
      this.webSocketService.emitProjectUpdated(payload);

      this.logger.info('Project updated', { projectId: project.id });
      res.json({ success: true, data: project });
    } catch (error) {
      next(error);
    }
  }

  private async deleteProject(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await this.deleteProjectUseCase.execute(req.params.id);

      // Invalidar cache
      await this.getDashboardMetricsUseCase.invalidateCache();

      this.logger.info('Project deleted', { projectId: req.params.id });
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }

  private async addTeamMember(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { userId } = req.body;
      const project = await this.addTeamMemberUseCase.execute(req.params.id, userId);

      this.logger.info('Team member added', { projectId: project.id, userId });
      res.json({ success: true, data: project });
    } catch (error) {
      next(error);
    }
  }
}
