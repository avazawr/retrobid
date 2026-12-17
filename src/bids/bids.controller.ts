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
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Public } from '../auth/public.decorator.js';

@Controller()
export class BidsController {
  constructor(private readonly bidsService: BidsService) {}

  //create bid
  @ApiCreatedResponse({
    description: 'Bid created successfully',
    type: BidResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Bid is lower than the starting price',
  })
  @ApiForbiddenResponse({ description: 'Cannot bid on your own auction' })
  @ApiNotFoundResponse({ description: 'Auction not found' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiConflictResponse({
    description:
      'Auction has ended or bid is not higher than the current highest bid',
  })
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

  @ApiOkResponse({
    description: 'Bids retrieved successfully',
    type: [BidResponseDto],
  })
  @ApiBadRequestResponse({ description: 'Invalid auction ID' })
  @ApiUnauthorizedResponse({ description: 'Unauthorized' })
  @ApiNotFoundResponse({ description: 'Auction not found' })
  @Get('/auctions/:id/bids')
  findByAuction(@Param('id', ParseUUIDPipe) auctionId: string) {
    return this.bidsService.findByAuction(auctionId);
  }
}
