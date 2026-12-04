import { Expose, Transform, Type } from 'class-transformer';

export class AuctionResponseDto {
  @Expose()
  id: string;

  @Expose()
  title: string;

  @Expose()
  description: string;

  @Expose()
  startingPriceInCents: number;

  @Expose()
  createdAt: Date;

  @Expose()
  endsAt: Date;

  @Expose()
  @Transform(({ obj }) => obj.owner?.username ?? obj.owner_name)
  owner_name: string;

  @Expose()
  @Type(() => Number)
  currentPriceInCents: number;

  @Expose()
  @Type(() => Number)
  bidCount: number;

  @Expose()
  @Transform(({ obj }) => (new Date() < obj.endsAt ? 'open' : 'closed'))
  status: 'open' | 'closed';

  @Expose()
  winner: string;
}
