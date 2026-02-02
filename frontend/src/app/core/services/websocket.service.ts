import { Injectable, signal, computed, inject, OnDestroy } from '@angular/core';
import { io, Socket } from 'socket.io-client';
import { Task, TaskEventPayload, TaskStatus } from '../models';
import { environment } from '../../../environments/environment';

export enum WebSocketEvents {
  TASK_CREATED = 'task:created',
  TASK_UPDATED = 'task:updated',
  TASK_DELETED = 'task:deleted',
  TASK_STATUS_CHANGED = 'task:status-changed',
  PROJECT_UPDATED = 'project:updated',
  USER_JOINED_PROJECT = 'user:joined-project',
  USER_LEFT_PROJECT = 'user:left-project',
  SUBSCRIBE_PROJECT = 'subscribe:project',
  UNSUBSCRIBE_PROJECT = 'unsubscribe:project',
}

// Servicio WebSocket con Signals para actualizaciones en tiempo real
@Injectable({ providedIn: 'root' })
export class WebSocketService implements OnDestroy {
  private socket: Socket | null = null;
  private currentProjectId: string | null = null;

  // Signals para estado de conexión
  private readonly _isConnected = signal(false);
  private readonly _usersInProject = signal<number>(0);

  // Computed signals (públicos)
  readonly isConnected = computed(() => this._isConnected());
  readonly usersInProject = computed(() => this._usersInProject());

  // Callbacks para eventos de tareas
  private taskCreatedCallbacks: ((payload: TaskEventPayload) => void)[] = [];
  private taskUpdatedCallbacks: ((payload: TaskEventPayload) => void)[] = [];
  private taskDeletedCallbacks: ((payload: TaskEventPayload) => void)[] = [];
  private taskStatusChangedCallbacks: ((payload: TaskEventPayload) => void)[] = [];

  connect(): void {
    if (this.socket?.connected) return;

    this.socket = io(environment.wsUrl, {
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 1000,
    });

    this.socket.on('connect', () => {
      console.log('WebSocket connected');
      this._isConnected.set(true);
      
      // Re-suscribirse al proyecto si estábamos conectados
      if (this.currentProjectId) {
        this.subscribeToProject(this.currentProjectId);
      }
    });

    this.socket.on('disconnect', (reason) => {
      console.log('WebSocket disconnected:', reason);
      this._isConnected.set(false);
    });

    this.socket.on('connect_error', (error) => {
      console.error('WebSocket connection error:', error);
      this._isConnected.set(false);
    });

    // Event handlers
    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    if (!this.socket) return;

    this.socket.on(WebSocketEvents.TASK_CREATED, (payload: TaskEventPayload) => {
      console.log('Task created:', payload.taskId);
      this.taskCreatedCallbacks.forEach(cb => cb(payload));
    });

    this.socket.on(WebSocketEvents.TASK_UPDATED, (payload: TaskEventPayload) => {
      console.log('Task updated:', payload.taskId);
      this.taskUpdatedCallbacks.forEach(cb => cb(payload));
    });

    this.socket.on(WebSocketEvents.TASK_DELETED, (payload: TaskEventPayload) => {
      console.log('Task deleted:', payload.taskId);
      this.taskDeletedCallbacks.forEach(cb => cb(payload));
    });

    this.socket.on(WebSocketEvents.TASK_STATUS_CHANGED, (payload: TaskEventPayload) => {
      console.log('Task status changed:', payload.taskId, payload.previousStatus, '->', payload.newStatus);
      this.taskStatusChangedCallbacks.forEach(cb => cb(payload));
    });

    this.socket.on(WebSocketEvents.USER_JOINED_PROJECT, (data: any) => {
      console.log('User joined project');
      this._usersInProject.update(count => count + 1);
    });

    this.socket.on(WebSocketEvents.USER_LEFT_PROJECT, (data: any) => {
      console.log('User left project');
      this._usersInProject.update(count => Math.max(0, count - 1));
    });
  }

  subscribeToProject(projectId: string): void {
    if (!this.socket?.connected) {
      console.warn('Cannot subscribe: WebSocket not connected');
      return;
    }

    // Desuscribirse del proyecto anterior
    if (this.currentProjectId && this.currentProjectId !== projectId) {
      this.unsubscribeFromProject(this.currentProjectId);
    }

    this.currentProjectId = projectId;
    this.socket.emit(WebSocketEvents.SUBSCRIBE_PROJECT, projectId);
    console.log(`Subscribed to project: ${projectId}`);
  }

  unsubscribeFromProject(projectId: string): void {
    if (!this.socket?.connected) return;

    this.socket.emit(WebSocketEvents.UNSUBSCRIBE_PROJECT, projectId);
    this._usersInProject.set(0);
    console.log(`Unsubscribed from project: ${projectId}`);
  }

  // ============ Registro de callbacks ============

  onTaskCreated(callback: (payload: TaskEventPayload) => void): () => void {
    this.taskCreatedCallbacks.push(callback);
    return () => {
      const index = this.taskCreatedCallbacks.indexOf(callback);
      if (index > -1) this.taskCreatedCallbacks.splice(index, 1);
    };
  }

  onTaskUpdated(callback: (payload: TaskEventPayload) => void): () => void {
    this.taskUpdatedCallbacks.push(callback);
    return () => {
      const index = this.taskUpdatedCallbacks.indexOf(callback);
      if (index > -1) this.taskUpdatedCallbacks.splice(index, 1);
    };
  }

  onTaskDeleted(callback: (payload: TaskEventPayload) => void): () => void {
    this.taskDeletedCallbacks.push(callback);
    return () => {
      const index = this.taskDeletedCallbacks.indexOf(callback);
      if (index > -1) this.taskDeletedCallbacks.splice(index, 1);
    };
  }

  onTaskStatusChanged(callback: (payload: TaskEventPayload) => void): () => void {
    this.taskStatusChangedCallbacks.push(callback);
    return () => {
      const index = this.taskStatusChangedCallbacks.indexOf(callback);
      if (index > -1) this.taskStatusChangedCallbacks.splice(index, 1);
    };
  }

  disconnect(): void {
    if (this.currentProjectId) {
      this.unsubscribeFromProject(this.currentProjectId);
    }
    this.socket?.disconnect();
    this.socket = null;
    this._isConnected.set(false);
  }

  ngOnDestroy(): void {
    this.disconnect();
  }
}
