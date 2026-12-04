import { PartialType, PickType } from '@nestjs/swagger';
import { CreateAuctionDto } from './create-auction.dto.js';

export class UpdateAuctionDto extends PartialType(
  PickType(CreateAuctionDto, ['title', 'description']),
) {}
