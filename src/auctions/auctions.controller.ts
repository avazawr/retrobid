import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
} from '@nestjs/common';
import { AuctionsService } from './auctions.service.js';
import { CurrentUser } from '../auth/current-user.decorator.js';
import type { AuthUser } from '../auth/auth.types.js';
import { CreateAuctionDto } from './dto/create-auction.dto.js';
import { plainToInstance } from 'class-transformer';
import { AuctionResponseDto } from './dto/auction-response.dto.js';
import { Public } from '../auth/public.decorator.js';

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
  async getAll(): Promise<AuctionResponseDto[]> {
    const auctions = await this.auctionsService.getAllAuctions();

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
