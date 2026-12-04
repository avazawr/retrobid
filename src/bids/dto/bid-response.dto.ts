import { ApiProperty } from '@nestjs/swagger';
import { Expose, Transform } from 'class-transformer';

export class BidResponseDto {
  @ApiProperty({ example: '66f18b71-2e75-41c7-8709-12562a09cb42' })
  @Expose()
  id: string;

  @ApiProperty({ example: 6500 })
  @Expose()
  amountInCents: number;

  @ApiProperty({ example: '2026-12-04T11:09:25.000Z' })
  @Expose()
  createdAt: Date;

  @ApiProperty({ example: 'Ada' })
  @Expose()
  @Transform(({ obj }) => obj.user?.username ?? obj.user_name)
  user_name: string;

  @ApiProperty({ example: 'a59d823b-9b2e-4a7b-9bc5-be4624316f25' })
  @Expose()
  auctionId: string;
}
