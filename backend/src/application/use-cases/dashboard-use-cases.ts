import { IProjectRepository, ITaskRepository, IUserRepository } from '../../domain/repositories';
import { DashboardMetricsDTO } from '../dtos';
import { TaskStatusValue } from '../../domain/value-objects';

export interface ICacheService {
  get<T>(key: string): Promise<T | null>;
  set<T>(key: string, value: T, ttlSeconds: number): Promise<void>;
  delete(key: string): Promise<void>;
  invalidatePattern(pattern: string): Promise<void>;
}

// Métricas del dashboard con caché Redis
export class GetDashboardMetricsUseCase {
  private static readonly CACHE_KEY = 'dashboard:metrics';
  private static readonly CACHE_TTL_SECONDS = 30;

  constructor(
    private readonly projectRepository: IProjectRepository,
    private readonly taskRepository: ITaskRepository,
    private readonly userRepository: IUserRepository,
    private readonly cacheService: ICacheService,
  ) {}

  async execute(): Promise<DashboardMetricsDTO> {
    // 1. Intentar obtener de caché
    const cached = await this.cacheService.get<DashboardMetricsDTO>(
      GetDashboardMetricsUseCase.CACHE_KEY
    );

    if (cached) {
      return cached;
    }

    // 2. Calcular métricas desde BD (solo si cache miss)
    const metrics = await this.calculateMetrics();

    // 3. Guardar en caché
    await this.cacheService.set(
      GetDashboardMetricsUseCase.CACHE_KEY,
      metrics,
      GetDashboardMetricsUseCase.CACHE_TTL_SECONDS
    );

    return metrics;
  }

  private async calculateMetrics(): Promise<DashboardMetricsDTO> {
    const now = new Date();
    const cacheExpiresAt = new Date(now.getTime() + GetDashboardMetricsUseCase.CACHE_TTL_SECONDS * 1000);

    // Ejecutar queries en paralelo para optimizar tiempo
    const [
      totalProjects,
      totalTasks,
      tasksByStatus,
      overdueTasks,
    ] = await Promise.all([
      this.projectRepository.countTotal(),
      this.taskRepository.countTotal(),
      this.taskRepository.countByStatus(),
      this.taskRepository.countOverdue(),
    ]);

    // Convertir Map a objeto
    const statusCounts = {
      TODO: tasksByStatus.get(TaskStatusValue.TODO) ?? 0,
      IN_PROGRESS: tasksByStatus.get(TaskStatusValue.IN_PROGRESS) ?? 0,
      IN_REVIEW: tasksByStatus.get(TaskStatusValue.IN_REVIEW) ?? 0,
      DONE: tasksByStatus.get(TaskStatusValue.DONE) ?? 0,
    };

    // Calcular productividad (simplificado para el ejemplo)
    const completedThisWeek = statusCounts.DONE; // En producción, filtrar por fecha
    const completedThisMonth = statusCounts.DONE;

    return {
      totalProjects,
      totalTasks,
      tasksByStatus: statusCounts,
      overdueTasks,
      teamProductivity: {
        completedThisWeek,
        completedThisMonth,
        averageCompletionTime: 48, // Placeholder - en producción calcular desde historial
      },
      recentActivity: [], // Se podría implementar con event sourcing
      cachedAt: now.toISOString(),
      cacheExpiresAt: cacheExpiresAt.toISOString(),
    };
  }

  async invalidateCache(): Promise<void> {
    await this.cacheService.delete(GetDashboardMetricsUseCase.CACHE_KEY);
  }
}
