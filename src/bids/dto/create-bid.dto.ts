import { IsInt, Min } from 'class-validator';

export class CreateBidDto {
  @IsInt()
  @Min(1)
  amountInCents: number;
}
