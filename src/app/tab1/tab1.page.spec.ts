import type { ComponentFixture } from '@angular/core/testing';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { SavedCounter } from '../models/saved-counter';
import { CounterService } from '../services/counter.service';

import { Tab1Page } from './tab1.page';

describe('Tab1Page', () => {
  let component: Tab1Page;
  let fixture: ComponentFixture<Tab1Page>;
  let addMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    addMock = vi.fn().mockResolvedValue(undefined);

    TestBed.configureTestingModule({
      imports: [Tab1Page],
      providers: [
        {
          provide: CounterService,
          useValue: {
            add: addMock,
          },
        },
      ],
    });

    fixture = TestBed.createComponent(Tab1Page);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should delegate saving to CounterService', async () => {
    const counter: SavedCounter = {
      id: 'first',
      name: 'První',
      value: 1,
      createdAt: '2026-09-17T08:00:00.000Z',
    };

    await component.onSaved(counter);

    expect(addMock).toHaveBeenCalledTimes(1);
    expect(addMock).toHaveBeenCalledWith(counter);
  });
});
