import { Component, OnInit, inject, Input, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ProjectStore } from '@core/store';
import { SkeletonComponent } from '@shared/components/skeleton/skeleton.component';

@Component({
  selector: 'app-project-detail-page',
  standalone: true,
  imports: [CommonModule, RouterLink, SkeletonComponent],
  template: `
    <div class="animate-in">
      @if (projectStore.loading()) {
        <div class="card">
          <app-skeleton height="200px" />
        </div>
      } @else if (project()) {
        <!-- Project Header -->
        <div class="card mb-6">
          <div class="flex items-start justify-between">
            <div>
              <h1 class="text-2xl font-bold text-gray-900">{{ project()!.name }}</h1>
              <p class="text-gray-500 mt-2">{{ project()!.description || 'No description' }}</p>
            </div>
            <a 
              [routerLink]="['/board', project()!.id]"
              class="btn-primary"
            >
              Open Kanban Board
            </a>
          </div>

          <div class="flex items-center space-x-6 mt-6 pt-6 border-t border-gray-100">
            <div>
              <p class="text-sm text-gray-500">Created</p>
              <p class="font-medium">{{ formatDate(project()!.createdAt) }}</p>
            </div>
            <div>
              <p class="text-sm text-gray-500">Team Size</p>
              <p class="font-medium">{{ (project()!.teamMemberIds.length || 0) + 1 }} members</p>
            </div>
          </div>
        </div>
      }
    </div>
  `,
})
export class ProjectDetailPageComponent implements OnInit {
  @Input() id!: string;
  
  readonly projectStore = inject(ProjectStore);
  private readonly route = inject(ActivatedRoute);
  
  readonly project = computed(() => this.projectStore.selectedProject());

  ngOnInit(): void {
    const projectId = this.id || this.route.snapshot.params['id'];
    if (projectId) {
      this.projectStore.loadProject(projectId);
    }
  }

  formatDate(dateStr: string): string {
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    });
  }
}
