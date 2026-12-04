import {
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Auction } from './auctions.entity.js';
import { Bid } from '../bids/bids.entity.js';
import { Repository } from 'typeorm';
import { CreateAuctionDto } from './dto/create-auction.dto.js';
import { AuthUser } from '../auth/auth.types.js';
import { User } from '../users/user.entity.js';
import { UpdateAuctionDto } from './dto/update-auction.dto.js';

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
  // update
  async update(
    id: string,
    user: AuthUser,
    auction_peyload: UpdateAuctionDto,
  ): Promise<Auction> {
    const auction = await this.auctions.findOne({
      where: { id },
      relations: {
        owner: true,
      },
    });
    if (!auction) {
      throw new NotFoundException(`Auction with ID ${id} not found`);
    }

    // not owner
    if (auction.owner.id !== user.id) {
      throw new ForbiddenException('Only the owner may edit this auction');
    }
    // 409 once the auction has at least one bid
    const bidCount = await this.getBidCount(id);

    if (bidCount > 0) {
      throw new ConflictException('Auction with bids cannot be updated');
    }

    this.auctions.merge(auction, auction_peyload);
    return this.auctions.save(auction);
  }

  async remove(id: string, user: AuthUser) {
    const auction = await this.auctions.findOne({
      where: { id },
      relations: {
        owner: true,
      },
    });
    if (!auction) {
      throw new NotFoundException(`Auction with ID ${id} not found`);
    }

    // not owner
    if (auction.owner.id !== user.id) {
      throw new ForbiddenException('Only the owner may delete this auction');
    }
    // 409 once the auction has at least one bid
    const bidCount = await this.getBidCount(id);

    if (bidCount > 0) {
      throw new ConflictException('Auction with bids cannot be deleted');
    }

    return this.auctions.remove(auction);
  }

  async getAllAuctions(
    status?: AuctionStatus,
    maxPriceInCents?: number,
  ): Promise<AuctionWithStats[]> {
    const query = this.auctions
      .createQueryBuilder('auction')
      .leftJoinAndSelect('auction.owner', 'owner')
      .leftJoin('auction.bids', 'bid')
      .addSelect('COUNT(bid.id)', 'bidCount')
      .addSelect(
        'COALESCE(MAX(bid.amountInCents), auction.startingPriceInCents)',
        'currentPriceInCents',
      )
      .groupBy('auction.id')
      .addGroupBy('owner.id');

    //status
    const now = new Date();
    if (status === 'closed') {
      query
        .where('auction.endsAt <= :now', { now })
        .orderBy('auction.endsAt', 'DESC');
    } else {
      query
        .where('auction.endsAt > :now', { now })
        .orderBy('auction.endsAt', 'ASC');
    }

    // maxPriceInCents
    if (maxPriceInCents !== undefined) {
      query.having(
        `COALESCE(MAX(bid.amountInCents), auction.startingPriceInCents) <= :maxPrice`,
        { maxPrice: maxPriceInCents },
      );
    }

    const { raw, entities } = await query.getRawAndEntities();

    return entities.map((auction, index) => {
      return {
        ...auction,
        bidCount: Number(raw[index].bidCount),
        currentPriceInCents: Number(raw[index].currentPriceInCents),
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
