import { DataSource } from 'typeorm';
import { User } from './users/user.entity.js';
import { Auction } from './auctions/auctions.entity.js';
import { Bid } from './bids/bids.entity.js';

process.loadEnvFile();

const url = process.env.MIGRATIONS_DATABASE_URL;
if (!url) {
  throw new Error('MIGRATIONS_DATABASE_URL is missing in .env');
}

export const AppDataSource = new DataSource({
  type: 'postgres',
  url,
  entities: [Auction, Bid, User],
  migrations: ['dist/migrations/*.js'],
});
