import { ApiProperty } from '@nestjs/swagger';
import { Expose, Transform, Type } from 'class-transformer';

export class AuctionResponseDto {
  @ApiProperty({ example: '550e8400-e29b-41d4-a716-446655440000' })
  @Expose()
  id: string;

  @ApiProperty({ example: 'Vintage Sony PlayStation 1 Console' })
  @Expose()
  title: string;

  @ApiProperty({
    example: 'Original console in good working condition.',
  })
  @Expose()
  description: string;

  @ApiProperty({ example: 5000, description: 'Starting price in cents' })
  @Expose()
  startingPriceInCents: number;

  @ApiProperty({ example: '2026-12-01T10:30:00.000Z' })
  @Expose()
  createdAt: Date;

  @ApiProperty({ example: '2026-12-10T10:30:00.000Z' })
  @Expose()
  endsAt: Date;

  @ApiProperty({
    example: 'john_doe',
    description: 'Username of the auction owner',
  })
  @Expose()
  @Transform(({ obj }) => obj.owner?.username ?? obj.owner_name)
  owner_name: string;

  @ApiProperty({ example: 7500, description: 'Current price in cents' })
  @Expose()
  @Type(() => Number)
  currentPriceInCents: number;

  @ApiProperty({ example: 5, description: 'Number of bids' })
  @Expose()
  @Type(() => Number)
  bidCount: number;

  @ApiProperty({ example: 'open', enum: ['open', 'closed'] })
  @Expose()
  @Transform(({ obj }) => (new Date() < obj.endsAt ? 'open' : 'closed'))
  status: 'open' | 'closed';

  @ApiProperty({
    example: 'john_doe',
    nullable: true,
    description: 'Winner username. Null if the auction is open or has no bids.',
  })
  @Expose()
  winner: string | null;
}
