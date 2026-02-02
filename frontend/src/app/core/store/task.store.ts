import { Injectable, signal, computed, inject } from '@angular/core';
import { Task, TaskStatus, CreateTaskDto, UpdateTaskDto, TaskEventPayload } from '../models';
import { ApiService, WebSocketService } from '../services';

@Injectable({ providedIn: 'root' })
export class TaskStore {
  private readonly api = inject(ApiService);
  private readonly ws = inject(WebSocketService);

  // Estado privado con signals
  private readonly _tasks = signal<Task[]>([]);
  private readonly _loading = signal(false);
  private readonly _error = signal<string | null>(null);
  private readonly _currentProjectId = signal<string | null>(null);
  
  // Track de tareas siendo actualizadas para evitar conflictos con WebSocket
  private readonly _pendingUpdates = new Set<string>();

  // Signals públicos computados (solo lectura)
  readonly tasks = computed(() => this._tasks());
  readonly loading = computed(() => this._loading());
  readonly error = computed(() => this._error());

  // Computed: Tareas agrupadas por estado (para Kanban)
  readonly tasksByStatus = computed(() => {
    const tasks = this._tasks();
    return {
      TODO: tasks.filter(t => t.status === 'TODO'),
      IN_PROGRESS: tasks.filter(t => t.status === 'IN_PROGRESS'),
      IN_REVIEW: tasks.filter(t => t.status === 'IN_REVIEW'),
      DONE: tasks.filter(t => t.status === 'DONE'),
    };
  });

  // Computed: Estadísticas
  readonly totalTasks = computed(() => this._tasks().length);
  readonly completedTasks = computed(() => 
    this._tasks().filter(t => t.status === 'DONE').length
  );
  readonly overdueTasks = computed(() => 
    this._tasks().filter(t => t.isOverdue).length
  );

  constructor() {
    this.setupWebSocketListeners();
  }

  private setupWebSocketListeners(): void {
    // Tarea creada por otro usuario
    this.ws.onTaskCreated((payload) => {
      if (payload.projectId === this._currentProjectId()) {
        this._tasks.update(tasks => {
          // Evitar duplicados
          if (tasks.some(t => t.id === payload.taskId)) return tasks;
          return [...tasks, payload.task];
        });
      }
    });

    // Tarea actualizada - ignorar si estamos actualizando localmente
    this.ws.onTaskUpdated((payload) => {
      if (this._pendingUpdates.has(payload.taskId)) {
        return; // Ignorar, la respuesta HTTP manejará esto
      }
      this._tasks.update(tasks =>
        tasks.map(t => t.id === payload.taskId ? payload.task : t)
      );
    });

    // Tarea eliminada
    this.ws.onTaskDeleted((payload) => {
      this._tasks.update(tasks =>
        tasks.filter(t => t.id !== payload.taskId)
      );
    });

    // Cambio de estado (Kanban drag & drop) - ignorar si estamos actualizando localmente
    this.ws.onTaskStatusChanged((payload) => {
      if (this._pendingUpdates.has(payload.taskId)) {
        return; // Ignorar, la respuesta HTTP manejará esto
      }
      this._tasks.update(tasks =>
        tasks.map(t => t.id === payload.taskId ? payload.task : t)
      );
    });
  }

  loadTasksByProject(projectId: string): void {
    this._loading.set(true);
    this._error.set(null);
    this._currentProjectId.set(projectId);

    // Conectar WebSocket y suscribirse
    this.ws.connect();
    this.ws.subscribeToProject(projectId);

    this.api.getTasksByProject(projectId).subscribe({
      next: (tasks) => {
        this._tasks.set(tasks);
        this._loading.set(false);
      },
      error: (err) => {
        this._error.set(err.message || 'Failed to load tasks');
        this._loading.set(false);
      },
    });
  }

  createTask(dto: CreateTaskDto): void {
    this._loading.set(true);

    this.api.createTask(dto).subscribe({
      next: (task) => {
        // La actualización real viene por WebSocket
        // pero añadimos localmente por si acaso
        this._tasks.update(tasks => {
          if (tasks.some(t => t.id === task.id)) return tasks;
          return [...tasks, task];
        });
        this._loading.set(false);
      },
      error: (err) => {
        this._error.set(err.message || 'Failed to create task');
        this._loading.set(false);
      },
    });
  }

  updateTask(taskId: string, dto: UpdateTaskDto): void {
    // Marcar como pendiente para evitar conflictos con WebSocket
    this._pendingUpdates.add(taskId);
    
    // Actualización optimista
    const originalTasks = this._tasks();

    this._tasks.update(tasks =>
      tasks.map(t => t.id === taskId ? { ...t, ...dto } as Task : t)
    );

    this.api.updateTask(taskId, dto).subscribe({
      next: (updatedTask) => {
        // Actualizar con la respuesta real del servidor
        this._tasks.update(tasks =>
          tasks.map(t => t.id === taskId ? updatedTask : t)
        );
        this._pendingUpdates.delete(taskId);
      },
      error: (err) => {
        // Rollback en caso de error
        this._tasks.set(originalTasks);
        this._error.set(err.message || 'Failed to update task');
        this._pendingUpdates.delete(taskId);
      },
    });
  }

  changeTaskStatus(taskId: string, newStatus: TaskStatus): void {
    const task = this._tasks().find(t => t.id === taskId);
    if (!task) return;

    const previousStatus = task.status;
    
    // Marcar como pendiente para evitar conflictos con WebSocket
    this._pendingUpdates.add(taskId);

    // Actualización optimista
    this._tasks.update(tasks =>
      tasks.map(t => t.id === taskId ? { ...t, status: newStatus } : t)
    );

    this.api.changeTaskStatus(taskId, newStatus, previousStatus).subscribe({
      next: (updatedTask) => {
        // Actualizar con la respuesta real del servidor
        this._tasks.update(tasks =>
          tasks.map(t => t.id === taskId ? updatedTask : t)
        );
        this._pendingUpdates.delete(taskId);
      },
      error: (err) => {
        // Rollback
        this._tasks.update(tasks =>
          tasks.map(t => t.id === taskId ? { ...t, status: previousStatus } : t)
        );
        this._error.set(err.message || 'Failed to change task status');
        this._pendingUpdates.delete(taskId);
      },
    });
  }

  deleteTask(taskId: string): void {
    const originalTasks = this._tasks();

    // Actualización optimista
    this._tasks.update(tasks => tasks.filter(t => t.id !== taskId));

    this.api.deleteTask(taskId).subscribe({
      error: (err) => {
        // Rollback
        this._tasks.set(originalTasks);
        this._error.set(err.message || 'Failed to delete task');
      },
    });
  }

  clear(): void {
    if (this._currentProjectId()) {
      this.ws.unsubscribeFromProject(this._currentProjectId()!);
    }
    this._tasks.set([]);
    this._currentProjectId.set(null);
    this._error.set(null);
  }
}
