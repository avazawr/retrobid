import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsDate,
  IsDateString,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinDate,
} from 'class-validator';

export class CreateAuctionDto {
  @ApiProperty({ example: 'Vintage Sony PlayStation 1 Console' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  title: string;

  @ApiProperty({
    example:
      'Original Sony PlayStation 1 console in good working condition. Includes one controller, power cable and AV cable. Minor signs of use. Perfect for retro gaming collectors.',
  })
  @IsString()
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  description: string;

  @ApiProperty({ example: 5000 })
  @IsInt()
  @Min(1)
  startingPriceInCents: number;

  @ApiPropertyOptional({ example: '2026-12-10' })
  @IsOptional()
  @Type(() => Date)
  @IsDate()
  @MinDate(() => new Date(), {
    message: 'endsAt must be in the future',
  })
  endsAt?: Date;
}
