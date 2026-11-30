import { Injectable, inject } from '@angular/core';
import { ComplaintQuery, SpringPage } from '../models/api.model';
import {
  ComplaintDetail,
  ComplaintSummary,
  CreateComplaintRequest,
  HistoryItem,
} from '../models/complaint.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class ComplaintService {
  private readonly api = inject(ApiService);

  search(query: ComplaintQuery) {
    return this.api.get<SpringPage<ComplaintSummary>>('/complaints', {
      page: query.page ?? 0,
      size: query.size ?? 10,
      q: query.q,
      status: query.status,
      priority: query.priority,
      categoryId: query.categoryId ?? undefined,
      from: query.from,
      to: query.to,
    });
  }

  create(body: CreateComplaintRequest) {
    return this.api.post<ComplaintSummary>('/complaints', body);
  }

  get(id: number) {
    return this.api.get<ComplaintDetail>(`/complaints/${id}`);
  }

  trackByReference(referenceNo: string) {
    return this.api.get<ComplaintSummary>(`/complaints/ref/${encodeURIComponent(referenceNo.trim())}`);
  }

  history(id: number) {
    return this.api.get<HistoryItem[]>(`/complaints/${id}/history`);
  }

  close(id: number) {
    return this.api.post<ComplaintDetail>(`/complaints/${id}/close`, {});
  }

  feedback(id: number, rating: number, comments?: string) {
    return this.api.post<ComplaintDetail>(`/complaints/${id}/feedback`, { rating, comments });
  }
}
