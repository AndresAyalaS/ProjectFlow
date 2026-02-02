import { Injectable, signal, computed, inject } from '@angular/core';
import { Project, CreateProjectDto } from '../models';
import { ApiService } from '../services';

@Injectable({ providedIn: 'root' })
export class ProjectStore {
  private readonly api = inject(ApiService);

  // Estado privado
  private readonly _projects = signal<Project[]>([]);
  private readonly _selectedProject = signal<Project | null>(null);
  private readonly _loading = signal(false);
  private readonly _error = signal<string | null>(null);

  // Signals públicos
  readonly projects = computed(() => this._projects());
  readonly selectedProject = computed(() => this._selectedProject());
  readonly loading = computed(() => this._loading());
  readonly error = computed(() => this._error());

  // Computed
  readonly projectCount = computed(() => this._projects().length);

  loadProjects(): void {
    this._loading.set(true);
    this._error.set(null);

    this.api.getProjects().subscribe({
      next: (projects) => {
        this._projects.set(projects);
        this._loading.set(false);
      },
      error: (err) => {
        this._error.set(err.message || 'Failed to load projects');
        this._loading.set(false);
      },
    });
  }

  loadProject(id: string): void {
    this._loading.set(true);

    this.api.getProject(id).subscribe({
      next: (project) => {
        this._selectedProject.set(project);
        this._loading.set(false);
      },
      error: (err) => {
        this._error.set(err.message || 'Failed to load project');
        this._loading.set(false);
      },
    });
  }

  createProject(dto: CreateProjectDto): void {
    this._loading.set(true);

    this.api.createProject(dto).subscribe({
      next: (project) => {
        this._projects.update(projects => [...projects, project]);
        this._loading.set(false);
      },
      error: (err) => {
        this._error.set(err.message || 'Failed to create project');
        this._loading.set(false);
      },
    });
  }

  updateProject(id: string, dto: Partial<CreateProjectDto>): void {
    const originalProjects = this._projects();

    // Actualización optimista
    this._projects.update(projects =>
      projects.map(p => p.id === id ? { ...p, ...dto } : p)
    );

    this.api.updateProject(id, dto).subscribe({
      next: (project) => {
        this._projects.update(projects =>
          projects.map(p => p.id === id ? project : p)
        );
      },
      error: (err) => {
        this._projects.set(originalProjects);
        this._error.set(err.message || 'Failed to update project');
      },
    });
  }

  deleteProject(id: string): void {
    const originalProjects = this._projects();

    this._projects.update(projects => projects.filter(p => p.id !== id));

    this.api.deleteProject(id).subscribe({
      error: (err) => {
        this._projects.set(originalProjects);
        this._error.set(err.message || 'Failed to delete project');
      },
    });
  }

  selectProject(project: Project | null): void {
    this._selectedProject.set(project);
  }

  clearError(): void {
    this._error.set(null);
  }
}
