import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';
export class UpsertProfileDto {
  @ApiProperty({ example: 'Alex', minLength: 2, maxLength: 80 })
  @IsString()
  @MinLength(2)
  @MaxLength(80)
  displayName!: string;
  @ApiProperty({
    format: 'date',
    example: '1998-05-21',
    description: 'YYYY-MM-DD; age must be 18–100',
  })
  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  birthDate!: string;
  @ApiPropertyOptional({
    example: '14:30',
    pattern: '^(?:[01]\\d|2[0-3]):[0-5]\\d$',
  })
  @IsOptional()
  @IsString()
  @Matches(/^(?:[01]\d|2[0-3]):[0-5]\d$/)
  birthTime?: string;
  @ApiProperty({ example: 'Kyiv', minLength: 2, maxLength: 120 })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  birthCity!: string;
  @ApiProperty({ example: 'Lviv', minLength: 2, maxLength: 120 })
  @IsString()
  @MinLength(2)
  @MaxLength(120)
  city!: string;
  @ApiProperty({
    example: 'Coffee, hiking, and good conversations.',
    maxLength: 1200,
  })
  @IsString()
  @MaxLength(1200)
  bio!: string;
  @ApiProperty({ enum: ['woman', 'man', 'non-binary', 'unspecified'] })
  @IsIn(['woman', 'man', 'non-binary', 'unspecified'])
  gender!: string;
  @ApiProperty({ enum: ['women', 'men', 'everyone'] })
  @IsIn(['women', 'men', 'everyone'])
  interestedIn!: string;
  @ApiProperty({ enum: ['long-term', 'casual', 'friends', 'unsure'] })
  @IsIn(['long-term', 'casual', 'friends', 'unsure'])
  relationshipGoal!: string;
  @ApiProperty({
    type: [String],
    example: ['music', 'hiking'],
    maxItems: 12,
    items: { type: 'string', maxLength: 50 },
  })
  @IsArray()
  @ArrayMaxSize(12)
  @IsString({ each: true })
  @MaxLength(50, { each: true })
  interests!: string[];
  @ApiProperty({ example: 50, minimum: 0, maximum: 100, type: 'integer' })
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(100)
  minCompatibility!: number;
}
