import { AvatarConfig } from './avatar';
import { CivicRank, Point2D } from '../game/isometric';

export interface UserProfile {
  userId: string;
  name: string;
  tag: string;
  rank: CivicRank;
  xp: number;
  tacoCoins: number;
  regionId: string;
  currentDistrictId: string;
  status: string;
  title: string;
  clan: string;
  bio: string;
  avatar: AvatarConfig;
  position: Point2D;
  createdAt: string;
  updatedAt: string;
}

export interface PlayerPresence {
  userId: string;
  name: string;
  rank: CivicRank;
  regionId: string;
  districtId: string;
  avatar: AvatarConfig;
  position: Point2D;
  status: string;
  lastPing: string;
}

export interface PlayerSession {
  id: string;
  userId: string;
  startedAt: string;
  lastActiveAt: string;
  userAgent: string;
}

export interface LifeEvent {
  id: string;
  title: string;
  type: 'milestone' | 'rank_up' | 'quest_completed' | 'duel' | 'civic_duty';
  description: string;
  timestamp: string;
  reward?: string;
  districtName: string;
  icon: string;
}
