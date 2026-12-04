import { Expose, Transform, Type } from 'class-transformer';

export class AuctionMyBidsResponseDto {
  @Expose()
  id: string;

  @Expose()
  title: string;

  @Expose()
  @Type(() => Number)
  myBid: number;

  @Expose()
  status: 'leading' | 'outbid' | 'won' | 'lost';
}
