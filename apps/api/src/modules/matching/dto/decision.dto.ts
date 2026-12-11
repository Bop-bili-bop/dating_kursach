import { IsIn, IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
export class DecisionDto {
  @ApiProperty({
    format: 'uuid',
    description: 'User ID from the matching feed',
  })
  @IsUUID()
  targetUserId!: string;
  @ApiProperty({ enum: ['pass', 'like', 'star'] })
  @IsIn(['pass', 'like', 'star'])
  action!: 'pass' | 'like' | 'star';
}
