import { Point2D } from '../game/isometric';
import { AvatarConfig } from './avatar';

export type DistrictId =
  | 'district_admin'
  | 'district_politics'
  | 'district_commerce'
  | 'district_missions'
  | 'district_residential'
  | 'district_combat'
  | 'district_events'
  | 'district_security';

export interface BuildingAction {
  id: string;
  label: string;
  icon: string;
  description: string;
  type: 'dialogue' | 'quest' | 'shop' | 'inspect' | 'record';
  actionHandlerKey?: string;
}

export interface BuildingNPC {
  name: string;
  title: string;
  dialogue: string;
  avatar: Partial<AvatarConfig>;
}

export interface Building {
  id: string;
  districtId: DistrictId;
  name: string;
  japaneseTitle: string;
  type: string;
  description: string;
  lore: string;
  icon: string;
  gridPosition: Point2D;
  size: { width: number; height: number };
  accentColor: string;
  floors: number;
  npc: BuildingNPC;
  actions: BuildingAction[];
  interiorType: 'admin' | 'chamber' | 'market' | 'dojo' | 'salon' | 'arena' | 'stage' | 'hq';
}

export interface District {
  id: DistrictId;
  name: string;
  japaneseName: string;
  category: string;
  badge: string;
  color: string;
  accent: string;
  ambientSoundName: string;
  description: string;
  lore: string;
  gridSize: { width: number; height: number };
  buildings: Building[];
  obstacles: Point2D[];
}

export interface Region {
  id: string;
  name: string;
  code: string;
  description: string;
  districtsCount: number;
  capitalDistrictId: DistrictId;
}
