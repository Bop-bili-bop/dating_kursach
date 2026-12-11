import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProfileEntity } from './entities/profile.entity';

@Injectable()
export class ProfilesRepository {
  constructor(
    @InjectRepository(ProfileEntity)
    private readonly profiles: Repository<ProfileEntity>,
  ) {}
  findByUserId(userId: string) {
    return this.profiles.findOne({ where: { userId } });
  }
  findCandidates(me: ProfileEntity, limit: number, offset: number) {
    const query = this.profiles
      .createQueryBuilder('profile')
      .where('profile.userId != :userId', { userId: me.userId })
      .andWhere("profile.photoUrl IS NOT NULL AND TRIM(profile.photoUrl) != ''")
      .orderBy('profile.updatedAt', 'DESC')
      .take(limit)
      .skip(offset);

    const wantedGender =
      me.interestedIn === 'women'
        ? 'woman'
        : me.interestedIn === 'men'
          ? 'man'
          : null;
    if (wantedGender) {
      query.andWhere('profile.gender = :wantedGender', { wantedGender });
    }

    const reciprocalPreference =
      me.gender === 'woman' ? 'women' : me.gender === 'man' ? 'men' : null;
    query.andWhere(
      reciprocalPreference
        ? 'profile.interestedIn IN (:...preferences)'
        : 'profile.interestedIn = :everyone',
      reciprocalPreference
        ? { preferences: ['everyone', reciprocalPreference] }
        : { everyone: 'everyone' },
    );
    return query.getMany();
  }
  save(input: Partial<ProfileEntity>) {
    return this.profiles.save(this.profiles.create(input));
  }
}
