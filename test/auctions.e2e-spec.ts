import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

describe('Users (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppModule], // This pulls in the entire application tree
    }).compile();

    app = moduleRef.createNestApplication();
    await app.init();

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

    // Get all auctions
    const response = await request(app.getHttpServer())
      .get('/auctions')
      .expect(200);

    expect(response.body).toHaveLength(2);
  });
});
