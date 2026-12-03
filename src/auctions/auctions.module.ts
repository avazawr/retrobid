import { Module } from '@nestjs/common';
import { AuctionsService } from './auctions.service.js';
import { AuctionsController } from './auctions.controller.js';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Auction } from './auctions.entity.js';

@Module({
  imports: [TypeOrmModule.forFeature([Auction])],
  providers: [AuctionsService],
  controllers: [AuctionsController],
  exports: [AuctionsService],
})
export class AuctionsModule {}
