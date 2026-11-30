import { ComplaintStatus, Priority } from './enums';

export interface ComplaintSummary {
  id: number;
  referenceNo: string;
  title: string;
  categoryName: string;
  categoryId: number;
  location: string;
  priority: Priority;
  status: ComplaintStatus;
  createdAt: string;
  updatedAt: string;
}

export interface HistoryItem {
  id: number;
  oldStatus: ComplaintStatus | null;
  newStatus: ComplaintStatus;
  changedByName: string;
  notes: string | null;
  changedAt: string;
}

export interface FeedbackItem {
  id: number;
  rating: number;
  comments: string | null;
  submittedAt: string;
}

export interface ComplaintDetail {
  summary: ComplaintSummary;
  description: string;
  history: HistoryItem[];
  feedback: FeedbackItem | null;
}

export interface CreateComplaintRequest {
  title: string;
  description: string;
  categoryId: number;
  location: string;
  priority: Priority;
}
