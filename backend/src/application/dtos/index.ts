// Task DTOs
export interface CreateTaskDTO {
  title: string;
  description?: string;
  projectId: string;
  assigneeId?: string;
  priority?: string;
  dueDate?: string;
}

export interface UpdateTaskDTO {
  title?: string;
  description?: string;
  status?: string;
  priority?: string;
  assigneeId?: string | null;
  dueDate?: string | null;
}

export interface TaskResponseDTO {
  id: string;
  title: string;
  description: string;
  status: string;
  priority: string;
  projectId: string;
  assigneeId: string | null;
  dueDate: string | null;
  isOverdue: boolean;
  createdAt: string;
  updatedAt: string;
}

// Project DTOs
export interface CreateProjectDTO {
  name: string;
  description?: string;
  ownerId: string;
}

export interface UpdateProjectDTO {
  name?: string;
  description?: string;
  ownerId?: string;
}

export interface ProjectResponseDTO {
  id: string;
  name: string;
  description: string;
  ownerId: string;
  teamMemberIds: string[];
  createdAt: string;
  updatedAt: string;
}

// User DTOs
export interface CreateUserDTO {
  email: string;
  name: string;
  avatarUrl?: string;
}

export interface UserResponseDTO {
  id: string;
  email: string;
  name: string;
  avatarUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

// Dashboard DTOs
export interface DashboardMetricsDTO {
  totalProjects: number;
  totalTasks: number;
  tasksByStatus: {
    TODO: number;
    IN_PROGRESS: number;
    IN_REVIEW: number;
    DONE: number;
  };
  overdueTasks: number;
  teamProductivity: {
    completedThisWeek: number;
    completedThisMonth: number;
    averageCompletionTime: number; // en horas
  };
  recentActivity: ActivityDTO[];
  cachedAt: string;
  cacheExpiresAt: string;
}

export interface ActivityDTO {
  id: string;
  type: 'TASK_CREATED' | 'TASK_UPDATED' | 'TASK_COMPLETED' | 'PROJECT_CREATED';
  description: string;
  userId: string;
  userName: string;
  timestamp: string;
}
