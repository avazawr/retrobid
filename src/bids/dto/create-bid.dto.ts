import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Min } from 'class-validator';

export class CreateBidDto {
  @ApiProperty({ example: 5000 })
  @IsInt()
  @Min(1)
  amountInCents: number;
}
