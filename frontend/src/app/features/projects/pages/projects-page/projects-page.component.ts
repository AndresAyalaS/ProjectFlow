import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ProjectStore } from '@core/store';
import { Project, CreateProjectDto } from '@core/models';
import { SkeletonComponent } from '@shared/components/skeleton/skeleton.component';
import { ProjectFormModalComponent } from '@shared/components/project-form-modal/project-form-modal.component';

@Component({
  selector: 'app-projects-page',
  standalone: true,
  imports: [CommonModule, RouterLink, SkeletonComponent, ProjectFormModalComponent],
  template: `
    <div class="animate-in">
      <!-- Page Header -->
      <div class="flex items-center justify-between mb-8">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">Proyectos</h1>
          <p class="text-gray-500 mt-1">Gestiona tus tableros de proyecto</p>
        </div>
        <button class="btn-primary" (click)="openCreateModal()">
          <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
          </svg>
          Nuevo Proyecto
        </button>
      </div>

      <!-- Projects Grid -->
      @if (projectStore.loading()) {
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          @for (i of [1,2,3,4,5,6]; track i) {
            <div class="card">
              <app-skeleton height="120px" />
            </div>
          }
        </div>
      } @else {
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          @for (project of projectStore.projects(); track project.id) {
            <div class="card-hover group">
              <div class="flex items-start justify-between">
                <div class="flex-1">
                  <h3 class="font-semibold text-gray-900 group-hover:text-primary-600 transition-colors">
                    {{ project.name }}
                  </h3>
                  <p class="text-sm text-gray-500 mt-1 line-clamp-2">
                    {{ project.description || 'Sin descripción' }}
                  </p>
                </div>
                <div class="relative">
                  <button 
                    class="opacity-0 group-hover:opacity-100 p-2 text-gray-400 hover:text-gray-600 rounded-lg hover:bg-gray-100 transition-all"
                    (click)="toggleMenu(project.id, $event)"
                  >
                    <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                      <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z"/>
                    </svg>
                  </button>
                  
                  @if (activeMenuId() === project.id) {
                    <div class="absolute right-0 mt-1 w-36 bg-white rounded-lg shadow-lg border border-gray-200 py-1 z-10">
                      <button 
                        class="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                        (click)="openEditModal(project)"
                      >
                        Editar
                      </button>
                      <button 
                        class="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50"
                        (click)="deleteProject(project.id)"
                      >
                        Eliminar
                      </button>
                    </div>
                  }
                </div>
              </div>

              <div class="flex items-center justify-between mt-6 pt-4 border-t border-gray-100">
                <div class="flex items-center text-sm text-gray-500">
                  <svg class="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z"/>
                  </svg>
                  {{ project.teamMemberIds.length + 1 }} miembros
                </div>
                <a 
                  [routerLink]="['/board', project.id]"
                  class="text-primary-600 hover:text-primary-700 text-sm font-medium"
                >
                  Abrir Tablero →
                </a>
              </div>
            </div>
          } @empty {
            <div class="col-span-full text-center py-12">
              <svg class="w-16 h-16 mx-auto text-gray-300 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"/>
              </svg>
              <h3 class="text-lg font-medium text-gray-900 mb-1">Aún no hay proyectos</h3>
              <p class="text-gray-500">Comienza creando tu primer proyecto</p>
            </div>
          }
        </div>
      }
    </div>

    <!-- Project Form Modal -->
    <app-project-form-modal
      [isOpen]="isModalOpen()"
      [project]="selectedProject()"
      (close)="closeModal()"
      (save)="onSaveProject($event)"
    />
  `,
})
export class ProjectsPageComponent implements OnInit {
  readonly projectStore = inject(ProjectStore);
  
  isModalOpen = signal(false);
  selectedProject = signal<Project | null>(null);
  activeMenuId = signal<string | null>(null);

  ngOnInit(): void {
    this.projectStore.loadProjects();
    // Close menu when clicking outside
    document.addEventListener('click', () => this.activeMenuId.set(null));
  }

  openCreateModal(): void {
    this.selectedProject.set(null);
    this.isModalOpen.set(true);
  }

  openEditModal(project: Project): void {
    this.selectedProject.set(project);
    this.isModalOpen.set(true);
    this.activeMenuId.set(null);
  }

  closeModal(): void {
    this.isModalOpen.set(false);
    this.selectedProject.set(null);
  }

  toggleMenu(projectId: string, event: Event): void {
    event.stopPropagation();
    this.activeMenuId.set(this.activeMenuId() === projectId ? null : projectId);
  }

  onSaveProject(dto: CreateProjectDto): void {
    if (this.selectedProject()) {
      this.projectStore.updateProject(this.selectedProject()!.id, dto);
    } else {
      this.projectStore.createProject(dto);
    }
    this.closeModal();
  }

  deleteProject(id: string): void {
    if (confirm('¿Estás seguro de que deseas eliminar este proyecto?')) {
      this.projectStore.deleteProject(id);
    }
    this.activeMenuId.set(null);
  }
}
