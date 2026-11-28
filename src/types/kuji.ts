export type PrizeGrade = 'A' | 'B' | 'C' | 'D';

export type TicketStatus = 'unopened' | 'opened';

export interface Ticket {
  id: number;
  grade: PrizeGrade;
  status: TicketStatus;
}

export interface PrizeDistribution {
  grade: PrizeGrade;
  count: number;
}

export interface PrizeInfo {
  grade: PrizeGrade;
  name: string;
  subtitle: string;
  imageUrl?: string;
}
