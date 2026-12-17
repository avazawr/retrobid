import { Test, type TestingModule } from '@nestjs/testing';
import { TypeOrmModule, getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { BidsModule } from './bids.module.js';
import { BidsService } from './bids.service.js';
import { User } from '../users/user.entity.js';
import { Auction } from '../auctions/auctions.entity.js';

describe('BidsService with a database', () => {
  let moduleRef: TestingModule;
  let bidsService: BidsService;
  let userRepository: Repository<User>;
  let auctionRepository: Repository<Auction>;

  beforeEach(async () => {
    moduleRef = await Test.createTestingModule({
      imports: [
        TypeOrmModule.forRoot({
          type: 'postgres',
          url: process.env.DATABASE_URL,
          dropSchema: true,
          autoLoadEntities: true,
          synchronize: true,
        }),
        TypeOrmModule.forFeature([User]),
        BidsModule,
      ],
    }).compile();

    bidsService = moduleRef.get(BidsService);

    userRepository = moduleRef.get<Repository<User>>(getRepositoryToken(User));

    auctionRepository = moduleRef.get<Repository<Auction>>(
      getRepositoryToken(Auction),
    );
  });

  afterEach(async () => {
    await moduleRef.close();
  });

  //creates a bid
  it('creates a bid', async () => {
    const owner = await userRepository.save(
      userRepository.create({
        username: 'owner',
        passwordHash: 'hash',
      }),
    );

    const bidder = await userRepository.save(
      userRepository.create({
        username: 'bidder',
        passwordHash: 'hash',
      }),
    );

    const auction = await auctionRepository.save(
      auctionRepository.create({
        title: 'Test auction',
        description: 'Test description',
        startingPriceInCents: 1000,
        endsAt: new Date(Date.now() + 60 * 60 * 1000),
        owner,
      }),
    );

    const bid = await bidsService.create(
      auction.id,
      { id: bidder.id, username: bidder.username },
      { amountInCents: 1500 },
    );

    expect(bid.amountInCents).toBe(1500);
    expect(bid.user_name).toBe('bidder');
    expect(bid.auctionId).toBe(auction.id);
  });

  // creates a higher bid
  it('creates a higher bid', async () => {
    const owner = await userRepository.save(
      userRepository.create({
        username: 'owner',
        passwordHash: 'hash',
      }),
    );

    const bidder1 = await userRepository.save(
      userRepository.create({
        username: 'bidder1',
        passwordHash: 'hash',
      }),
    );

    const bidder2 = await userRepository.save(
      userRepository.create({
        username: 'bidder2',
        passwordHash: 'hash',
      }),
    );

    const auction = await auctionRepository.save(
      auctionRepository.create({
        title: 'Test auction',
        description: 'Test description',
        startingPriceInCents: 1000,
        endsAt: new Date(Date.now() + 60 * 60 * 1000),
        owner,
      }),
    );

    await bidsService.create(
      auction.id,
      { id: bidder1.id, username: bidder1.username },
      { amountInCents: 1500 },
    );

    const secondBid = await bidsService.create(
      auction.id,
      { id: bidder2.id, username: bidder2.username },
      { amountInCents: 2000 },
    );

    expect(secondBid.amountInCents).toBe(2000);
    expect(secondBid.user_name).toBe('bidder2');
    expect(secondBid.auctionId).toBe(auction.id);
  });
});
