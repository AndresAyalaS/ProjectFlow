import { Component, OnInit, inject, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { DashboardStore, ProjectStore } from '@core/store';
import { StatCardComponent } from '@shared/components/stat-card/stat-card.component';
import { SkeletonComponent } from '@shared/components/skeleton/skeleton.component';

@Component({
  selector: 'app-dashboard-page',
  standalone: true,
  imports: [CommonModule, RouterLink, StatCardComponent, SkeletonComponent],
  template: `
    <div class="animate-in">
      <!-- Page Header -->
      <div class="mb-8">
        <h1 class="text-2xl font-bold text-gray-900">Panel de Control</h1>
        <p class="text-gray-500 mt-1">Resumen de tus proyectos y tareas</p>
      </div>

      <!-- Stats Grid -->
      @if (dashboardStore.loading()) {
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          @for (i of [1,2,3,4]; track i) {
            <div class="card">
              <app-skeleton height="80px" />
            </div>
          }
        </div>
      } @else if (metrics()) {
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <!-- Total Projects -->
          <app-stat-card
            label="Total Proyectos"
            [value]="metrics()!.totalProjects"
            iconBgClass="bg-blue-100 text-blue-600"
          >
            <svg icon class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"/>
            </svg>
          </app-stat-card>

          <!-- Total Tasks -->
          <app-stat-card
            label="Total Tareas"
            [value]="metrics()!.totalTasks"
            iconBgClass="bg-purple-100 text-purple-600"
          >
            <svg icon class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/>
            </svg>
          </app-stat-card>

          <!-- Completed -->
          <app-stat-card
            label="Completadas"
            [value]="metrics()!.tasksByStatus.DONE"
            iconBgClass="bg-green-100 text-green-600"
          >
            <svg icon class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
          </app-stat-card>

          <!-- Overdue -->
          <app-stat-card
            label="Vencidas"
            [value]="metrics()!.overdueTasks"
            iconBgClass="bg-red-100 text-red-600"
          >
            <svg icon class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/>
            </svg>
          </app-stat-card>
        </div>

        <!-- Tasks by Status -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          <div class="card">
            <h3 class="font-semibold text-gray-900 mb-4">Tareas por Estado</h3>
            <div class="space-y-4">
              <div class="flex items-center">
                <span class="w-24 text-sm text-gray-600">Pendiente</span>
                <div class="flex-1 bg-gray-200 rounded-full h-3">
                  <div 
                    class="bg-gray-500 h-3 rounded-full transition-all duration-500"
                    [style.width.%]="getPercentage(metrics()!.tasksByStatus.TODO, metrics()!.totalTasks)"
                  ></div>
                </div>
                <span class="w-12 text-right text-sm font-medium">{{ metrics()!.tasksByStatus.TODO }}</span>
              </div>
              <div class="flex items-center">
                <span class="w-24 text-sm text-gray-600">En Progreso</span>
                <div class="flex-1 bg-gray-200 rounded-full h-3">
                  <div 
                    class="bg-blue-500 h-3 rounded-full transition-all duration-500"
                    [style.width.%]="getPercentage(metrics()!.tasksByStatus.IN_PROGRESS, metrics()!.totalTasks)"
                  ></div>
                </div>
                <span class="w-12 text-right text-sm font-medium">{{ metrics()!.tasksByStatus.IN_PROGRESS }}</span>
              </div>
              <div class="flex items-center">
                <span class="w-24 text-sm text-gray-600">En Revisión</span>
                <div class="flex-1 bg-gray-200 rounded-full h-3">
                  <div 
                    class="bg-yellow-500 h-3 rounded-full transition-all duration-500"
                    [style.width.%]="getPercentage(metrics()!.tasksByStatus.IN_REVIEW, metrics()!.totalTasks)"
                  ></div>
                </div>
                <span class="w-12 text-right text-sm font-medium">{{ metrics()!.tasksByStatus.IN_REVIEW }}</span>
              </div>
              <div class="flex items-center">
                <span class="w-24 text-sm text-gray-600">Hecho</span>
                <div class="flex-1 bg-gray-200 rounded-full h-3">
                  <div 
                    class="bg-green-500 h-3 rounded-full transition-all duration-500"
                    [style.width.%]="getPercentage(metrics()!.tasksByStatus.DONE, metrics()!.totalTasks)"
                  ></div>
                </div>
                <span class="w-12 text-right text-sm font-medium">{{ metrics()!.tasksByStatus.DONE }}</span>
              </div>
            </div>
          </div>

          <!-- Productivity -->
          <div class="card">
            <h3 class="font-semibold text-gray-900 mb-4">Productividad del Equipo</h3>
            <div class="space-y-6">
              <div>
                <p class="text-sm text-gray-500">Completadas esta semana</p>
                <p class="text-3xl font-bold text-gray-900">{{ metrics()!.teamProductivity.completedThisWeek }}</p>
              </div>
              <div>
                <p class="text-sm text-gray-500">Completadas este mes</p>
                <p class="text-3xl font-bold text-gray-900">{{ metrics()!.teamProductivity.completedThisMonth }}</p>
              </div>
              <div>
                <p class="text-sm text-gray-500">Tiempo promedio</p>
                <p class="text-3xl font-bold text-gray-900">{{ metrics()!.teamProductivity.averageCompletionTime }}h</p>
              </div>
            </div>
          </div>
        </div>

        <!-- Cache info -->
        <div class="text-xs text-gray-400 text-right">
          Última actualización: {{ formatDate(metrics()!.cachedAt) }}
          @if (dashboardStore.isCacheStale()) {
            <span class="text-yellow-500 ml-2">(desactualizado)</span>
          }
        </div>
      }

      <!-- Projects List -->
      <div class="mt-8">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-lg font-semibold text-gray-900">Proyectos Recientes</h2>
          <a routerLink="/projects" class="text-primary-600 hover:text-primary-700 text-sm font-medium">
            Ver todos →
          </a>
        </div>

        @if (projectStore.loading()) {
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            @for (i of [1,2,3]; track i) {
              <div class="card">
                <app-skeleton height="100px" />
              </div>
            }
          </div>
        } @else {
          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            @for (project of projectStore.projects().slice(0, 6); track project.id) {
              <a 
                [routerLink]="['/board', project.id]"
                class="card-hover cursor-pointer"
              >
                <h3 class="font-medium text-gray-900">{{ project.name }}</h3>
                <p class="text-sm text-gray-500 mt-1 line-clamp-2">{{ project.description || 'Sin descripción' }}</p>
                <div class="flex items-center mt-4 text-xs text-gray-400">
                  <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z"/>
                  </svg>
                  {{ (project.teamMemberIds.length || 0) + 1 }} miembros
                </div>
              </a>
            }
          </div>
        }
      </div>
    </div>
  `,
})
export class DashboardPageComponent implements OnInit {
  readonly dashboardStore = inject(DashboardStore);
  readonly projectStore = inject(ProjectStore);
  
  readonly metrics = computed(() => this.dashboardStore.metrics());

  ngOnInit(): void {
    this.dashboardStore.loadMetrics();
    this.projectStore.loadProjects();
  }

  getPercentage(value: number, total: number): number {
    if (total === 0) return 0;
    return Math.round((value / total) * 100);
  }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleTimeString();
  }
}
