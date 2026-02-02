import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import {
  Task,
  Project,
  DashboardMetrics,
  ApiResponse,
  CreateTaskDto,
  UpdateTaskDto,
  CreateProjectDto,
} from '../models';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  // ============ Dashboard ============

  getDashboardMetrics(): Observable<DashboardMetrics> {
    return this.http
      .get<ApiResponse<DashboardMetrics>>(`${this.baseUrl}/dashboard/metrics`)
      .pipe(map(res => res.data!));
  }

  // ============ Projects ============

  getProjects(): Observable<Project[]> {
    return this.http
      .get<ApiResponse<Project[]>>(`${this.baseUrl}/projects`)
      .pipe(map(res => res.data!));
  }

  getProject(id: string): Observable<Project> {
    return this.http
      .get<ApiResponse<Project>>(`${this.baseUrl}/projects/${id}`)
      .pipe(map(res => res.data!));
  }

  createProject(dto: CreateProjectDto): Observable<Project> {
    return this.http
      .post<ApiResponse<Project>>(`${this.baseUrl}/projects`, dto)
      .pipe(map(res => res.data!));
  }

  updateProject(id: string, dto: Partial<CreateProjectDto>): Observable<Project> {
    return this.http
      .put<ApiResponse<Project>>(`${this.baseUrl}/projects/${id}`, dto)
      .pipe(map(res => res.data!));
  }

  deleteProject(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/projects/${id}`);
  }

  // ============ Tasks ============

  getTasksByProject(projectId: string): Observable<Task[]> {
    return this.http
      .get<ApiResponse<Task[]>>(`${this.baseUrl}/tasks/project/${projectId}`)
      .pipe(map(res => res.data!));
  }

  getTask(id: string): Observable<Task> {
    return this.http
      .get<ApiResponse<Task>>(`${this.baseUrl}/tasks/${id}`)
      .pipe(map(res => res.data!));
  }

  createTask(dto: CreateTaskDto): Observable<Task> {
    return this.http
      .post<ApiResponse<Task>>(`${this.baseUrl}/tasks`, dto)
      .pipe(map(res => res.data!));
  }

  updateTask(id: string, dto: UpdateTaskDto): Observable<Task> {
    return this.http
      .put<ApiResponse<Task>>(`${this.baseUrl}/tasks/${id}`, dto)
      .pipe(map(res => res.data!));
  }

  changeTaskStatus(id: string, status: string, previousStatus: string): Observable<Task> {
    return this.http
      .patch<ApiResponse<Task>>(`${this.baseUrl}/tasks/${id}/status`, {
        status,
        previousStatus,
      })
      .pipe(map(res => res.data!));
  }

  deleteTask(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/tasks/${id}`);
  }
}
