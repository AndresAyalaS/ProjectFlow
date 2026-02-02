import { Component, Input, Output, EventEmitter, OnChanges, SimpleChanges, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ModalComponent } from '../modal/modal.component';
import { Project, CreateProjectDto } from '@core/models';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

interface User {
  id: string;
  name: string;
  email: string;
}

@Component({
  selector: 'app-project-form-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, ModalComponent],
  template: `
    <app-modal 
      [isOpen]="isOpen" 
      [title]="project ? 'Editar Proyecto' : 'Nuevo Proyecto'"
      (close)="onClose()"
    >
      <form (ngSubmit)="onSubmit()" class="space-y-4">
        <!-- Name -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">
            Nombre del Proyecto *
          </label>
          <input 
            type="text"
            [(ngModel)]="formData.name"
            name="name"
            required
            class="input-field"
            placeholder="Ingresa el nombre del proyecto"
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
            placeholder="Ingresa la descripción del proyecto"
          ></textarea>
        </div>

        <!-- Owner -->
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-1">
            Propietario *
          </label>
          <select 
            [(ngModel)]="formData.ownerId"
            name="ownerId"
            required
            class="input-field"
          >
            <option value="" disabled>Selecciona un propietario</option>
            @for (user of users; track user.id) {
              <option [value]="user.id">{{ user.name }} ({{ user.email }})</option>
            }
          </select>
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
          <button 
            type="submit"
            class="btn-primary"
            [disabled]="!formData.name || !formData.ownerId"
          >
            {{ project ? 'Actualizar' : 'Crear' }} Proyecto
          </button>
        </div>
      </form>
    </app-modal>
  `,
})
export class ProjectFormModalComponent implements OnChanges, OnInit {
  @Input() isOpen = false;
  @Input() project: Project | null = null;
  @Output() close = new EventEmitter<void>();
  @Output() save = new EventEmitter<CreateProjectDto>();

  private readonly http = inject(HttpClient);

  users: User[] = [];
  formData: CreateProjectDto = {
    name: '',
    description: '',
    ownerId: '',
  };

  ngOnInit(): void {
    this.loadUsers();
  }

  ngOnChanges(changes: SimpleChanges): void {
    // Solo actualizar cuando el modal se abre (isOpen cambia a true)
    if (changes['isOpen'] && this.isOpen) {
      if (this.project) {
        // Modo edición: cargar datos del proyecto
        this.formData = {
          name: this.project.name,
          description: this.project.description || '',
          ownerId: this.project.ownerId,
        };
      } else {
        // Modo creación: resetear formulario
        this.resetForm();
      }
    }
  }

  private loadUsers(): void {
    this.http.get<{ success: boolean; data: User[] }>(`${environment.apiUrl}/users`)
      .subscribe({
        next: (response) => {
          this.users = response.data || [];
          // Set default owner if creating new project
          if (!this.project && this.users.length > 0 && !this.formData.ownerId) {
            this.formData.ownerId = this.users[0].id;
          }
        },
        error: (err) => console.error('Failed to load users:', err),
      });
  }

  onSubmit(): void {
    if (this.formData.name && this.formData.ownerId) {
      this.save.emit(this.formData);
      this.resetForm();
    }
  }

  onClose(): void {
    this.resetForm();
    this.close.emit();
  }

  private resetForm(): void {
    this.formData = {
      name: '',
      description: '',
      ownerId: this.users.length > 0 ? this.users[0].id : '',
    };
  }
}
