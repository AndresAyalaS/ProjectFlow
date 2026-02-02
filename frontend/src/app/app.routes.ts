import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    redirectTo: 'dashboard',
    pathMatch: 'full',
  },
  {
    path: 'dashboard',
    loadComponent: () =>
      import('./features/dashboard/pages/dashboard-page/dashboard-page.component')
        .then(m => m.DashboardPageComponent),
    title: 'Dashboard - ProjectFlow Pro',
  },
  {
    path: 'projects',
    loadComponent: () =>
      import('./features/projects/pages/projects-page/projects-page.component')
        .then(m => m.ProjectsPageComponent),
    title: 'Projects - ProjectFlow Pro',
  },
  {
    path: 'projects/:id',
    loadComponent: () =>
      import('./features/projects/pages/project-detail-page/project-detail-page.component')
        .then(m => m.ProjectDetailPageComponent),
    title: 'Project Details - ProjectFlow Pro',
  },
  {
    path: 'board/:projectId',
    loadComponent: () =>
      import('./features/kanban/pages/kanban-board-page/kanban-board-page.component')
        .then(m => m.KanbanBoardPageComponent),
    title: 'Kanban Board - ProjectFlow Pro',
  },
  {
    path: '**',
    redirectTo: 'dashboard',
  },
];
