import { Router, Request, Response, NextFunction } from 'express';
import {
  CreateTaskUseCase,
  UpdateTaskUseCase,
  GetTaskByIdUseCase,
  GetTasksByProjectUseCase,
  DeleteTaskUseCase,
  ChangeTaskStatusUseCase,
  GetDashboardMetricsUseCase,
} from '../../../application/use-cases';
import { WebSocketService, TaskEventPayload } from '../../websocket';
import { Logger } from '../../logging';

export class TaskController {
  private router: Router;

  constructor(
    private readonly createTaskUseCase: CreateTaskUseCase,
    private readonly updateTaskUseCase: UpdateTaskUseCase,
    private readonly getTaskByIdUseCase: GetTaskByIdUseCase,
    private readonly getTasksByProjectUseCase: GetTasksByProjectUseCase,
    private readonly deleteTaskUseCase: DeleteTaskUseCase,
    private readonly changeTaskStatusUseCase: ChangeTaskStatusUseCase,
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
    // CRUD de Tareas
    this.router.post('/', this.createTask.bind(this));
    this.router.get('/:id', this.getTaskById.bind(this));
    this.router.get('/project/:projectId', this.getTasksByProject.bind(this));
    this.router.put('/:id', this.updateTask.bind(this));
    this.router.patch('/:id/status', this.changeTaskStatus.bind(this));
    this.router.delete('/:id', this.deleteTask.bind(this));
  }

  private async createTask(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const task = await this.createTaskUseCase.execute(req.body);

      // Emitir evento WebSocket para actualización en tiempo real
      const payload: TaskEventPayload = {
        taskId: task.id,
        projectId: task.projectId,
        task,
        userId: req.body.userId || 'system',
        timestamp: new Date().toISOString(),
      };
      this.webSocketService.emitTaskCreated(payload);

      // Invalidar cache de métricas
      await this.getDashboardMetricsUseCase.invalidateCache();

      this.logger.info('Task created', { taskId: task.id });
      res.status(201).json({ success: true, data: task });
    } catch (error) {
      next(error);
    }
  }

  private async getTaskById(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const task = await this.getTaskByIdUseCase.execute(req.params.id);

      if (!task) {
        res.status(404).json({ success: false, error: 'Task not found' });
        return;
      }

      res.json({ success: true, data: task });
    } catch (error) {
      next(error);
    }
  }

  private async getTasksByProject(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const tasks = await this.getTasksByProjectUseCase.execute(req.params.projectId);
      res.json({ success: true, data: tasks });
    } catch (error) {
      next(error);
    }
  }

  private async updateTask(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const task = await this.updateTaskUseCase.execute(req.params.id, req.body);

      // Emitir evento WebSocket
      const payload: TaskEventPayload = {
        taskId: task.id,
        projectId: task.projectId,
        task,
        userId: req.body.userId || 'system',
        timestamp: new Date().toISOString(),
      };
      this.webSocketService.emitTaskUpdated(payload);

      // Invalidar cache
      await this.getDashboardMetricsUseCase.invalidateCache();

      this.logger.info('Task updated', { taskId: task.id });
      res.json({ success: true, data: task });
    } catch (error) {
      next(error);
    }
  }

  private async changeTaskStatus(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      const { status, previousStatus } = req.body;
      const task = await this.changeTaskStatusUseCase.execute(req.params.id, status);

      // Emitir evento específico de cambio de estado
      const payload: TaskEventPayload = {
        taskId: task.id,
        projectId: task.projectId,
        task,
        previousStatus,
        newStatus: status,
        userId: req.body.userId || 'system',
        timestamp: new Date().toISOString(),
      };
      this.webSocketService.emitTaskStatusChanged(payload);

      // Invalidar cache
      await this.getDashboardMetricsUseCase.invalidateCache();

      this.logger.info('Task status changed', {
        taskId: task.id,
        from: previousStatus,
        to: status,
      });
      res.json({ success: true, data: task });
    } catch (error) {
      next(error);
    }
  }

  private async deleteTask(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      // Obtener la tarea antes de eliminar para el evento
      const existingTask = await this.getTaskByIdUseCase.execute(req.params.id);
      
      if (!existingTask) {
        res.status(404).json({ success: false, error: 'Task not found' });
        return;
      }

      await this.deleteTaskUseCase.execute(req.params.id);

      // Emitir evento WebSocket
      const payload: TaskEventPayload = {
        taskId: req.params.id,
        projectId: existingTask.projectId,
        task: existingTask,
        userId: req.body.userId || 'system',
        timestamp: new Date().toISOString(),
      };
      this.webSocketService.emitTaskDeleted(payload);

      // Invalidar cache
      await this.getDashboardMetricsUseCase.invalidateCache();

      this.logger.info('Task deleted', { taskId: req.params.id });
      res.status(204).send();
    } catch (error) {
      next(error);
    }
  }
}
