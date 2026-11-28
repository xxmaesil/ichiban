export type PrizeGrade = 'A' | 'B' | 'C' | 'D';
export type TicketGrade = PrizeGrade | 'E' | 'F';

export type TicketStatus = 'unopened' | 'opened';

export interface Ticket {
  id: number;
  grade: TicketGrade;
  status: TicketStatus;
  prizeId?: string;
}

export interface DrawableTicket extends Ticket {
  grade: PrizeGrade;
}

export interface PrizeDistribution {
  grade: PrizeGrade;
  count: number;
}

export interface PrizeInfo {
  id: string;
  grade: PrizeGrade;
  name: string;
  subtitle: string;
  imageUrl?: string;
}

export interface AdminConfig {
  password: string;
  totalTickets: number;
  counts: Record<PrizeGrade, number>;
  prizes: Record<PrizeGrade, PrizeInfo[]>;
  confettiCounts: Record<PrizeGrade, number>;
  confettiLayers: Record<PrizeGrade, number>;
}
