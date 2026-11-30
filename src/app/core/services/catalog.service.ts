import { Injectable, inject } from '@angular/core';
import { Category } from '../models/catalog.model';
import { ApiService } from './api.service';

@Injectable({ providedIn: 'root' })
export class CatalogService {
  private readonly api = inject(ApiService);

  categories() {
    return this.api.get<Category[]>('/categories');
  }
}
