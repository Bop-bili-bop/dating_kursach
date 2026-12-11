import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';
@Entity({ name: 'decisions' })
@Index(['sourceUserId', 'targetUserId'], { unique: true })
export class DecisionEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column('uuid') sourceUserId!: string;
  @Column('uuid') targetUserId!: string;
  @Column({ type: 'varchar', length: 12 }) action!: 'pass' | 'like' | 'star';
  @CreateDateColumn({ type: 'timestamptz' }) createdAt!: Date;
}
