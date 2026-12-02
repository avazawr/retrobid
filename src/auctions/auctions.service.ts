import { Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Auction } from './auctions.entity.js';
import { Repository } from 'typeorm';
import { CreateAuctionDto } from './dto/create-auction.dto.js';
import { AuthUser } from '../auth/auth.types.js';
import { User } from '../users/user.entity.js';

@Injectable()
export class AuctionsService {
  constructor(
    @InjectRepository(Auction)
    private readonly auctions: Repository<Auction>,
  ) {}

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
    };
  }

  // getAll
  async getAllAuctions(): Promise<Auction[]> {
    return this.auctions.find({
      relations: {
        owner: true,
      },
    });
  }

  // findById
  async findById(id: string): Promise<Auction> {
    const auction = await this.auctions.findOne({
      where: { id },
      relations: {
        owner: true,
      },
    });

    if (!auction) {
      throw new NotFoundException(`Auction with ID ${id} not found`);
    }
    return auction;
  }
}
