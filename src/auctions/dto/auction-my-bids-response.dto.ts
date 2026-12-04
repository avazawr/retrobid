import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

export class AuctionMyBidsResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @Expose()
  id: string;

  @ApiProperty({ example: 'Vintage Sony PlayStation 1 Console' })
  @Expose()
  title: string;

  @ApiProperty({ example: 7500, description: 'User’s highest bid in cents' })
  @Expose()
  @Type(() => Number)
  myBid: number;

  @ApiProperty({
    example: 'leading',
    enum: ['leading', 'outbid', 'won', 'lost'],
  })
  @Expose()
  status: 'leading' | 'outbid' | 'won' | 'lost';
}
