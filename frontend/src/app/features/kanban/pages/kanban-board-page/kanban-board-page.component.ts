import { Component, OnInit, OnDestroy, inject, Input, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { TaskStore, ProjectStore } from '@core/store';
import { WebSocketService } from '@core/services';
import { TaskCardComponent } from '@shared/components/task-card/task-card.component';
import { SkeletonComponent } from '@shared/components/skeleton/skeleton.component';
import { TaskFormModalComponent } from '@shared/components/task-form-modal/task-form-modal.component';
import { Task, TaskStatus, CreateTaskDto, UpdateTaskDto } from '@core/models';

@Component({
  selector: 'app-kanban-board-page',
  standalone: true,
  imports: [CommonModule, TaskCardComponent, SkeletonComponent, TaskFormModalComponent],
  template: `
    <div class="animate-in">
      <!-- Page Header -->
      <div class="flex items-center justify-between mb-6">
        <div>
          <h1 class="text-2xl font-bold text-gray-900">
            {{ projectStore.selectedProject()?.name || 'Tablero Kanban' }}
          </h1>
          <p class="text-gray-500 mt-1">Arrastra y suelta tareas para cambiar su estado</p>
        </div>

        <div class="flex items-center space-x-4">
          <!-- Real-time indicator -->
          <div class="flex items-center text-sm">
            @if (wsService.isConnected()) {
              <span class="w-2 h-2 bg-green-500 rounded-full mr-2 animate-pulse"></span>
              <span class="text-gray-600">
                {{ wsService.usersInProject() }} usuarios en línea
              </span>
            } @else {
              <span class="w-2 h-2 bg-red-500 rounded-full mr-2"></span>
              <span class="text-gray-600">Conectando...</span>
            }
          </div>

          <button class="btn-primary" (click)="openCreateTaskModal()">
            <svg class="w-5 h-5 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4"/>
            </svg>
            Nueva Tarea
          </button>
        </div>
      </div>

      <!-- Kanban Board -->
      @if (taskStore.loading()) {
        <div class="flex space-x-6 overflow-x-auto pb-4">
          @for (i of [1,2,3,4]; track i) {
            <div class="kanban-column">
              <app-skeleton height="40px" class="mb-4" />
              @for (j of [1,2,3]; track j) {
                <app-skeleton height="100px" class="mb-3" />
              }
            </div>
          }
        </div>
      } @else {
        <div class="flex space-x-6 overflow-x-auto pb-4">
          @for (column of columns; track column.id) {
            <div 
              class="kanban-column"
              [class.drag-over]="dragOverColumn === column.id"
              (dragover)="onDragOver($event, column.id)"
              (dragleave)="onDragLeave()"
              (drop)="onDrop($event, column.id)"
            >
              <!-- Column Header -->
              <div class="flex items-center justify-between mb-4">
                <div class="flex items-center">
                  <span 
                    class="w-3 h-3 rounded-full mr-2"
                    [ngClass]="column.colorClass"
                  ></span>
                  <h3 class="font-semibold text-gray-700">{{ column.title }}</h3>
                </div>
                <span class="text-sm text-gray-500 bg-gray-200 px-2 py-0.5 rounded-full">
                  {{ getTasksForColumn(column.id).length }}
                </span>
              </div>

              <!-- Tasks -->
              <div class="space-y-3">
                @for (task of getTasksForColumn(column.id); track task.id) {
                  <app-task-card 
                    [task]="task"
                    (dragStarted)="onTaskDragStart($event)"
                    (dragEnded)="onTaskDragEnd()"
                    (menuClick)="onTaskMenuClick($event)"
                  />
                } @empty {
                  <div class="text-center py-8 text-gray-400 text-sm">
                    Sin tareas
                  </div>
                }
              </div>
            </div>
          }
        </div>
      }
    </div>

    <!-- Task Form Modal -->
    <app-task-form-modal
      [isOpen]="isTaskModalOpen()"
      [task]="selectedTask()"
      [projectId]="currentProjectId"
      (close)="closeTaskModal()"
      (save)="onSaveTask($event)"
      (delete)="onDeleteTask($event)"
    />
  `,
  styles: [`
    :host {
      display: block;
    }
  `]
})
export class KanbanBoardPageComponent implements OnInit, OnDestroy {
  @Input() projectId!: string;

  readonly taskStore = inject(TaskStore);
  readonly projectStore = inject(ProjectStore);
  readonly wsService = inject(WebSocketService);
  private readonly route = inject(ActivatedRoute);

  dragOverColumn: TaskStatus | null = null;
  draggingTask: Task | null = null;
  currentProjectId = '';

  // Modal state
  isTaskModalOpen = signal(false);
  selectedTask = signal<Task | null>(null);

  readonly columns: { id: TaskStatus; title: string; colorClass: string }[] = [
    { id: 'TODO', title: 'Pendiente', colorClass: 'bg-gray-400' },
    { id: 'IN_PROGRESS', title: 'En Progreso', colorClass: 'bg-blue-500' },
    { id: 'IN_REVIEW', title: 'En Revisión', colorClass: 'bg-yellow-500' },
    { id: 'DONE', title: 'Hecho', colorClass: 'bg-green-500' },
  ];

  ngOnInit(): void {
    // Obtener projectId de la ruta si no se pasó como input
    const id = this.projectId || this.route.snapshot.params['projectId'];
    this.currentProjectId = id;
    
    if (id) {
      this.projectStore.loadProject(id);
      this.taskStore.loadTasksByProject(id);
    }
  }

  ngOnDestroy(): void {
    this.taskStore.clear();
  }

  getTasksForColumn(status: TaskStatus): Task[] {
    return this.taskStore.tasksByStatus()[status] || [];
  }

  // === Drag & Drop ===

  onTaskDragStart(task: Task): void {
    this.draggingTask = task;
  }

  onTaskDragEnd(): void {
    this.draggingTask = null;
    this.dragOverColumn = null;
  }

  onDragOver(event: DragEvent, columnId: TaskStatus): void {
    event.preventDefault();
    this.dragOverColumn = columnId;
  }

  onDragLeave(): void {
    this.dragOverColumn = null;
  }

  onDrop(event: DragEvent, newStatus: TaskStatus): void {
    event.preventDefault();
    this.dragOverColumn = null;

    const taskId = event.dataTransfer?.getData('taskId');
    const previousStatus = event.dataTransfer?.getData('previousStatus') as TaskStatus;

    if (taskId && previousStatus !== newStatus) {
      this.taskStore.changeTaskStatus(taskId, newStatus);
    }

    this.draggingTask = null;
  }

  // === Task Modal ===

  openCreateTaskModal(): void {
    this.selectedTask.set(null);
    this.isTaskModalOpen.set(true);
  }

  onTaskMenuClick(task: Task): void {
    this.selectedTask.set(task);
    this.isTaskModalOpen.set(true);
  }

  closeTaskModal(): void {
    this.isTaskModalOpen.set(false);
    this.selectedTask.set(null);
  }

  onSaveTask(dto: CreateTaskDto | UpdateTaskDto): void {
    if (this.selectedTask()) {
      this.taskStore.updateTask(this.selectedTask()!.id, dto as UpdateTaskDto);
    } else {
      this.taskStore.createTask({ ...dto, projectId: this.currentProjectId } as CreateTaskDto);
    }
    this.closeTaskModal();
  }

  onDeleteTask(taskId: string): void {
    if (confirm('¿Estás seguro de que deseas eliminar esta tarea?')) {
      this.taskStore.deleteTask(taskId);
      this.closeTaskModal();
    }
  }
}
