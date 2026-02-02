import 'reflect-metadata';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import compression from 'compression';
import rateLimit from 'express-rate-limit';
import http from 'http';
import dotenv from 'dotenv';

// Cargar variables de entorno
dotenv.config();

// Infraestructura
import { createDataSource } from './infrastructure/database/data-source';
import { RedisCacheService } from './infrastructure/cache';
import { WebSocketService } from './infrastructure/websocket';
import { Logger } from './infrastructure/logging';
import { errorHandler, requestLogger } from './infrastructure/http/middleware';

// Repositorios
import {
  PostgresTaskRepository,
  PostgresProjectRepository,
  PostgresUserRepository,
} from './infrastructure/database/repositories';

// Use Cases
import {
  CreateTaskUseCase,
  UpdateTaskUseCase,
  GetTaskByIdUseCase,
  GetTasksByProjectUseCase,
  DeleteTaskUseCase,
  ChangeTaskStatusUseCase,
  CreateProjectUseCase,
  UpdateProjectUseCase,
  GetProjectByIdUseCase,
  GetAllProjectsUseCase,
  DeleteProjectUseCase,
  AddTeamMemberUseCase,
  GetDashboardMetricsUseCase,
} from './application/use-cases';

// Controllers
import {
  TaskController,
  ProjectController,
  DashboardController,
} from './infrastructure/http/controllers';

class App {
  private app: express.Application;
  private server: http.Server;
  private logger: Logger;
  private webSocketService!: WebSocketService;
  private cacheService!: RedisCacheService;
  private userRepository!: PostgresUserRepository;

  constructor() {
    this.app = express();
    this.server = http.createServer(this.app);
    this.logger = new Logger('projectflow-api');
  }

  async initialize(): Promise<void> {
    try {
      // 1. Conectar a la base de datos
      this.logger.info('Connecting to database...');
      const dataSource = createDataSource();
      await dataSource.initialize();
      this.logger.info('Database connected');

      // 2. Inicializar Redis
      this.logger.info('Connecting to Redis...');
      const redisUrl = `redis://${process.env.REDIS_HOST || 'localhost'}:${process.env.REDIS_PORT || '6379'}`;
      this.cacheService = new RedisCacheService(redisUrl, this.logger);
      this.logger.info('Redis connected');

      // 3. Inicializar WebSocket
      this.logger.info('Initializing WebSocket...');
      this.webSocketService = new WebSocketService(
        this.server,
        this.logger,
        process.env.WS_CORS_ORIGIN || 'http://localhost:4200',
      );
      this.logger.info('WebSocket initialized');

      // 4. Configurar middleware
      this.setupMiddleware();

      // 5. Crear repositorios
      const taskRepository = new PostgresTaskRepository(dataSource);
      const projectRepository = new PostgresProjectRepository(dataSource);
      this.userRepository = new PostgresUserRepository(dataSource);

      // 6. Crear use cases
      const getDashboardMetricsUseCase = new GetDashboardMetricsUseCase(
        projectRepository,
        taskRepository,
        this.userRepository,
        this.cacheService,
      );

      const createTaskUseCase = new CreateTaskUseCase(taskRepository, projectRepository);
      const updateTaskUseCase = new UpdateTaskUseCase(taskRepository);
      const getTaskByIdUseCase = new GetTaskByIdUseCase(taskRepository);
      const getTasksByProjectUseCase = new GetTasksByProjectUseCase(taskRepository);
      const deleteTaskUseCase = new DeleteTaskUseCase(taskRepository);
      const changeTaskStatusUseCase = new ChangeTaskStatusUseCase(taskRepository);

      const createProjectUseCase = new CreateProjectUseCase(projectRepository);
      const updateProjectUseCase = new UpdateProjectUseCase(projectRepository);
      const getProjectByIdUseCase = new GetProjectByIdUseCase(projectRepository);
      const getAllProjectsUseCase = new GetAllProjectsUseCase(projectRepository);
      const deleteProjectUseCase = new DeleteProjectUseCase(projectRepository);
      const addTeamMemberUseCase = new AddTeamMemberUseCase(projectRepository);

      // 7. Crear controllers
      const taskController = new TaskController(
        createTaskUseCase,
        updateTaskUseCase,
        getTaskByIdUseCase,
        getTasksByProjectUseCase,
        deleteTaskUseCase,
        changeTaskStatusUseCase,
        getDashboardMetricsUseCase,
        this.webSocketService,
        this.logger,
      );

      const projectController = new ProjectController(
        createProjectUseCase,
        updateProjectUseCase,
        getProjectByIdUseCase,
        getAllProjectsUseCase,
        deleteProjectUseCase,
        addTeamMemberUseCase,
        getDashboardMetricsUseCase,
        this.webSocketService,
        this.logger,
      );

      const dashboardController = new DashboardController(
        getDashboardMetricsUseCase,
        this.logger,
      );

      // 8. Configurar rutas
      this.setupRoutes(taskController, projectController, dashboardController);

      // 9. Configurar manejador de errores
      this.app.use(errorHandler(this.logger));

      this.logger.info('Application initialized successfully');
    } catch (error) {
      this.logger.error('Failed to initialize application', { error });
      throw error;
    }
  }

  private setupMiddleware(): void {
    // Seguridad
    this.app.use(helmet());
    
    // CORS
    this.app.use(cors({
      origin: process.env.WS_CORS_ORIGIN || 'http://localhost:4200',
      credentials: true,
    }));

    // Compresión
    this.app.use(compression());

    // Rate limiting
    this.app.use(rateLimit({
      windowMs: parseInt(process.env.RATE_LIMIT_WINDOW_MS || '60000', 10),
      max: parseInt(process.env.RATE_LIMIT_MAX_REQUESTS || '100', 10),
      message: { success: false, error: 'Too many requests, please try again later' },
    }));

    // Body parsing
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true }));

    // Logging
    this.app.use(requestLogger(this.logger));
  }

  private setupRoutes(
    taskController: TaskController,
    projectController: ProjectController,
    dashboardController: DashboardController,
  ): void {
    // Health check
    this.app.get('/health', async (req, res) => {
      const redisHealthy = await this.cacheService.healthCheck();
      res.json({
        status: 'ok',
        timestamp: new Date().toISOString(),
        services: {
          redis: redisHealthy ? 'healthy' : 'unhealthy',
        },
      });
    });

    // API v1
    const apiRouter = express.Router();
    apiRouter.use('/tasks', taskController.getRouter());
    apiRouter.use('/projects', projectController.getRouter());
    apiRouter.use('/dashboard', dashboardController.getRouter());

    // Simple users endpoint
    apiRouter.get('/users', async (req, res) => {
      try {
        const users = await this.userRepository.findAll();
        const usersDto = users.map(u => ({
          id: u.id.value,
          name: u.name,
          email: u.email,
        }));
        res.json({ success: true, data: usersDto });
      } catch (error: any) {
        res.status(500).json({ success: false, error: error.message });
      }
    });

    this.app.use('/api/v1', apiRouter);

    // 404 handler
    this.app.use((req, res) => {
      res.status(404).json({ success: false, error: 'Endpoint not found' });
    });
  }

  async start(): Promise<void> {
    const port = parseInt(process.env.PORT || '3000', 10);
    const host = process.env.HOST || '0.0.0.0';

    this.server.listen(port, host, () => {
      this.logger.info(`Server running at http://${host}:${port}`);
      this.logger.info(`WebSocket server ready for connections`);
    });
  }

  async shutdown(): Promise<void> {
    this.logger.info('Shutting down application...');
    
    await this.webSocketService?.close();
    await this.cacheService?.disconnect();
    
    this.server.close();
    this.logger.info('Application shutdown complete');
  }
}

// Bootstrap
const app = new App();

app.initialize()
  .then(() => app.start())
  .catch((error) => {
    console.error('Failed to start application:', error);
    process.exit(1);
  });

// Graceful shutdown
process.on('SIGTERM', async () => {
  await app.shutdown();
  process.exit(0);
});

process.on('SIGINT', async () => {
  await app.shutdown();
  process.exit(0);
});
