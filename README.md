# ProjectFlow Pro

Sistema de gestión de proyectos con tablero Kanban, dashboard de métricas y sincronización en tiempo real.

## Qué resuelve

El proyecto aborda dos problemas típicos en sistemas de gestión:

1. **Dashboard lento**: Las métricas tardaban +5 segundos en cargar por múltiples queries. Se implementó caché con Redis para respuestas en menos de 200ms.

2. **Usuarios desincronizados**: Cuando varios usuarios editaban el mismo proyecto, los cambios no se reflejaban hasta refrescar. Se agregó WebSocket para actualizar automáticamente.

## Stack

- **Backend**: Node.js, Express, TypeScript, PostgreSQL, Redis, Socket.io
- **Frontend**: Angular 18, Signals, Tailwind CSS
- **Infraestructura**: Docker, Docker Compose

## Cómo ejecutar

### Con Docker (recomendado)

```bash
git clone <repo>
cd projectflow-pro

docker-compose up -d

# Cargar datos de prueba
docker-compose exec backend npm run seed
```

### Manual

```bash
# Backend
cd backend
npm install
npm run dev

# Frontend (otra terminal)
cd frontend
npm install
npm start
```

**URLs:**
- Frontend: http://localhost:4200
- API: http://localhost:3000
- Health: http://localhost:3000/health

## Estructura

```
backend/
├── src/
│   ├── domain/           # Entidades y reglas de negocio
│   ├── application/      # Casos de uso
│   └── infrastructure/   # Base de datos, caché, controllers

frontend/
├── src/app/
│   ├── core/            # Servicios y stores
│   ├── features/        # Páginas (dashboard, kanban, proyectos)
│   └── shared/          # Componentes comunes
```

## API

### Dashboard
- `GET /api/v1/dashboard/metrics` - Métricas con caché

### Proyectos
- `GET /api/v1/projects` - Listar
- `POST /api/v1/projects` - Crear
- `PUT /api/v1/projects/:id` - Actualizar
- `DELETE /api/v1/projects/:id` - Eliminar

### Tareas
- `GET /api/v1/tasks/project/:projectId` - Por proyecto
- `POST /api/v1/tasks` - Crear
- `PUT /api/v1/tasks/:id` - Actualizar
- `PATCH /api/v1/tasks/:id/status` - Cambiar estado
- `DELETE /api/v1/tasks/:id` - Eliminar

## WebSocket

```typescript
// Suscribirse a un proyecto
socket.emit('subscribe:project', projectId);

// Escuchar cambios
socket.on('task:created', (data) => { ... });
socket.on('task:updated', (data) => { ... });
socket.on('task:status-changed', (data) => { ... });
```

