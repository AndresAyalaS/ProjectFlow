import 'reflect-metadata';
import dotenv from 'dotenv';
import { createDataSource } from '../data-source';
import { UserEntity, ProjectEntity, TaskEntity } from '../entities';
import { v4 as uuidv4 } from 'uuid';

dotenv.config();

async function seed() {
  console.log('Starting database seed...');

  const dataSource = createDataSource();
  await dataSource.initialize();
  console.log('Database connected');

  const userRepo = dataSource.getRepository(UserEntity);
  const projectRepo = dataSource.getRepository(ProjectEntity);
  const taskRepo = dataSource.getRepository(TaskEntity);

  // Limpiar datos existentes usando query builder
  await taskRepo.createQueryBuilder().delete().from(TaskEntity).execute();
  await projectRepo.createQueryBuilder().delete().from(ProjectEntity).execute();
  await userRepo.createQueryBuilder().delete().from(UserEntity).execute();
  console.log('Existing data cleared');

  // Crear usuarios
  const users: UserEntity[] = [
    { id: uuidv4(), email: 'ana@projectflow.com', name: 'Ana García', createdAt: new Date(), updatedAt: new Date() },
    { id: uuidv4(), email: 'carlos@projectflow.com', name: 'Carlos Rodríguez', createdAt: new Date(), updatedAt: new Date() },
    { id: uuidv4(), email: 'maria@projectflow.com', name: 'María López', createdAt: new Date(), updatedAt: new Date() },
    { id: uuidv4(), email: 'jose@projectflow.com', name: 'José Martínez', createdAt: new Date(), updatedAt: new Date() },
  ];

  await userRepo.save(users);
  console.log(`Created ${users.length} users`);

  // Crear proyectos
  const projects: ProjectEntity[] = [
    {
      id: uuidv4(),
      name: 'Rediseño del Sitio Web',
      description: 'Renovación completa del sitio web de la empresa con diseño moderno',
      ownerId: users[0].id,
      teamMemberIds: [users[1].id, users[2].id],
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: uuidv4(),
      name: 'Desarrollo de App Móvil',
      description: 'Aplicación nativa iOS y Android para interacción con clientes',
      ownerId: users[1].id,
      teamMemberIds: [users[0].id, users[3].id],
      createdAt: new Date(),
      updatedAt: new Date(),
    },
    {
      id: uuidv4(),
      name: 'Integración de APIs',
      description: 'Integrar APIs de terceros para pagos y envíos',
      ownerId: users[2].id,
      teamMemberIds: [users[0].id, users[1].id, users[3].id],
      createdAt: new Date(),
      updatedAt: new Date(),
    },
  ];

  await projectRepo.save(projects);
  console.log(`Created ${projects.length} projects`);

  // Crear tareas - muchas para simular el problema de rendimiento
  const statuses = ['TODO', 'IN_PROGRESS', 'IN_REVIEW', 'DONE'];
  const priorities = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];
  const taskTemplates = [
    'Diseñar layout de página principal',
    'Implementar autenticación de usuarios',
    'Crear esquema de base de datos',
    'Escribir pruebas unitarias',
    'Configurar pipeline CI/CD',
    'Revisar pull request',
    'Corregir bug de navegación',
    'Optimizar imágenes',
    'Agregar soporte modo oscuro',
    'Implementar función de búsqueda',
    'Crear documentación de API',
    'Configurar monitoreo',
    'Optimización de rendimiento',
    'Auditoría de seguridad',
    'Pruebas de aceptación de usuario',
  ];

  const taskDescriptions = [
    'Diseñar y maquetar la estructura visual',
    'Implementar sistema de login y registro',
    'Definir tablas y relaciones de la BD',
    'Crear tests automatizados para el código',
    'Automatizar el proceso de despliegue',
    'Revisar cambios propuestos en el código',
    'Solucionar problema de navegación',
    'Reducir tamaño de imágenes para mejor carga',
    'Implementar tema oscuro en la aplicación',
    'Desarrollar buscador con filtros avanzados',
    'Documentar endpoints y ejemplos de uso',
    'Implementar alertas y métricas del sistema',
    'Mejorar tiempos de respuesta y carga',
    'Revisar vulnerabilidades de seguridad',
    'Validar funcionalidades con usuarios finales',
  ];

  const tasks: TaskEntity[] = [];
  const now = new Date();

  for (const project of projects) {
    // Crear 30-50 tareas por proyecto para simular volumen
    const taskCount = Math.floor(Math.random() * 21) + 30;

    for (let i = 0; i < taskCount; i++) {
      const status = statuses[Math.floor(Math.random() * statuses.length)];
      const priority = priorities[Math.floor(Math.random() * priorities.length)];
      const templateIndex = Math.floor(Math.random() * taskTemplates.length);
      const template = taskTemplates[templateIndex];
      const description = taskDescriptions[templateIndex];
      
      // Algunas tareas con fecha de vencimiento pasada (para probar overdue)
      const dueDate = new Date(now);
      dueDate.setDate(dueDate.getDate() + Math.floor(Math.random() * 30) - 10);

      tasks.push({
        id: uuidv4(),
        title: `${template} #${i + 1}`,
        description: `${description} - ${project.name}`,
        status,
        priority,
        projectId: project.id,
        assigneeId: users[Math.floor(Math.random() * users.length)].id,
        dueDate: Math.random() > 0.3 ? dueDate : undefined,
        createdAt: new Date(now.getTime() - Math.random() * 30 * 24 * 60 * 60 * 1000),
        updatedAt: new Date(),
      });
    }
  }

  await taskRepo.save(tasks);
  console.log(`Created ${tasks.length} tasks`);

  // Estadísticas
  const stats = {
    totalTasks: tasks.length,
    byStatus: {
      TODO: tasks.filter(t => t.status === 'TODO').length,
      IN_PROGRESS: tasks.filter(t => t.status === 'IN_PROGRESS').length,
      IN_REVIEW: tasks.filter(t => t.status === 'IN_REVIEW').length,
      DONE: tasks.filter(t => t.status === 'DONE').length,
    },
    overdue: tasks.filter(t => t.dueDate && t.dueDate < now && t.status !== 'DONE').length,
  };

  console.log('\nSeed Statistics:');
  console.log(JSON.stringify(stats, null, 2));

  await dataSource.destroy();
  console.log('\nSeed completed successfully!');
}

seed().catch((error) => {
  console.error('Seed failed:', error);
  process.exit(1);
});
