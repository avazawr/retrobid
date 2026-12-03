import { Module } from '@nestjs/common';
import { BidsService } from './bids.service.js';
import { BidsController } from './bids.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Bid } from './bids.entity.js';
import { AuctionsModule } from '../auctions/auctions.module.js';

@Module({
  providers: [BidsService],
  controllers: [BidsController],
  imports: [TypeOrmModule.forFeature([Bid]), AuctionsModule],
})
export class BidsModule {}
