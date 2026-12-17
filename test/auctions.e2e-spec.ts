import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';
import { Repository } from 'typeorm';
import { Auction } from '../src/auctions/auctions.entity.js';
import { getRepositoryToken } from '@nestjs/typeorm';
import { clearDatabase } from './clear-database.js';

describe('Users (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule], // This pulls in the entire application tree
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();

    await clearDatabase(app);
    //auth = { Authorization: `Bearer ${await signUp(app)}` };

    // create user
    const response = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ username: 'ada', password: 'correct horse battery staple' })
      .expect(201);
  });

  afterEach(async () => {
    await app.close();
  });

  //create new auction
  it('Create new auction', async () => {
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'ada', password: 'correct horse battery staple' })
      .expect(200);

    const response = await request(app.getHttpServer())
      .post('/auctions')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .send({
        title: 'Vintage Sony PlayStation 1 Console',
        description:
          'Original Sony PlayStation 1 console in good working condition. Includes one controller, power cable and AV cable. Minor signs of use. Perfect for retro gaming collectors.',
        startingPriceInCents: 5000,
      })
      .expect(201);

    expect(response.body).toEqual({
      id: expect.any(String),
      title: 'Vintage Sony PlayStation 1 Console',
      description:
        'Original Sony PlayStation 1 console in good working condition. Includes one controller, power cable and AV cable. Minor signs of use. Perfect for retro gaming collectors.',
      startingPriceInCents: 5000,
      createdAt: expect.any(String),
      endsAt: expect.any(String),
      owner_name: 'ada',
      bidCount: 0,
      currentPriceInCents: 5000,
      status: 'open',
    });
  });

  //create new auction with errors
  it('Create new auction with errors', async () => {
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'ada', password: 'correct horse battery staple' })
      .expect(200);

    const response = await request(app.getHttpServer())
      .post('/auctions')
      .send({
        title: 'Vintage Sony PlayStation 1 Console',
        description:
          'Original Sony PlayStation 1 console in good working condition. Includes one controller, power cable and AV cable. Minor signs of use. Perfect for retro gaming collectors.',
        startingPriceInCents: 5000,
      })
      .expect(401);

    const response2 = await request(app.getHttpServer())
      .post('/auctions')
      .set('Authorization', `Bearer ${login.body.accessToken}`)

      .send({
        title: 'Vintage Sony PlayStation 1 Console',
        description:
          'Original Sony PlayStation 1 console in good working condition. Includes one controller, power cable and AV cable. Minor signs of use. Perfect for retro gaming collectors.',
        startingPriceInCents: -1,
      })
      .expect(400);

    const response3 = await request(app.getHttpServer())
      .post('/auctions')
      .set('Authorization', `Bearer ${login.body.accessToken}`)

      .send({
        title: 'Vintage Sony PlayStation 1 Console',
        description:
          'Original Sony PlayStation 1 console in good working condition. Includes one controller, power cable and AV cable. Minor signs of use. Perfect for retro gaming collectors.',
        startingPriceInCents: 5000,
        endsAt: '2025-12-10',
      })
      .expect(400);

    expect(response3.body.message).toContain('endsAt must be in the future');
  });

  //get auctions
  it('get auctions', async () => {
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'ada', password: 'correct horse battery staple' })
      .expect(200);

    await request(app.getHttpServer())
      .post('/auctions')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .send({
        title: 'Vintage Sony PlayStation 1 Console',
        description:
          'Original Sony PlayStation 1 console in good working condition. Includes one controller, power cable and AV cable. Minor signs of use. Perfect for retro gaming collectors.',
        startingPriceInCents: 5000,
      })
      .expect(201);

    const auction = await request(app.getHttpServer())
      .post('/auctions')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .send({
        title: 'Vintage Sony',
        description: 'Original Sony PlayStation 1',
        startingPriceInCents: 1000,
      })
      .expect(201);

    // Get one auction
    const singleResponse = await request(app.getHttpServer())
      .get(`/auctions/${auction.body.id}`)
      .expect(200);

    expect(singleResponse.body.id).toBe(auction.body.id);

    // test for createdAt: list an auction, read it with GET /auctions/:id, and expect Math.abs(Date.now() - Date.parse(createdAt)) to be less than 5000 milliseconds.
    const createdAt = singleResponse.body.createdAt;

    expect(Math.abs(Date.now() - Date.parse(createdAt))).toBeLessThan(5000);

    // Get all auctions
    const response = await request(app.getHttpServer())
      .get('/auctions')
      .expect(200);

    expect(response.body).toHaveLength(2);
  });

  //filter auctions by maxPriceInCents
  it('filter auctions by maxPriceInCents', async () => {
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'ada', password: 'correct horse battery staple' })
      .expect(200);

    // Auction below the limit
    await request(app.getHttpServer())
      .post('/auctions')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .send({
        title: 'Cheap auction',
        description: 'Auction below the price limit',
        startingPriceInCents: 3000,
      })
      .expect(201);

    // Auction above the limit
    await request(app.getHttpServer())
      .post('/auctions')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .send({
        title: 'Expensive auction',
        description: 'Auction above the price limit',
        startingPriceInCents: 6000,
      })
      .expect(201);

    const response = await request(app.getHttpServer())
      .get('/auctions?maxPriceInCents=5000')
      .expect(200);

    expect(response.body).toHaveLength(1);
    expect(response.body[0].title).toBe('Cheap auction');
    expect(response.body[0].currentPriceInCents).toBe(3000);
  });

  //filter auctions by status and maxPriceInCents
  it('filter auctions by status and maxPriceInCents', async () => {
    const login = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'ada', password: 'correct horse battery staple' })
      .expect(200);

    // Open auction
    await request(app.getHttpServer())
      .post('/auctions')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .send({
        title: 'Open auction',
        description: 'Open auction below the price limit',
        startingPriceInCents: 3000,
      })
      .expect(201);

    // Closed auction
    const auc = await request(app.getHttpServer())
      .post('/auctions')
      .set('Authorization', `Bearer ${login.body.accessToken}`)
      .send({
        title: 'Closed auction',
        description: 'Closed auction below the price limit',
        startingPriceInCents: 4000,
      })
      .expect(201);

    // auction is ended! ;)
    const auctionRepository = app.get<Repository<Auction>>(
      getRepositoryToken(Auction),
    );

    await auctionRepository.update(auc.body.id, {
      endsAt: new Date(Date.now() - 1000),
    });

    const response = await request(app.getHttpServer())
      .get('/auctions?status=closed&maxPriceInCents=5000')
      .expect(200);

    expect(response.body).toHaveLength(1);
    expect(response.body[0].title).toBe('Closed auction');
    expect(response.body[0].status).toBe('closed');
    expect(response.body[0].currentPriceInCents).toBe(4000);
  });

  //update  auction
  it('update and withdraw auction', async () => {
    // Register Bob
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ username: 'bob', password: 'correct horse battery staple' })
      .expect(201);

    // Login Ada
    const adaLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'ada', password: 'correct horse battery staple' })
      .expect(200);

    // Login Bob
    const bobLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'bob', password: 'correct horse battery staple' })
      .expect(200);

    // Ada creates an auction
    const auction = await request(app.getHttpServer())
      .post('/auctions')
      .set('Authorization', `Bearer ${adaLogin.body.accessToken}`)
      .send({
        title: 'Vintage Sony PlayStation 1 Console',
        description: 'Original Sony PlayStation 1',
        startingPriceInCents: 5000,
      })
      .expect(201);

    const auctionId = auction.body.id;

    // Bob tries to change Ada's auction title
    await request(app.getHttpServer())
      .patch(`/auctions/${auctionId}`)
      .set('Authorization', `Bearer ${bobLogin.body.accessToken}`)
      .send({ title: 'Changed by Bob' })
      .expect(403);

    // Ada changes her auction title
    await request(app.getHttpServer())
      .patch(`/auctions/${auctionId}`)
      .set('Authorization', `Bearer ${adaLogin.body.accessToken}`)
      .send({ title: 'Updated by Ada' })
      .expect(200);

    // Bob places a bid
    await request(app.getHttpServer())
      .post(`/auctions/${auctionId}/bids`)
      .set('Authorization', `Bearer ${bobLogin.body.accessToken}`)
      .send({ amountInCents: 6000 })
      .expect(201);

    // Ada changes her auction title
    await request(app.getHttpServer())
      .patch(`/auctions/${auctionId}`)
      .set('Authorization', `Bearer ${adaLogin.body.accessToken}`)
      .send({ title: 'Updated by Ada' })
      .expect(409);
  });

  //delete auctions
  it('delete auctions', async () => {
    // Register Bob
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ username: 'bob', password: 'correct horse battery staple' })
      .expect(201);

    // Login Ada
    const adaLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'ada', password: 'correct horse battery staple' })
      .expect(200);

    // Login Bob
    const bobLogin = await request(app.getHttpServer())
      .post('/auth/login')
      .send({ username: 'bob', password: 'correct horse battery staple' })
      .expect(200);

    // Ada creates the first auction
    const auction1 = await request(app.getHttpServer())
      .post('/auctions')
      .set('Authorization', `Bearer ${adaLogin.body.accessToken}`)
      .send({
        title: 'Auction to delete',
        description: 'This auction has no bids',
        startingPriceInCents: 5000,
      })
      .expect(201);

    // Bob tries to delete Ada's auction
    await request(app.getHttpServer())
      .delete(`/auctions/${auction1.body.id}`)
      .set('Authorization', `Bearer ${bobLogin.body.accessToken}`)
      .expect(403);

    // Ada deletes her auction
    await request(app.getHttpServer())
      .delete(`/auctions/${auction1.body.id}`)
      .set('Authorization', `Bearer ${adaLogin.body.accessToken}`)
      .expect(204);

    // Auction should no longer exist
    await request(app.getHttpServer())
      .get(`/auctions/${auction1.body.id}`)
      .expect(404);

    // Ada creates the second auction
    const auction2 = await request(app.getHttpServer())
      .post('/auctions')
      .set('Authorization', `Bearer ${adaLogin.body.accessToken}`)
      .send({
        title: 'Auction with a bid',
        description: 'This auction will receive a bid',
        startingPriceInCents: 5000,
      })
      .expect(201);

    // Bob places a bid
    await request(app.getHttpServer())
      .post(`/auctions/${auction2.body.id}/bids`)
      .set('Authorization', `Bearer ${bobLogin.body.accessToken}`)
      .send({ amountInCents: 6000 })
      .expect(201);

    // Ada tries to delete the auction with a bid
    await request(app.getHttpServer())
      .delete(`/auctions/${auction2.body.id}`)
      .set('Authorization', `Bearer ${adaLogin.body.accessToken}`)
      .expect(409);
  });
});
