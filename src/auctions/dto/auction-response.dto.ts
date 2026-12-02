import { Expose, Transform } from 'class-transformer';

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
  owner_name: string;
}
