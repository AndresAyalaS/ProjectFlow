import { Router, Request, Response, NextFunction } from 'express';
import { GetDashboardMetricsUseCase } from '../../../application/use-cases';
import { Logger } from '../../logging';

export class DashboardController {
  private router: Router;

  constructor(
    private readonly getDashboardMetricsUseCase: GetDashboardMetricsUseCase,
    private readonly logger: Logger,
  ) {
    this.router = Router();
    this.setupRoutes();
  }

  getRouter(): Router {
    return this.router;
  }

  private setupRoutes(): void {
    this.router.get('/metrics', this.getMetrics.bind(this));
    this.router.post('/metrics/invalidate', this.invalidateCache.bind(this));
  }

  private async getMetrics(req: Request, res: Response, next: NextFunction): Promise<void> {
    const startTime = Date.now();

    try {
      const metrics = await this.getDashboardMetricsUseCase.execute();
      
      const responseTime = Date.now() - startTime;
      
      this.logger.info('Dashboard metrics served', {
        responseTimeMs: responseTime,
        cached: metrics.cachedAt ? true : false,
      });

      // Añadir header con tiempo de respuesta para monitoreo
      res.setHeader('X-Response-Time', `${responseTime}ms`);
      res.json({ success: true, data: metrics });
    } catch (error) {
      next(error);
    }
  }

  private async invalidateCache(req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
      await this.getDashboardMetricsUseCase.invalidateCache();
      
      this.logger.info('Dashboard metrics cache invalidated manually');
      res.json({ success: true, message: 'Cache invalidated' });
    } catch (error) {
      next(error);
    }
  }
}
