import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Bid } from './bids.entity.js';
import { AuthUser } from '../auth/auth.types.js';
import { CreateBidDto } from './dto/create-bid.dto.js';
import { User } from '../users/user.entity.js';
import { Auction } from '../auctions/auctions.entity.js';
import { AuctionsService } from '../auctions/auctions.service.js';

@Injectable()
export class BidsService {
  constructor(
    @InjectRepository(Bid)
    private readonly bids: Repository<Bid>,
    private readonly auctionsService: AuctionsService,
  ) {}

  // findHighestBid by auctionId
  private async findHighestBid(auctionId: string): Promise<Bid | null> {
    return this.bids.findOne({
      where: {
        auction: { id: auctionId },
      },
      order: {
        amountInCents: 'DESC',
      },
    });
  }

  // create
  async create(auctionId: string, user: AuthUser, bid_payload: CreateBidDto) {
    // get auction
    const auction = await this.auctionsService.findById(auctionId);

    // Check if auction has ended
    if (auction.endsAt <= new Date()) {
      throw new ConflictException('Auction has ended');
    }

    // Check if user is the owner
    if (auction.owner.id === user.id) {
      throw new ForbiddenException('You cannot bid on your own auction');
    }

    // Check starting price
    if (bid_payload.amountInCents < auction.startingPriceInCents) {
      throw new BadRequestException(
        'Bid must not be lower than the starting price',
      );
    }
    // Check highest bid
    const highestBid = await this.findHighestBid(auctionId);
    if (highestBid && bid_payload.amountInCents <= highestBid.amountInCents) {
      throw new ConflictException(
        'Bid must be higher than the current highest bid',
      );
    }

    const new_bid: Bid = this.bids.create(bid_payload);
    // add user
    new_bid.user = { id: user.id } as User;
    new_bid.auction = auction;

    const savedBid = await this.bids.save(new_bid);

    return {
      ...savedBid,
      user_name: user.username,
      auctionId: auctionId,
    };
  }

  async findByAuction(auctionId: string): Promise<Bid[]> {
    // check if auction exists
    await this.auctionsService.findById(auctionId);

    return this.bids.find({
      where: {
        auction: { id: auctionId },
      },
      order: {
        amountInCents: 'DESC',
      },
    });
  }
}
