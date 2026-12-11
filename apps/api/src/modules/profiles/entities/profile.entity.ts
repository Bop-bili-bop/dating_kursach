import {
  Column,
  CreateDateColumn,
  Entity,
  PrimaryColumn,
  UpdateDateColumn,
} from 'typeorm';

@Entity({ name: 'profiles' })
export class ProfileEntity {
  @PrimaryColumn('uuid') userId!: string;
  @Column({ type: 'varchar', length: 80 }) displayName!: string;
  @Column({ type: 'date' }) birthDate!: string;
  @Column({ type: 'time', nullable: true }) birthTime!: string | null;
  @Column({ type: 'varchar', length: 120 }) birthCity!: string;
  @Column({ type: 'varchar', length: 120 }) city!: string;
  @Column({ type: 'text', default: '' }) bio!: string;
  @Column({ type: 'varchar', length: 32, default: 'unspecified' })
  gender!: string;
  @Column({ type: 'varchar', length: 32, default: 'everyone' })
  interestedIn!: string;
  @Column({ type: 'varchar', length: 64, default: 'long-term' })
  relationshipGoal!: string;
  @Column({ type: 'varchar', length: 500, nullable: true }) photoUrl!:
    | string
    | null;
  @Column({ type: 'jsonb', default: () => "'[]'::jsonb" }) interests!: string[];
  @Column({ type: 'int', default: 50 }) maxDistance!: number;
  @Column({ type: 'int', default: 60 }) minCompatibility!: number;
  @CreateDateColumn({ type: 'timestamptz' }) createdAt!: Date;
  @UpdateDateColumn({ type: 'timestamptz' }) updatedAt!: Date;
}
