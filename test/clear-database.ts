import type { INestApplication } from '@nestjs/common';
import { DataSource } from 'typeorm';

export async function clearDatabase(app: INestApplication): Promise<void> {
  const dataSource = app.get(DataSource);

  const tables = dataSource.entityMetadatas.map(
    (entity) => `"${entity.tableName}"`,
  );

  await dataSource.query(`TRUNCATE ${tables.join(', ')} CASCADE`);
}
