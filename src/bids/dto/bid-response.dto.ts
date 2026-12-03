import { Expose, Transform } from 'class-transformer';

export class BidResponseDto {
  @Expose()
  id: string;

  @Expose()
  amountInCents: number;

  @Expose()
  createdAt: Date;

  @Expose()
  @Transform(({ obj }) => obj.user?.username ?? obj.user_name)
  user_name: string;

  @Expose()
  auctionId: string;
}
