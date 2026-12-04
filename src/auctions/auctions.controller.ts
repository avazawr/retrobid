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
import {
  ApiBadRequestResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiQuery,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';

@Controller('auctions')
export class AuctionsController {
  constructor(private readonly auctionsService: AuctionsService) {}

  @ApiCreatedResponse({
    description: 'Auction created successfully',
    type: AuctionResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid auction data',
  })
  @ApiUnauthorizedResponse({
    description: 'Unauthorized',
  })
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

  @ApiOkResponse({
    description: 'Auction updated successfully',
    type: AuctionResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid auction ID or update data',
  })
  @ApiUnauthorizedResponse({
    description: 'Unauthorized',
  })
  @ApiForbiddenResponse({
    description: 'Only the owner may edit this auction',
  })
  @ApiNotFoundResponse({
    description: 'Auction not found',
  })
  @ApiConflictResponse({
    description: 'Auction with bids cannot be updated',
  })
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

  @ApiNoContentResponse({
    description: 'Auction deleted successfully',
  })
  @ApiBadRequestResponse({
    description: 'Invalid auction ID',
  })
  @ApiUnauthorizedResponse({
    description: 'Unauthorized',
  })
  @ApiForbiddenResponse({
    description: 'Only the owner may delete this auction',
  })
  @ApiNotFoundResponse({
    description: 'Auction not found',
  })
  @ApiConflictResponse({
    description: 'Auction with bids cannot be deleted',
  })
  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteAuction(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: AuthUser,
  ) {
    return this.auctionsService.remove(id, user);
  }

  @ApiOkResponse({
    description: 'List of auctions the user has participated in',
    type: [AuctionMyBidsResponseDto],
  })
  @ApiUnauthorizedResponse({
    description: 'Unauthorized',
  })
  @Get('/my-bids')
  async getMyBids(
    @CurrentUser() user: AuthUser,
  ): Promise<AuctionMyBidsResponseDto[]> {
    const auctions = await this.auctionsService.getAuctionsWithMyBids(user);

    return plainToInstance(AuctionMyBidsResponseDto, auctions, {
      excludeExtraneousValues: true,
    });
  }

  @ApiOkResponse({
    description: 'List of auctions retrieved successfully',
    type: [AuctionResponseDto],
  })
  @ApiBadRequestResponse({
    description: 'Invalid status or maxPriceInCents query parameter',
  })
  @ApiQuery({
    name: 'status',
    required: false,
    enum: ['open', 'closed'],
    description: 'Filter auctions by status',
  })
  @ApiQuery({
    name: 'maxPriceInCents',
    required: false,
    type: Number,
    description: 'Maximum current price in cents',
    example: 5000,
  })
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

  @ApiOkResponse({
    description: 'Auction retrieved successfully',
    type: AuctionResponseDto,
  })
  @ApiBadRequestResponse({
    description: 'Invalid auction ID',
  })
  @ApiNotFoundResponse({
    description: 'Auction not found',
  })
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
