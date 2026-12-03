import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Auction } from './auctions.entity.js';
import { Bid } from '../bids/bids.entity.js';
import { Repository } from 'typeorm';
import { CreateAuctionDto } from './dto/create-auction.dto.js';
import { AuthUser } from '../auth/auth.types.js';
import { User } from '../users/user.entity.js';

export type AuctionWithStats = Auction & {
  currentPriceInCents: number;
  bidCount: number;
};

export type AuctionStatus = 'open' | 'closed';

@Injectable()
export class AuctionsService {
  constructor(
    @InjectRepository(Auction)
    private readonly auctions: Repository<Auction>,
    @InjectRepository(Bid)
    private readonly bids: Repository<Bid>,
  ) {}

  private async getBidCount(auctionId: string): Promise<number> {
    return this.bids.count({
      where: {
        auction: { id: auctionId },
      },
    });
  }
  private async getCurrentPrice(auction: Auction): Promise<number> {
    const highestBid = await this.bids.findOne({
      where: {
        auction: { id: auction.id },
      },
      order: {
        amountInCents: 'DESC',
      },
    });

    return highestBid?.amountInCents ?? auction.startingPriceInCents;
  }

  private async addStats(auction: Auction): Promise<AuctionWithStats> {
    const [bidCount, currentPriceInCents] = await Promise.all([
      this.getBidCount(auction.id),
      this.getCurrentPrice(auction),
    ]);

    return {
      ...auction,
      bidCount,
      currentPriceInCents,
    };
  }

  // create
  async create(auction: CreateAuctionDto, owner: AuthUser) {
    const new_auction: Auction = this.auctions.create(auction);

    // add owner and End date (3 days)
    new_auction.owner = { id: owner.id } as User;

    if (!new_auction.endsAt) {
      new_auction.endsAt = new Date();
      new_auction.endsAt.setDate(new_auction.endsAt.getDate() + 3);
    }

    const savedAuction = await this.auctions.save(new_auction);

    return {
      ...savedAuction,
      owner_name: owner.username,
      currentPriceInCents: savedAuction.startingPriceInCents,
      bidCount: 0,
    };
  }

  private async getAllBidStats(): Promise<
    Map<string, { bidCount: number; currentPriceInCents: number }>
  > {
    const rows = await this.bids
      .createQueryBuilder('bid')
      .innerJoin('bid.auction', 'auction')
      .select('auction.id', 'auctionId')
      .addSelect('COUNT(bid.id)', 'bidCount')
      .addSelect('MAX(bid.amountInCents)', 'currentPriceInCents')
      .groupBy('auction.id')
      .getRawMany();

    return new Map(
      rows.map((row) => [
        row.auctionId,
        {
          bidCount: Number(row.bidCount),
          currentPriceInCents: Number(row.currentPriceInCents),
        },
      ]),
    );
  }

  async getAllAuctions(status?: AuctionStatus): Promise<AuctionWithStats[]> {
    const now = new Date();

    console.log('STATUS:', status);
    // status
    const query = this.auctions
      .createQueryBuilder('auction')
      .leftJoinAndSelect('auction.owner', 'owner');

    if (status === 'closed') {
      query
        .where('auction.endsAt <= :now', { now })
        .orderBy('auction.endsAt', 'DESC');
    } else {
      query
        .where('auction.endsAt > :now', { now })
        .orderBy('auction.endsAt', 'ASC');
    }

    const auctions = await query.getMany();

    const stats = await this.getAllBidStats();

    return auctions.map((auction) => {
      const bidStats = stats.get(auction.id);

      return {
        ...auction,
        bidCount: bidStats?.bidCount ?? 0,
        currentPriceInCents:
          bidStats?.currentPriceInCents ?? auction.startingPriceInCents,
      };
    });
  }

  // findById
  async findById(id: string): Promise<AuctionWithStats> {
    const auction = await this.auctions.findOne({
      where: { id },
      relations: {
        owner: true,
      },
    });

    if (!auction) {
      throw new NotFoundException(`Auction with ID ${id} not found`);
    }
    return this.addStats(auction);
  }
}
