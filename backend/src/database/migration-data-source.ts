import { existsSync } from 'node:fs';
import { DataSource } from 'typeorm';
import { validateEnvironment } from '../config/environment.js';
import { createDatabaseOptions } from './database-options.js';

// Utilisé par les commandes `npm run migration:*`, en dehors de NestJS.
if (existsSync('.env')) process.loadEnvFile('.env');

export default new DataSource(
  createDatabaseOptions(validateEnvironment(process.env)),
);
