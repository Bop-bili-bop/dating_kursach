import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { DecisionEntity } from './entities/decision.entity';
import { MatchEntity } from './entities/match.entity';

@Injectable()
export class MatchingRepository {
  constructor(
    @InjectRepository(DecisionEntity)
    readonly decisions: Repository<DecisionEntity>,
    @InjectRepository(MatchEntity) readonly matches: Repository<MatchEntity>,
  ) {}
  async decidedTargetIds(userId: string) {
    return (await this.decisions.find({ where: { sourceUserId: userId } })).map(
      (item) => item.targetUserId,
    );
  }
  findReverseLike(sourceUserId: string, targetUserId: string) {
    return this.decisions.findOne({
      where: {
        sourceUserId: targetUserId,
        targetUserId: sourceUserId,
        action: In(['like', 'star']),
      },
    });
  }
  findMatches(userId: string) {
    return this.matches.find({
      where: [{ userAId: userId }, { userBId: userId }],
      order: { createdAt: 'DESC' },
    });
  }
  findMatchBetween(a: string, b: string) {
    const [userAId, userBId] = [a, b].sort();
    return this.matches.findOne({ where: { userAId, userBId } });
  }
}
