import { Module } from '@nestjs/common';
import { AuctionsService } from './auctions.service.js';
import { AuctionsController } from './auctions.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Auction } from './auctions.entity.js';
import { Bid } from '../bids/bids.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Auction, Bid])],
  providers: [AuctionsService],
  controllers: [AuctionsController],
  exports: [AuctionsService],
})
export class AuctionsModule {}
