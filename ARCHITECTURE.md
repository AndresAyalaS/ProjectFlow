# Arquitectura Cloud - 10K Usuarios

Propuesta de deployment en AWS para escalar el sistema.

---

## Vista General

```
Usuarios ──────► ProjectFlow Pro
                      │
                      ├── Dashboard (métricas)
                      ├── Kanban (tareas)
                      └── WebSocket (tiempo real)
```

---

## Infraestructura AWS

```
                                    ┌─────────────────┐
                                    │   CloudFront    │
                                    │   (CDN)         │
                                    └────────┬────────┘
                                             │
                                             ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                              VPC                                            │
│                                                                             │
│   ┌─────────────┐        ┌─────────────────────────────────────────┐        │
│   │             │        │         Application Load Balancer       │        │
│   │   S3        │        │         (ALB)                           │        │
│   │   Bucket    │        └──────────────────┬──────────────────────┘        │
│   │             │                           │                               │
│   │  Frontend   │                           │                               │
│   │  (Angular)  │                           ▼                               │
│   │             │        ┌─────────────────────────────────────────┐        │
│   └─────────────┘        │           ECS Fargate / EKS             │        │
│                          │                                         │        │
│                          │  ┌─────────┐ ┌─────────┐ ┌─────────┐    │        │
│                          │  │ Backend │ │ Backend │ │ Backend │    │        │
│                          │  │ Node.js │ │ Node.js │ │ Node.js │    │        │
│                          │  │   #1    │ │   #2    │ │   #3    │    │        │
│                          │  └────┬────┘ └────┬────┘ └────┬────┘    │        │
│                          │       │           │           │         │        │
│                          └───────┼───────────┼───────────┼─────────┘        │
│                                  │           │           │                  │
│                                  └─────────┬─┴───────────┘                  │
│                                            │                                │
│                          ┌─────────────────┼─────────────────┐              │
│                          │                 │                 │              │
│                          ▼                 ▼                 ▼              │
│                   ┌────────────┐    ┌────────────┐    ┌────────────┐        │
│                   │            │    │            │    │            │        │
│                   │ ElastiCache│    │    RDS     │    │ ElastiCache│        │
│                   │  (Redis)   │    │ PostgreSQL │    │  (Redis)   │        │
│                   │            │    │            │    │            │        │
│                   │   Cache    │    │  Primary   │    │  Pub/Sub   │        │
│                   │            │    │  + Replica │    │ WebSocket  │        │
│                   └────────────┘    └────────────┘    └────────────┘        │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Por qué esta configuración

| Componente | Servicio | Para qué lo uso |
|------------|----------|-----------------|
| CDN | CloudFront | Cachear el frontend, menos latencia |
| Frontend | S3 | Servir archivos estáticos |
| Load Balancer | ALB | Distribuir tráfico entre backends |
| Backend | ECS Fargate | Contenedores que escalan solos |
| Cache | ElastiCache Redis | Dashboard rápido (el problema 1) |
| DB | RDS PostgreSQL | Datos, con una réplica para lecturas |
| Pub/Sub | ElastiCache Redis | Sincronizar WebSocket entre instancias (problema 2) |

---

## Dentro del Backend

Cada instancia tiene tres capas:

```
HTTP (Controllers)
       ↓
Application (Use Cases)  
       ↓
Infrastructure (Redis, TypeORM, Socket.io)
       ↓
   ┌───┴───┐
Redis    Postgres
```

---

## Cómo fluyen los requests

**Dashboard (con cache):**
```
Usuario → CloudFront → ALB → Backend → Redis (HIT) → respuesta <200ms
```

**Cuando alguien edita una tarea:**
```
Usuario A edita tarea
       ↓
   Backend #1 → publica en Redis
                     ↓
          Redis notifica a todos los backends
                     ↓
   Backend #1, #2, #3 → envían a sus usuarios conectados
```

El truco está en Redis Pub/Sub. Sin eso, si un usuario está conectado al Backend #2 y otro edita desde el #1, nunca se enteraría.

---

## Números

| Métrica | Valor |
|---------|-------|
| Requests/seg | ~500 |
| Conexiones WebSocket | 10,000 |
| Instancias backend | 5-10 |
| vCPU por instancia | 2 |
| RAM por instancia | 4 GB |

**Auto-scaling:** arranca con 3 instancias, sube hasta 20 si CPU pasa de 70%.

**Base de datos:** RDS db.r6g.large con una réplica de lectura. Pool de 20 conexiones por backend = ~200 conexiones totales.

**Redis:** dos instancias r6g.medium, una para cache y otra para pub/sub.

---

## Si fuera Azure

| En vez de... | Usaría... |
|--------------|-----------|
| CloudFront | Azure CDN |
| S3 | Blob Storage |
| ALB | Application Gateway |
| ECS Fargate | Container Apps |
| RDS | Azure Database for PostgreSQL |
| ElastiCache | Azure Cache for Redis |

---

## Qué monitorear

- CPU y memoria de cada instancia
- Latencia P99 (debería estar bajo 500ms)
- Errores por minuto
- Conexiones WebSocket activas
- Cache hit rate en Redis

Alertas si: CPU > 80%, errores > 10/min, latencia > 500ms.
