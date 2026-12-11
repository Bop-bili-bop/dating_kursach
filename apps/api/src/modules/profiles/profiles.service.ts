import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UpsertProfileDto } from './dto/profile.dto';
import { ProfileEntity } from './entities/profile.entity';
import { ProfilesRepository } from './profiles.repository';

export type ProfileResponse = ReturnType<ProfilesService['toResponse']>;

@Injectable()
export class ProfilesService {
  constructor(private readonly repository: ProfilesRepository) {}
  async get(userId: string) {
    const profile = await this.repository.findByUserId(userId);
    if (!profile) throw new NotFoundException('Profile is not complete');
    return this.toResponse(profile);
  }
  async upsert(userId: string, dto: UpsertProfileDto) {
    validateAdultBirthDate(dto.birthDate);
    const current = await this.repository.findByUserId(userId);
    return this.toResponse(
      await this.repository.save({
        ...current,
        ...dto,
        userId,
        birthTime: dto.birthTime ?? null,
        photoUrl: current?.photoUrl ?? null,
      }),
    );
  }
  async updatePhoto(userId: string, photoUrl: string) {
    const current = await this.repository.findByUserId(userId);
    if (!current) throw new NotFoundException('Complete your profile first');
    return this.toResponse(
      await this.repository.save({ ...current, photoUrl }),
    );
  }
  async candidates(userId: string, limit: number, offset: number) {
    const me = await this.repository.findByUserId(userId);
    if (!me) throw new NotFoundException('Profile is not complete');
    return (await this.repository.findCandidates(me, limit, offset)).map(
      (profile) => this.toResponse(profile),
    );
  }
  toResponse(profile: ProfileEntity) {
    return {
      userId: profile.userId,
      displayName: profile.displayName,
      birthDate: profile.birthDate,
      birthTime: profile.birthTime,
      birthCity: profile.birthCity,
      city: profile.city,
      bio: profile.bio,
      gender: profile.gender,
      interestedIn: profile.interestedIn,
      relationshipGoal: profile.relationshipGoal,
      photoUrl: profile.photoUrl,
      interests: profile.interests,
      minCompatibility: profile.minCompatibility,
      createdAt: profile.createdAt.toISOString(),
      updatedAt: profile.updatedAt.toISOString(),
    };
  }
}

function validateAdultBirthDate(value: string) {
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const latest = new Date(today);
  latest.setUTCFullYear(latest.getUTCFullYear() - 18);
  const earliest = new Date(today);
  earliest.setUTCFullYear(earliest.getUTCFullYear() - 100);
  const birthDate = new Date(`${value}T00:00:00Z`);
  if (
    !Number.isFinite(birthDate.valueOf()) ||
    birthDate < earliest ||
    birthDate > latest
  ) {
    throw new BadRequestException(
      'Birth date must be between 18 and 100 years ago',
    );
  }
}
