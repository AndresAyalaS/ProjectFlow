import { Injectable, signal, computed, inject } from '@angular/core';
import { DashboardMetrics } from '../models';
import { ApiService } from '../services';

@Injectable({ providedIn: 'root' })
export class DashboardStore {
  private readonly api = inject(ApiService);

  // Estado privado
  private readonly _metrics = signal<DashboardMetrics | null>(null);
  private readonly _loading = signal(false);
  private readonly _error = signal<string | null>(null);
  private readonly _lastLoadTime = signal<Date | null>(null);

  // Signals públicos
  readonly metrics = computed(() => this._metrics());
  readonly loading = computed(() => this._loading());
  readonly error = computed(() => this._error());

  // Computed: Verificar si el caché está fresco
  readonly isCacheStale = computed(() => {
    const metrics = this._metrics();
    if (!metrics?.cacheExpiresAt) return true;
    return new Date() > new Date(metrics.cacheExpiresAt);
  });

  // Computed: Porcentaje de tareas completadas
  readonly completionRate = computed(() => {
    const metrics = this._metrics();
    if (!metrics || metrics.totalTasks === 0) return 0;
    return Math.round((metrics.tasksByStatus.DONE / metrics.totalTasks) * 100);
  });

  loadMetrics(): void {
    this._loading.set(true);
    this._error.set(null);

    this.api.getDashboardMetrics().subscribe({
      next: (metrics) => {
        this._metrics.set(metrics);
        this._lastLoadTime.set(new Date());
        this._loading.set(false);
      },
      error: (err) => {
        this._error.set(err.message || 'Failed to load metrics');
        this._loading.set(false);
      },
    });
  }

  refreshIfStale(): void {
    if (this.isCacheStale()) {
      this.loadMetrics();
    }
  }
}
