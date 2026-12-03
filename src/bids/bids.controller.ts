import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { BidsService } from './bids.service.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthUser } from '../auth/auth.types.js';
import { CreateBidDto } from './dto/create-bid.dto.js';
import { BidResponseDto } from './dto/bid-response.dto.js';
import { plainToInstance } from 'class-transformer';

@Controller()
export class BidsController {
  constructor(private readonly bidsService: BidsService) {}

  //create bid
  @Post('auctions/:id/bids')
  async createAuction(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateBidDto,
    @Param('id', ParseUUIDPipe) auctionId: string,
  ): Promise<BidResponseDto> {
    const result = await this.bidsService.create(auctionId, user, body);
    return plainToInstance(BidResponseDto, result, {
      excludeExtraneousValues: true,
    });
  }

  @Get('/auctions/:id/bids')
  findByAuction(@Param('id', ParseUUIDPipe) auctionId: string) {
    return this.bidsService.findByAuction(auctionId);
  }
}
