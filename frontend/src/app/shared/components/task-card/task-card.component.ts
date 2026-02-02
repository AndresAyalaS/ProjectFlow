import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Task, TaskStatus, TaskPriority } from '@core/models';

@Component({
  selector: 'app-task-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div 
      class="kanban-card group"
      [class.kanban-card-dragging]="isDragging"
      [attr.draggable]="true"
      (dragstart)="onDragStart($event)"
      (dragend)="onDragEnd()"
    >
      <!-- Header -->
      <div class="flex items-start justify-between mb-2">
        <h4 class="font-medium text-gray-900 line-clamp-2">{{ task.title }}</h4>
        <button 
          class="opacity-0 group-hover:opacity-100 p-1 text-gray-400 hover:text-gray-600 rounded transition-opacity"
          (click)="onMenuClick($event)"
        >
          <svg class="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z"/>
          </svg>
        </button>
      </div>

      <!-- Description -->
      @if (task.description) {
        <p class="text-sm text-gray-500 mb-3 line-clamp-2">{{ task.description }}</p>
      }

      <!-- Footer -->
      <div class="flex items-center justify-between">
        <!-- Priority -->
        <span 
          class="text-xs font-medium"
          [ngClass]="getPriorityClass(task.priority)"
        >
          {{ getPriorityLabel(task.priority) }}
        </span>

        <!-- Due date -->
        @if (task.dueDate) {
          <span 
            class="text-xs"
            [class.text-red-500]="task.isOverdue"
            [class.text-gray-500]="!task.isOverdue"
          >
            <svg class="w-3 h-3 inline mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"/>
            </svg>
            {{ formatDate(task.dueDate) }}
          </span>
        }
      </div>

      <!-- Overdue indicator -->
      @if (task.isOverdue) {
        <div class="absolute top-2 right-2 w-2 h-2 bg-red-500 rounded-full animate-pulse"></div>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
      position: relative;
    }
  `]
})
export class TaskCardComponent {
  @Input({ required: true }) task!: Task;
  @Output() menuClick = new EventEmitter<Task>();
  @Output() dragStarted = new EventEmitter<Task>();
  @Output() dragEnded = new EventEmitter<void>();

  isDragging = false;

  getPriorityClass(priority: TaskPriority): string {
    const classes: Record<TaskPriority, string> = {
      LOW: 'priority-low',
      MEDIUM: 'priority-medium',
      HIGH: 'priority-high',
      URGENT: 'priority-urgent',
    };
    return classes[priority];
  }

  getPriorityLabel(priority: TaskPriority): string {
    const labels: Record<TaskPriority, string> = {
      LOW: 'Baja',
      MEDIUM: 'Media',
      HIGH: 'Alta',
      URGENT: 'Urgente',
    };
    return labels[priority];
  }

  formatDate(dateStr: string): string {
    const date = new Date(dateStr);
    return date.toLocaleDateString('es-ES', { month: 'short', day: 'numeric' });
  }

  onDragStart(event: DragEvent): void {
    this.isDragging = true;
    event.dataTransfer?.setData('taskId', this.task.id);
    event.dataTransfer?.setData('previousStatus', this.task.status);
    this.dragStarted.emit(this.task);
  }

  onDragEnd(): void {
    this.isDragging = false;
    this.dragEnded.emit();
  }

  onMenuClick(event: MouseEvent): void {
    event.stopPropagation();
    this.menuClick.emit(this.task);
  }
}
