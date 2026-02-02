import { Server as SocketServer, Socket } from 'socket.io';
import { Server as HttpServer } from 'http';
import { Logger } from '../logging/Logger';
import { TaskResponseDTO, ProjectResponseDTO } from '../../application/dtos';

export enum WebSocketEvents {
  // Eventos de conexión
  CONNECTION = 'connection',
  DISCONNECT = 'disconnect',
  
  // Eventos de tareas
  TASK_CREATED = 'task:created',
  TASK_UPDATED = 'task:updated',
  TASK_DELETED = 'task:deleted',
  TASK_STATUS_CHANGED = 'task:status-changed',
  TASK_MOVED = 'task:moved',
  
  // Eventos de proyectos
  PROJECT_CREATED = 'project:created',
  PROJECT_UPDATED = 'project:updated',
  PROJECT_DELETED = 'project:deleted',
  
  // Eventos de presencia
  USER_JOINED_PROJECT = 'user:joined-project',
  USER_LEFT_PROJECT = 'user:left-project',
  
  // Subscripciones
  SUBSCRIBE_PROJECT = 'subscribe:project',
  UNSUBSCRIBE_PROJECT = 'unsubscribe:project',
}

export interface TaskEventPayload {
  taskId: string;
  projectId: string;
  task: TaskResponseDTO;
  previousStatus?: string;
  newStatus?: string;
  userId: string;
  timestamp: string;
}

export interface ProjectEventPayload {
  projectId: string;
  project: ProjectResponseDTO;
  userId: string;
  timestamp: string;
}

// WebSocket pub/sub con rooms por proyecto
export class WebSocketService {
  private io: SocketServer;
  private logger: Logger;
  private connectedUsers: Map<string, Set<string>> = new Map(); // projectId -> Set<socketId>

  constructor(httpServer: HttpServer, logger: Logger, corsOrigin: string) {
    this.logger = logger;

    this.io = new SocketServer(httpServer, {
      cors: {
        origin: corsOrigin,
        methods: ['GET', 'POST'],
        credentials: true,
      },
      pingTimeout: 60000,
      pingInterval: 25000,
    });

    this.setupEventHandlers();
  }

  private setupEventHandlers(): void {
    this.io.on(WebSocketEvents.CONNECTION, (socket: Socket) => {
      this.logger.info('Client connected', { socketId: socket.id });

      // Handler: Suscribirse a un proyecto
      socket.on(WebSocketEvents.SUBSCRIBE_PROJECT, (projectId: string) => {
        this.handleSubscribeProject(socket, projectId);
      });

      // Handler: Desuscribirse de un proyecto
      socket.on(WebSocketEvents.UNSUBSCRIBE_PROJECT, (projectId: string) => {
        this.handleUnsubscribeProject(socket, projectId);
      });

      // Handler: Desconexión
      socket.on(WebSocketEvents.DISCONNECT, (reason: string) => {
        this.handleDisconnect(socket, reason);
      });
    });
  }

  private handleSubscribeProject(socket: Socket, projectId: string): void {
    const roomName = this.getProjectRoom(projectId);
    socket.join(roomName);

    // Rastrear usuarios conectados por proyecto
    if (!this.connectedUsers.has(projectId)) {
      this.connectedUsers.set(projectId, new Set());
    }
    this.connectedUsers.get(projectId)!.add(socket.id);

    this.logger.info('Client subscribed to project', {
      socketId: socket.id,
      projectId,
      totalInRoom: this.connectedUsers.get(projectId)!.size,
    });

    // Notificar a otros en la room
    socket.to(roomName).emit(WebSocketEvents.USER_JOINED_PROJECT, {
      projectId,
      socketId: socket.id,
      timestamp: new Date().toISOString(),
    });
  }

  private handleUnsubscribeProject(socket: Socket, projectId: string): void {
    const roomName = this.getProjectRoom(projectId);
    socket.leave(roomName);

    if (this.connectedUsers.has(projectId)) {
      this.connectedUsers.get(projectId)!.delete(socket.id);
    }

    this.logger.info('Client unsubscribed from project', {
      socketId: socket.id,
      projectId,
    });

    // Notificar a otros en la room
    socket.to(roomName).emit(WebSocketEvents.USER_LEFT_PROJECT, {
      projectId,
      socketId: socket.id,
      timestamp: new Date().toISOString(),
    });
  }

  private handleDisconnect(socket: Socket, reason: string): void {
    this.logger.info('Client disconnected', { socketId: socket.id, reason });

    // Limpiar de todas las rooms
    this.connectedUsers.forEach((sockets, projectId) => {
      if (sockets.has(socket.id)) {
        sockets.delete(socket.id);
        
        // Notificar a otros en la room
        const roomName = this.getProjectRoom(projectId);
        this.io.to(roomName).emit(WebSocketEvents.USER_LEFT_PROJECT, {
          projectId,
          socketId: socket.id,
          timestamp: new Date().toISOString(),
        });
      }
    });
  }

  emitTaskCreated(payload: TaskEventPayload): void {
    const roomName = this.getProjectRoom(payload.projectId);
    this.io.to(roomName).emit(WebSocketEvents.TASK_CREATED, payload);
    this.logger.debug('Emitted task:created', { projectId: payload.projectId });
  }

  emitTaskUpdated(payload: TaskEventPayload): void {
    const roomName = this.getProjectRoom(payload.projectId);
    this.io.to(roomName).emit(WebSocketEvents.TASK_UPDATED, payload);
    this.logger.debug('Emitted task:updated', { projectId: payload.projectId });
  }

  emitTaskStatusChanged(payload: TaskEventPayload): void {
    const roomName = this.getProjectRoom(payload.projectId);
    this.io.to(roomName).emit(WebSocketEvents.TASK_STATUS_CHANGED, payload);
    this.logger.debug('Emitted task:status-changed', {
      projectId: payload.projectId,
      taskId: payload.taskId,
      from: payload.previousStatus,
      to: payload.newStatus,
    });
  }

  emitTaskDeleted(payload: TaskEventPayload): void {
    const roomName = this.getProjectRoom(payload.projectId);
    this.io.to(roomName).emit(WebSocketEvents.TASK_DELETED, payload);
    this.logger.debug('Emitted task:deleted', { projectId: payload.projectId });
  }

  emitProjectUpdated(payload: ProjectEventPayload): void {
    const roomName = this.getProjectRoom(payload.projectId);
    this.io.to(roomName).emit(WebSocketEvents.PROJECT_UPDATED, payload);
    this.logger.debug('Emitted project:updated', { projectId: payload.projectId });
  }

  getConnectedClientsCount(projectId: string): number {
    return this.connectedUsers.get(projectId)?.size ?? 0;
  }

  private getProjectRoom(projectId: string): string {
    return `project:${projectId}`;
  }

  async close(): Promise<void> {
    return new Promise((resolve) => {
      this.io.close(() => {
        this.logger.info('WebSocket server closed');
        resolve();
      });
    });
  }
}
