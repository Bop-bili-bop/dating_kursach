import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import {
  ProfilesService,
  type ProfileResponse,
} from '../profiles/profiles.service';
import { DataSource } from 'typeorm';
import { AstrologyService } from './astrology.service';
import { DecisionDto } from './dto/decision.dto';
import { DecisionEntity } from './entities/decision.entity';
import { MatchEntity } from './entities/match.entity';
import { MatchingRepository } from './matching.repository';

type Profile = ProfileResponse;

@Injectable()
export class MatchingService {
  constructor(
    private readonly repository: MatchingRepository,
    private readonly astrology: AstrologyService,
    private readonly dataSource: DataSource,
    private readonly profiles: ProfilesService,
  ) {}
  async feed(userId: string) {
    const [me, decided] = await Promise.all([
      this.profile(userId),
      this.repository.decidedTargetIds(userId),
    ]);
    if (!me.photoUrl?.trim())
      throw new BadRequestException(
        'Add a profile photo before discovering people',
      );
    const sourceSky = this.astrology.blueprint(me);
    const items: {
      profile: ReturnType<MatchingService['toPublicProfile']>;
      compatibility: ReturnType<AstrologyService['compare']>;
    }[] = [];
    const pageSize = 50;
    let offset = 0;
    while (items.length < 20) {
      const candidates = await this.candidates(userId, pageSize, offset);
      for (const profile of candidates) {
        if (decided.includes(profile.userId)) continue;
        const compatibility = this.astrology.compare(
          sourceSky,
          this.astrology.blueprint(profile),
        );
        if (compatibility.overallScore < me.minCompatibility) continue;
        items.push({
          profile: this.toPublicProfile(profile),
          compatibility,
        });
        if (items.length === 20) break;
      }
      offset += candidates.length;
      if (candidates.length < pageSize) break;
    }
    return items.sort(
      (a, b) => b.compatibility.overallScore - a.compatibility.overallScore,
    );
  }
  async decide(userId: string, dto: DecisionDto) {
    if (userId === dto.targetUserId)
      throw new NotFoundException('Cannot decide on your own profile');
    const profiles = await Promise.all([
      this.profile(userId),
      this.profile(dto.targetUserId),
    ]);
    if (profiles.some((profile) => !profile.photoUrl?.trim())) {
      throw new BadRequestException(
        'Both profiles need a photo before you can swipe',
      );
    }
    await this.dataSource.manager.upsert(
      DecisionEntity,
      {
        sourceUserId: userId,
        targetUserId: dto.targetUserId,
        action: dto.action,
      },
      ['sourceUserId', 'targetUserId'],
    );
    if (dto.action === 'pass') return { matched: false, matchId: null };

    const reverse = await this.repository.findReverseLike(
      userId,
      dto.targetUserId,
    );
    if (!reverse) return { matched: false, matchId: null };

    const [userAId, userBId] = [userId, dto.targetUserId].sort();
    await this.dataSource.manager.upsert(MatchEntity, { userAId, userBId }, [
      'userAId',
      'userBId',
    ]);
    const match = await this.dataSource.manager.findOneByOrFail(MatchEntity, {
      userAId,
      userBId,
    });
    return { matched: true, matchId: match.id };
  }
  async matches(userId: string) {
    const matches = await this.repository.findMatches(userId);
    if (matches.length === 0) return [];

    const me = await this.optionalProfile(userId);
    if (!me) return [];

    const sourceSky = this.astrology.blueprint(me);
    const resolved = await Promise.all(
      matches.map(async (match) => {
        const otherUserId =
          match.userAId === userId ? match.userBId : match.userAId;
        const profile = await this.optionalProfile(otherUserId);
        if (!profile) return null;
        return {
          id: match.id,
          createdAt: match.createdAt.toISOString(),
          profile: this.toPublicProfile(profile),
          compatibility: this.astrology.compare(
            sourceSky,
            this.astrology.blueprint(profile),
          ),
        };
      }),
    );
    return resolved.filter((match) => match !== null);
  }
  async sky(userId: string) {
    return this.astrology.blueprint(await this.profile(userId));
  }
  async detail(userId: string, targetUserId: string) {
    const [me, profile] = await Promise.all([
      this.profile(userId),
      this.profile(targetUserId),
    ]);
    const sourceSky = this.astrology.blueprint(me);
    const targetSky = this.astrology.blueprint(profile);
    return {
      profile: this.toPublicProfile(profile),
      compatibility: this.astrology.compare(sourceSky, targetSky),
      sky: targetSky,
    };
  }
  async checkMatch(userId: string, otherUserId: string) {
    const match = await this.repository.findMatchBetween(userId, otherUserId);
    return { matched: Boolean(match), matchId: match?.id ?? null };
  }
  private async candidates(
    userId: string,
    limit: number,
    offset: number,
  ): Promise<Profile[]> {
    return this.profiles.candidates(userId, limit, offset);
  }
  private async profile(userId: string): Promise<Profile> {
    return this.profiles.get(userId);
  }

  private async optionalProfile(userId: string): Promise<Profile | null> {
    try {
      return await this.profile(userId);
    } catch (error) {
      if (error instanceof NotFoundException) return null;
      throw error;
    }
  }

  private toPublicProfile(profile: Profile) {
    return {
      userId: profile.userId,
      displayName: profile.displayName,
      age: ageFromBirthDate(profile.birthDate),
      city: profile.city,
      bio: profile.bio,
      gender: profile.gender,
      interestedIn: profile.interestedIn,
      relationshipGoal: profile.relationshipGoal,
      photoUrl: profile.photoUrl,
      interests: profile.interests,
      minCompatibility: profile.minCompatibility,
      createdAt: profile.createdAt,
      updatedAt: profile.updatedAt,
    };
  }
}

function ageFromBirthDate(value: string) {
  const birth = new Date(`${value}T00:00:00Z`);
  const today = new Date();
  let age = today.getUTCFullYear() - birth.getUTCFullYear();
  if (
    today.getUTCMonth() < birth.getUTCMonth() ||
    (today.getUTCMonth() === birth.getUTCMonth() &&
      today.getUTCDate() < birth.getUTCDate())
  ) {
    age -= 1;
  }
  return age;
}
