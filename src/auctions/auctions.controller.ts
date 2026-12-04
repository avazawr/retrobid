import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseIntPipe,
  ParseUUIDPipe,
  Patch,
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
import { UpdateAuctionDto } from './dto/update-auction.dto.js';
import { AuctionMyBidsResponseDto } from './dto/auction-my-bids-response.dto.js';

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

  @Patch(':id')
  async updateAuction(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
    @Body() body: UpdateAuctionDto,
  ): Promise<AuctionResponseDto> {
    const result = await this.auctionsService.update(id, user, body);
    return plainToInstance(AuctionResponseDto, result, {
      excludeExtraneousValues: true,
    });
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteAuction(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.auctionsService.remove(id, user);
  }

  @Get('/my-bids')
  async getMyBids(
    @CurrentUser() user: AuthUser,
  ): Promise<AuctionMyBidsResponseDto[]> {
    const auctions = await this.auctionsService.getAuctionsWithMyBids(user);

    return plainToInstance(AuctionMyBidsResponseDto, auctions, {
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
