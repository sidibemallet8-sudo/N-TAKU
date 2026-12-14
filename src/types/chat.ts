import { CivicRank } from '../game/isometric';
import { DistrictId } from './world';

export interface PublicMessage {
  id: string;
  regionId: string;
  districtId: DistrictId;
  senderId: string;
  senderName: string;
  senderRank: CivicRank;
  content: string;
  createdAt: string;
}

export interface PrivateConversation {
  id: string;
  participantIds: [string, string];
  participantNames: Record<string, string>;
  createdBy: string;
  lastMessage: string;
  createdAt: string;
  updatedAt: string;
}

export interface PrivateMessage {
  id: string;
  conversationId: string;
  senderId: string;
  receiverId: string;
  content: string;
  createdAt: string;
}
