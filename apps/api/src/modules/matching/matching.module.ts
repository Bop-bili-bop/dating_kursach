import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { ProfilesModule } from '../profiles/profiles.module';
import { JwtAuthGuard } from '../../common/auth/jwt-auth.guard';
import { AstrologyService } from './astrology.service';
import { DecisionEntity } from './entities/decision.entity';
import { MatchEntity } from './entities/match.entity';
import { MatchingController } from './matching.controller';
import { MatchingRepository } from './matching.repository';
import { MatchingService } from './matching.service';
@Module({
  imports: [
    AuthModule,
    ProfilesModule,
    TypeOrmModule.forFeature([DecisionEntity, MatchEntity]),
  ],
  controllers: [MatchingController],
  providers: [
    MatchingService,
    MatchingRepository,
    AstrologyService,
    JwtAuthGuard,
  ],
  exports: [MatchingService],
})
export class MatchingModule {}
