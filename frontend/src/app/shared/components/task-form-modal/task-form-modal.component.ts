import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ModalComponent } from '../modal/modal.component';
import { Task, CreateTaskDto, UpdateTaskDto, TaskStatus, Priority } from '@core/models';

@Component({
  selector: 'app-task-form-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ModalComponent],
  template: `
    <app-modal 
      [isOpen]="isOpen" 
      [title]="task ? 'Editar Tarea' : 'Nueva Tarea'"
      (close)="onClose()"
    >
      <form (ngSubmit)="onSubmit()" class="space-y-4">
        <!-- Title -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">
            Título de la Tarea *
          </label>
          <input 
            type="text"
            [(ngModel)]="formData.title"
            name="title"
            required
            class="input-field"
            placeholder="Ingresa el título de la tarea"
          />
        </div>

        <!-- Description -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">
            Descripción
          </label>
          <textarea 
            [(ngModel)]="formData.description"
            name="description"
            rows="3"
            class="input-field"
            placeholder="Ingresa la descripción de la tarea"
          ></textarea>
        </div>

        <!-- Priority -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">
            Prioridad
          </label>
          <select 
            [(ngModel)]="formData.priority"
            name="priority"
            class="input-field"
          >
            <option value="LOW">Baja</option>
            <option value="MEDIUM">Media</option>
            <option value="HIGH">Alta</option>
            <option value="URGENT">Urgente</option>
          </select>
        </div>

        <!-- Status (only for edit) -->
        @if (task) {
          <div>
            <label class="block text-sm font-medium text-gray-700 mb-1">
              Estado
            </label>
            <select 
              [(ngModel)]="formData.status"
              name="status"
              class="input-field"
            >
              <option value="TODO">Pendiente</option>
              <option value="IN_PROGRESS">En Progreso</option>
              <option value="IN_REVIEW">En Revisión</option>
              <option value="DONE">Hecho</option>
            </select>
          </div>
        }

        <!-- Due Date -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">
            Fecha Límite
          </label>
          <input 
            type="date"
            [(ngModel)]="formData.dueDate"
            name="dueDate"
            class="input-field"
          />
        </div>

        <!-- Actions -->
        <div class="flex justify-end space-x-3 pt-4">
          <button 
            type="button"
            (click)="onClose()"
            class="btn-secondary"
          >
            Cancelar
          </button>
          @if (task) {
            <button 
              type="button"
              (click)="onDelete()"
              class="btn-danger"
            >
              Eliminar
            </button>
          }
          <button 
            type="submit"
            class="btn-primary"
            [disabled]="!formData.title"
          >
            {{ task ? 'Actualizar' : 'Crear' }} Tarea
          </button>
        </div>
      </form>
    </app-modal>
  `,
})
export class TaskFormModalComponent implements OnChanges {
  @Input() isOpen = false;
  @Input() task: Task | null = null;
  @Input() projectId = '';
  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<CreateTaskDto | UpdateTaskDto>();
  @Output() delete = new EventEmitter<string>();

  formData: any = {
    title: '',
    description: '',
    priority: 'MEDIUM',
    status: 'TODO',
    dueDate: '',
  };

  ngOnChanges(changes: SimpleChanges): void {
    // Solo actualizar cuando el modal se abre (isOpen cambia a true)
    if (changes['isOpen'] && this.isOpen) {
      if (this.task) {
        // Modo edición: cargar datos de la tarea
        this.formData = {
          title: this.task.title,
          description: this.task.description || '',
          priority: this.task.priority,
          status: this.task.status,
          dueDate: this.task.dueDate ? new Date(this.task.dueDate).toISOString().split('T')[0] : '',
        };
      } else {
        // Modo creación: resetear formulario
        this.resetForm();
      }
    }
  }

  onSubmit(): void {
    if (this.formData.title) {
      if (this.task) {
        // Modo edición: crear UpdateTaskDto
        const dto: UpdateTaskDto = {
          title: this.formData.title,
          description: this.formData.description,
          status: this.formData.status as TaskStatus,
          priority: this.formData.priority as Priority,
          dueDate: this.formData.dueDate ? new Date(this.formData.dueDate).toISOString() : null,
        };
        this.save.emit(dto);
      } else {
        // Modo creación: crear CreateTaskDto
        const dto: CreateTaskDto = {
          title: this.formData.title,
          description: this.formData.description,
          projectId: this.projectId,
          priority: this.formData.priority as Priority,
          dueDate: this.formData.dueDate ? new Date(this.formData.dueDate).toISOString() : undefined,
        };
        this.save.emit(dto);
      }
      // No resetear aquí, el padre cerrará el modal y eso disparará el reset
    }
  }

  onDelete(): void {
    if (this.task) {
      this.delete.emit(this.task.id);
    }
  }

  onClose(): void {
    this.resetForm();
    this.close.emit();
  }

  private resetForm(): void {
    this.formData = {
      title: '',
      description: '',
      priority: 'MEDIUM',
      status: 'TODO',
      dueDate: '',
    };
  }
}
