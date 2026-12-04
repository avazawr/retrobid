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
import { AuctionMyBidsResponseDto } from './dto/auction-my-bids-response.dto.js';

export type AuctionWithStats = Auction & {
  currentPriceInCents: number;
  bidCount: number;
  winner: string | null;
};

export type AuctionMyBid = Auction & {
  myBid: number;
  status: string;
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
      .leftJoinAndSelect('auction.bids', 'bid')
      .leftJoinAndSelect('bid.user', 'bidUser');

    // status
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
      const maxBidSubQuery = query
        .subQuery()
        .select('MAX(priceBid.amountInCents)')
        .from(Bid, 'priceBid')
        .innerJoin('priceBid.auction', 'priceAuction')
        .where('priceAuction.id = auction.id')
        .getQuery();

      query.andWhere(
        `COALESCE(${maxBidSubQuery}, auction.startingPriceInCents) <= :maxPrice`,
        { maxPrice: maxPriceInCents },
      );
    }

    const auction = await query.getMany();

    return auction.map((item) => this.addStats(item));
  }

  private addStats(auction: Auction): AuctionWithStats {
    let bidCount = this.calcBidsCount(auction);
    let currentPriceInCents = this.calcCurrentPriceInCents(auction);
    let winner = this.calcWinner(auction);

    return {
      ...auction,
      bidCount,
      currentPriceInCents,
      winner,
    };
  }
  private calcBidsCount(auction: Auction): number {
    return auction.bids.length;
  }
  private calcCurrentPriceInCents(auction: Auction): number {
    const maxBid = Math.max(
      auction.startingPriceInCents,
      ...auction.bids.map((bid) => bid.amountInCents),
    );
    return maxBid;
  }

  private calcWinner(auction: Auction): string | null {
    if (new Date() < auction.endsAt) return null;
    if (auction.bids.length === 0) return null;

    const highestBid = auction.bids.reduce((max, bid) =>
      bid.amountInCents > max.amountInCents ? bid : max,
    );

    if (!highestBid) return null;

    return highestBid.user.username;
  }

  // findById
  async findById(id: string): Promise<AuctionWithStats> {
    const auction = await this.auctions.findOne({
      where: { id },
      relations: {
        owner: true,
        bids: {
          user: true,
        },
      },
    });

    if (!auction) {
      throw new NotFoundException(`Auction with ID ${id} not found`);
    }
    return this.addStats(auction);
  }

  //getAuctionsWithMyBids
  async getAuctionsWithMyBids(user: AuthUser): Promise<AuctionMyBid[]> {
    const all_auctions = await this.auctions.find({
      relations: {
        owner: true,
        bids: {
          user: true,
        },
      },
    });

    const userAuctions = all_auctions.filter((auction) =>
      auction.bids.some((bid) => bid.user.id === user.id),
    );

    const result: AuctionMyBid[] = userAuctions.map((auction) => {
      const myBid = Math.max(
        ...auction.bids
          .filter((bid) => bid.user.id === user.id)
          .map((bid) => bid.amountInCents),
      );

      const highestBid = Math.max(
        ...auction.bids.map((bid) => bid.amountInCents),
      );

      const isWinner = myBid === highestBid;
      const isFinished = auction.endsAt < new Date();

      return {
        ...auction,
        myBid: myBid,
        status: isFinished
          ? isWinner
            ? 'won'
            : 'lost'
          : isWinner
            ? 'leading'
            : 'outbid',
      };
    });

    return result;
  }
}
