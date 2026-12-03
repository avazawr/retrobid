import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Post,
  Query,
} from '@nestjs/common';
import { AuctionsService } from './auctions.service.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthUser } from '../auth/auth.types.js';
import { CreateAuctionDto } from './dto/create-auction.dto.js';
import { plainToInstance } from 'class-transformer';
import { AuctionResponseDto } from './dto/auction-response.dto.js';
import { Public } from '../auth/public.decorator.js';
import type { AuctionStatus } from './auctions.service.js';

@Controller('auctions')
export class AuctionsController {
  constructor(private readonly auctionsService: AuctionsService) {}

  @Post()
  async createAuction(
    @CurrentUser() user: AuthUser,
    @Body() body: CreateAuctionDto,
  ): Promise<AuctionResponseDto> {
    const result = await this.auctionsService.create(body, user);
    return plainToInstance(AuctionResponseDto, result, {
      excludeExtraneousValues: true,
    });
  }

  @Public()
  @Get()
  async getAll(
    @Query('status') status?: AuctionStatus,
    @Query('maxPriceInCents', new ParseIntPipe({ optional: true }))
    maxPriceInCents?: number,
  ): Promise<AuctionResponseDto[]> {
    if (status && status !== 'open' && status !== 'closed') {
      throw new BadRequestException('Invalid auction status');
    }

    const auctions = await this.auctionsService.getAllAuctions(
      status,
      maxPriceInCents,
    );

    return plainToInstance(AuctionResponseDto, auctions, {
      excludeExtraneousValues: true,
    });
  }

  @Public()
  @Get(':id')
  async getAuctionById(
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<AuctionResponseDto> {
    const result = await this.auctionsService.findById(id);
    return plainToInstance(AuctionResponseDto, result, {
      excludeExtraneousValues: true,
    });
  }
}
