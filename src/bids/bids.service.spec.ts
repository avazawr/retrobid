import { Test, TestingModule } from '@nestjs/testing';
import { BidsService } from './bids.service.js';
import { Bid } from './bids.entity.js';
import type { Repository } from 'typeorm';
import { getRepositoryToken } from '@nestjs/typeorm';
import { AuctionsService } from '../auctions/auctions.service.js';
import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { ForbiddenException } from '@nestjs/common';
import { Auction } from '../auctions/auctions.entity.js';

const bids = {
  findOne: vi.fn(),
  create: vi.fn(),
  save: vi.fn(),
} satisfies Partial<Repository<Bid>>;

const auctionsService = {
  findById: vi.fn(),
} satisfies Partial<AuctionsService>;

const user = {
  id: 'user-id',
  username: 'testuser',
};

const bid_payload = {
  amountInCents: 5000,
};

describe('BidsService', () => {
  let service: BidsService;

  beforeEach(async () => {
    vi.resetAllMocks();

    const moduleRef = await Test.createTestingModule({
      providers: [
        BidsService,
        { provide: getRepositoryToken(Bid), useValue: bids },
        { provide: AuctionsService, useValue: auctionsService },
      ],
    }).compile();

    service = moduleRef.get(BidsService);
  });

  //throws a NotFoundException for an unknown auction
  it('throws a NotFoundException for an unknown auction', async () => {
    auctionsService.findById.mockRejectedValue(new NotFoundException());

    await expect(service.create('unknown', user, bid_payload)).rejects.toThrow(
      NotFoundException,
    );

    expect(bids.save).not.toHaveBeenCalled();
  });

  //throws a ForbiddenException when bidding on own auction
  it('throws a ForbiddenException when bidding on own auction', async () => {
    auctionsService.findById.mockResolvedValue({
      endsAt: new Date(Date.now() + 60_000),
      owner: { id: user.id },
    } as Auction);

    await expect(
      service.create('auction-id', user, bid_payload),
    ).rejects.toThrow(ForbiddenException);

    expect(bids.findOne).not.toHaveBeenCalled();
    expect(bids.save).not.toHaveBeenCalled();
  });

  //throws a ConflictException when auction has ended
  it('throws a ConflictException when auction has ended', async () => {
    auctionsService.findById.mockResolvedValue({
      endsAt: new Date(Date.now() - 60_000),
      owner: { id: 'another-user' },
    } as Auction);

    await expect(
      service.create('auction-id', user, bid_payload),
    ).rejects.toThrow(ConflictException);

    expect(bids.findOne).not.toHaveBeenCalled();
    expect(bids.save).not.toHaveBeenCalled();
  });

  //throws a BadRequestException when bid is below starting price
  it('throws a BadRequestException when bid is below starting price', async () => {
    auctionsService.findById.mockResolvedValue({
      endsAt: new Date(Date.now() + 60_000),
      owner: { id: 'another-user' },
      startingPriceInCents: 6000,
    } as Auction);

    await expect(
      service.create('auction-id', user, bid_payload),
    ).rejects.toThrow(BadRequestException);

    expect(bids.findOne).not.toHaveBeenCalled();
    expect(bids.save).not.toHaveBeenCalled();
  });

  //throws a ConflictException when bid is not higher than the highest bid
  it('throws a ConflictException when bid is not higher than the highest bid', async () => {
    auctionsService.findById.mockResolvedValue({
      endsAt: new Date(Date.now() + 60_000),
      owner: { id: 'another-user' },
      startingPriceInCents: 1000,
    } as Auction);

    bids.findOne.mockResolvedValue({
      amountInCents: 5000,
    } as Bid);

    await expect(
      service.create('auction-id', user, bid_payload),
    ).rejects.toThrow(ConflictException);

    expect(bids.save).not.toHaveBeenCalled();
  });

  // creates a bid successfully
  it('creates a bid successfully', async () => {
    const auction = {
      id: 'auction-id',
      endsAt: new Date(Date.now() + 60_000),
      owner: { id: 'another-user' },
      startingPriceInCents: 1000,
    } as Auction;

    const newBid = {} as Bid;

    const savedBid = {
      id: 'bid-id',
      amountInCents: 5000,
      user: { id: user.id },
      auction,
    };

    auctionsService.findById.mockResolvedValue(auction);
    bids.findOne.mockResolvedValue(null);
    bids.create.mockReturnValue(newBid);
    bids.save.mockResolvedValue(savedBid as Bid);

    const result = await service.create('auction-id', user, bid_payload);

    expect(bids.create).toHaveBeenCalledWith(bid_payload);
    expect(bids.save).toHaveBeenCalledWith(newBid);
    expect(newBid.user.id).toBe(user.id);
    expect(newBid.auction).toBe(auction);
    expect(result).toEqual({
      ...savedBid,
      user_name: user.username,
      auctionId: 'auction-id',
    });
  });
});
