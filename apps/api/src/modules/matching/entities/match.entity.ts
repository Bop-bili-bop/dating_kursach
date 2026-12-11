import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  PrimaryGeneratedColumn,
} from 'typeorm';
@Entity({ name: 'matches' })
@Index(['userAId', 'userBId'], { unique: true })
export class MatchEntity {
  @PrimaryGeneratedColumn('uuid') id!: string;
  @Column('uuid') userAId!: string;
  @Column('uuid') userBId!: string;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt!: Date;
}
