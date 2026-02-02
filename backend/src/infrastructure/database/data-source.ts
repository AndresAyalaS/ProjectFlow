import { DataSource } from 'typeorm';
import { TaskEntity, ProjectEntity, UserEntity } from './entities';

export const createDataSource = (): DataSource => {
  return new DataSource({
    type: 'postgres',
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT || '5432', 10),
    username: process.env.DB_USERNAME || 'projectflow',
    password: process.env.DB_PASSWORD || 'projectflow_secret',
    database: process.env.DB_DATABASE || 'projectflow_db',
    entities: [TaskEntity, ProjectEntity, UserEntity],
    synchronize: process.env.NODE_ENV !== 'production', // Solo en desarrollo
    logging: process.env.NODE_ENV === 'development',
    ssl: process.env.NODE_ENV === 'production' ? { rejectUnauthorized: false } : false,
  });
};
