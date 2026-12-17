import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Auction } from '../src/auctions/auctions.entity.js';
import { clearDatabase } from './clear-database.js';

describe('Users (e2e)', () => {
  let app: INestApplication<App>;
  let auctionId: string;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();

    await clearDatabase(app);

    // Register auction owner
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        username: 'ada',
        password: 'correct horse battery staple',
      })
      .expect(201);

    // Login as auction owner
    const ownerLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        username: 'ada',
        password: 'correct horse battery staple',
      })
      .expect(200);

    // Create auction
    const auctionResponse = await request(app.getHttpServer())
      .post('/auctions')
      .set('Authorization', `Bearer ${ownerLogin.body.accessToken}`)
      .send({
        title: 'Vintage Sony PlayStation 1 Console',
        description:
          'Original Sony PlayStation 1 console in good working condition. Includes one controller, power cable and AV cable. Minor signs of use. Perfect for retro gaming collectors.',
        startingPriceInCents: 5000,
      })
      .expect(201);

    auctionId = auctionResponse.body.id;
  });

  afterEach(async () => {
    await app.close();
  });

  it('Create new bid', async () => {
    // Login as auction owner
    const ownerLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        username: 'ada',
        password: 'correct horse battery staple',
      })
      .expect(200);

    // Try to bid on own auction
    await request(app.getHttpServer())
      .post(`/auctions/${auctionId}/bids`)
      .set('Authorization', `Bearer ${ownerLogin.body.accessToken}`)
      .send({ amountInCents: 6000 })
      .expect(403);

    // Register another user
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({
        username: 'grace',
        password: 'another correct horse battery staple',
      })
      .expect(201);

    // Login as another user
    const bidderLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({
        username: 'grace',
        password: 'another correct horse battery staple',
      })
      .expect(200);

    const token = bidderLogin.body.accessToken;

    // Bid below starting price
    await request(app.getHttpServer())
      .post(`/auctions/${auctionId}/bids`)
      .set('Authorization', `Bearer ${token}`)
      .send({ amountInCents: 4000 })
      .expect(400);

    // Bid on auction with invalid ID
    await request(app.getHttpServer())
      .post('/auctions/00000000-0000-4000-8000-000000000000/bids')
      .set('Authorization', `Bearer ${token}`)
      .send({ amountInCents: 6000 })
      .expect(404);

    // First valid bid
    const firstBid = await request(app.getHttpServer())
      .post(`/auctions/${auctionId}/bids`)
      .set('Authorization', `Bearer ${token}`)
      .send({ amountInCents: 6000 })
      .expect(201);

    expect(firstBid.body.amountInCents).toBe(6000);
    expect(firstBid.body.auctionId).toBe(auctionId);

    // Bid lower than the highest bid
    await request(app.getHttpServer())
      .post(`/auctions/${auctionId}/bids`)
      .set('Authorization', `Bearer ${token}`)
      .send({ amountInCents: 5500 })
      .expect(409);

    // Second valid bid
    const secondBid = await request(app.getHttpServer())
      .post(`/auctions/${auctionId}/bids`)
      .set('Authorization', `Bearer ${token}`)
      .send({ amountInCents: 7000 })
      .expect(201);

    expect(secondBid.body.amountInCents).toBe(7000);
    expect(secondBid.body.auctionId).toBe(auctionId);

    // auction is ended! ;)
    const auctionRepository = app.get<Repository<Auction>>(
      getRepositoryToken(Auction),
    );

    await auctionRepository.update(auctionId, {
      endsAt: new Date(Date.now() - 1000),
    });

    // expect(409)
    await request(app.getHttpServer())
      .post(`/auctions/${auctionId}/bids`)
      .set('Authorization', `Bearer ${token}`)
      .send({ amountInCents: 8000 })
      .expect(409);
  });
});
