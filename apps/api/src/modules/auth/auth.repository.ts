import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';

import { UserEntity } from './entities/user.entity';

@Injectable()
export class AuthRepository {
  constructor(
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
  ) {}

  findByEmail(email: string): Promise<UserEntity | null> {
    return this.users.findOne({ where: { email } });
  }

  findById(id: string): Promise<UserEntity | null> {
    return this.users.findOne({ where: { id } });
  }

  async createUser(email: string, passwordHash: string): Promise<UserEntity> {
    const user = this.users.create({
      email,
      passwordHash,
      refreshTokenHash: null,
    });

    return this.users.save(user);
  }

  async setRefreshTokenHash(
    userId: string,
    refreshTokenHash: string | null,
  ): Promise<void> {
    await this.users.update(userId, { refreshTokenHash });
  }

  async replaceRefreshTokenHash(
    userId: string,
    currentHash: string,
    nextHash: string | null,
  ): Promise<boolean> {
    const result = await this.users.update(
      { id: userId, refreshTokenHash: currentHash },
      { refreshTokenHash: nextHash },
    );
    return result.affected === 1;
  }
}
