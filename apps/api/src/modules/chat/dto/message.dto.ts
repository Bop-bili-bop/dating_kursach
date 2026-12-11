import { IsString, IsUUID, MaxLength, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';
export class SendMessageDto {
  @ApiProperty({ format: 'uuid', description: 'User ID of a mutual match' })
  @IsUUID()
  recipientId!: string;
  @ApiProperty({
    example: 'Hey! How is your day?',
    minLength: 1,
    maxLength: 2000,
  })
  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  text!: string;
}
