# Decisiones de Arquitectura

Documento con las decisiones técnicas del proyecto y por qué se tomaron.

---

## 1. Caché del Dashboard con Redis

### El problema

El dashboard hacía 6 queries a PostgreSQL cada vez que se cargaba: contar tareas por estado, proyectos activos, tareas vencidas, etc. Con muchos usuarios esto saturaba la base de datos y tardaba más de 5 segundos.

### Opciones que consideré

- **Vistas materializadas en PostgreSQL**: Los datos están siempre actualizados pero es costoso en escrituras frecuentes.
- **Pre-calcular y guardar en CDN**: Muy rápido pero los datos quedan desactualizados.
- **Redis con TTL**: Simple, configurable, y si falla el sistema sigue funcionando con la DB.

### Qué hice

Implementé cache-aside con Redis. Primero se busca en caché, si no existe se calcula y se guarda con TTL de 30 segundos.

```typescript
async getMetrics(): Promise<DashboardMetrics> {
  const cached = await this.cache.get(CACHE_KEY);
  if (cached) return cached;

  const metrics = await this.calculateMetrics();
  await this.cache.set(CACHE_KEY, metrics, 30);
  return metrics;
}
```

También optimicé las queries para que se ejecuten en paralelo con `Promise.all()`.

### Resultado

El tiempo de respuesta bajó de +5s a menos de 200ms.

---

## 2. WebSocket para sincronización

### El problema

Dos usuarios editando el mismo proyecto no veían los cambios del otro hasta refrescar la página manualmente.

### Opciones

- **Polling cada X segundos**: Simple pero ineficiente y con latencia.
- **Server-Sent Events**: Solo va del servidor al cliente, necesitaba bidireccional.
- **Socket.io**: Bidireccional, tiene "rooms" para agrupar usuarios por proyecto, fallback automático si WebSocket no funciona.

### Implementación

Cada cliente se suscribe a una "room" por proyecto. Cuando alguien crea/edita/elimina una tarea, el servidor notifica a todos los de esa room.

```typescript
// Backend - cuando se crea una tarea
emitTaskCreated(projectId: string, task: Task): void {
  this.io.to(`project:${projectId}`).emit('task:created', task);
}

// Frontend - escuchar cambios
this.socket.on('task:created', (task) => {
  this.tasks.update(list => [...list, task]);
});
```

### Para escalar

Si hay múltiples servidores, se puede usar Redis como adaptador de Socket.io para que compartan los eventos entre instancias.

---

## 3. Arquitectura Hexagonal

### Por qué

Quería que la lógica de negocio no dependiera de la base de datos ni de frameworks específicos. Así es más fácil de testear y si algún día hay que cambiar PostgreSQL por otra cosa, solo se cambia el adaptador.

### Estructura

```
src/
├── domain/           # Entidades, value objects, interfaces de repos
├── application/      # Casos de uso (la lógica)
└── infrastructure/   # Express, TypeORM, Redis, Socket.io
```

Las interfaces de repositorio están en `domain/`, las implementaciones en `infrastructure/`. Los casos de uso solo conocen las interfaces.

```typescript
// Interface en domain
export interface ITaskRepository {
  save(task: Task): Promise<Task>;
  findById(id: string): Promise<Task | null>;
}

// Implementación en infrastructure
export class PostgresTaskRepository implements ITaskRepository {
  // usa TypeORM internamente
}

// Caso de uso - no sabe que es PostgreSQL
export class CreateTaskUseCase {
  constructor(private taskRepo: ITaskRepository) {}
}
```

---

## 4. Angular Signals en vez de NgRx

### Contexto

Angular 18 trae Signals como forma nativa de manejar estado reactivo. La otra opción era NgRx que es más completo pero también más verboso.

### Por qué Signals

Para un proyecto de este tamaño, NgRx es demasiado. Signals es más directo:

```typescript
@Injectable({ providedIn: 'root' })
export class TaskStore {
  private _tasks = signal<Task[]>([]);
  
  readonly tasks = computed(() => this._tasks());
  readonly todoTasks = computed(() => 
    this._tasks().filter(t => t.status === 'TODO')
  );
  
  addTask(task: Task) {
    this._tasks.update(list => [...list, task]);
  }
}
```

## 5. Stack elegido

| Tecnología | Por qué |
|------------|---------|
| Node.js + TypeScript | Mismo lenguaje en front y back, tipado |
| Express | Minimalista, no impone estructura |
| PostgreSQL | Relacional, ACID, buen soporte JSON |
| Redis | Caché rápida, pub/sub para WebSockets |
| Angular 18 | Requerimiento del challenge, Signals es lo nuevo |
| Tailwind | Rápido para prototipar, consistente |
| Socket.io | WebSockets con fallbacks, rooms nativas |

---

## Diagrama general

```
┌─────────────┐     HTTP/WS      ┌─────────────┐
│   Angular   │◄────────────────►│   Node.js   │
│   :4200     │                  │   :3000     │
└─────────────┘                  └──────┬──────┘
                                        │
                         ┌──────────────┼──────────────┐
                         │              │              │
                   ┌─────▼─────┐  ┌─────▼─────┐  ┌────▼────┐
                   │ PostgreSQL│  │   Redis   │  │ Socket  │
                   │   :5432   │  │   :6379   │  │ Rooms   │
                   └───────────┘  └───────────┘  └─────────┘
```
