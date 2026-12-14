import { DatePipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { IonButton, IonContent, IonSelect, IonSelectOption, IonSpinner } from '@ionic/angular';

import { AppHeaderComponent } from '../components/app-header/app-header.component';
import { getCzechNameDay } from '../models/czech-namedays';
import { daysUntil, localDateIso } from '../models/holiday-date';
import type { PublicHoliday } from '../models/public-holiday';
import { HolidayApiService } from '../services/holiday-api.service';

export type SeasonKey = 'spring' | 'summer' | 'autumn' | 'winter';

@Component({
  selector: 'app-tab3',
  templateUrl: 'tab3.page.html',
  styleUrls: ['tab3.page.scss'],
  imports: [DatePipe, IonButton, IonContent, IonSelect, IonSelectOption, IonSpinner, AppHeaderComponent],
})
export class Tab3Page {
  private readonly holidayApi = inject(HolidayApiService);

  readonly holidays = signal<PublicHoliday[]>([]);
  readonly selectedSeason = signal<SeasonKey>('winter');
  readonly selectedId = signal('');
  readonly today = signal(localDateIso());
  readonly loading = signal(false);
  readonly refreshingNameDay = signal(false);
  readonly errorMessage = signal('');

  readonly seasons: { key: SeasonKey; label: string; months: string }[] = [
    { key: 'spring', label: 'Jarní', months: 'Bře – Kvě' },
    { key: 'summer', label: 'Letní', months: 'Čer – Srp' },
    { key: 'autumn', label: 'Podzimní', months: 'Zář – Lis' },
    { key: 'winter', label: 'Zimní', months: 'Pro – Úno' },
  ];

  readonly todayNameDay = computed(() => getCzechNameDay(this.today()));
  readonly nextHoliday = computed(() => this.holidays()[0] ?? null);

  readonly nextHolidayDays = computed(() => {
    const n = this.nextHoliday();
    return n ? daysUntil(n.startDate, this.today()) : null;
  });

  readonly upcomingList = computed(() => this.holidays().slice(1, 11));

  readonly seasonHolidays = computed(() =>
    this.holidays().filter((h) => this.detectSeason(h.startDate) === this.selectedSeason()),
  );

  readonly selectedHoliday = computed(() => {
    const list = this.seasonHolidays();
    return list.find((h) => h.id === this.selectedId()) ?? list[0] ?? null;
  });

  readonly remainingDays = computed(() => {
    const h = this.selectedHoliday();
    return h ? daysUntil(h.startDate, this.today()) : null;
  });

  async ionViewWillEnter(): Promise<void> {
    await this.loadHolidays();
  }

  holidayName(holiday: PublicHoliday): string {
    return holiday.name[0]?.text ?? 'Svátek bez názvu';
  }

  daysUntilHoliday(holiday: PublicHoliday): number {
    return daysUntil(holiday.startDate, this.today());
  }

  selectSeason(season: SeasonKey): void {
    this.selectedSeason.set(season);
    const match = this.holidays().filter((h) => this.detectSeason(h.startDate) === season);
    this.selectedId.set(match[0]?.id ?? '');
  }

  private detectSeason(isoDate: string): SeasonKey {
    const m = Number(isoDate.slice(5, 7));
    if (m >= 3 && m <= 5) return 'spring';
    if (m >= 6 && m <= 8) return 'summer';
    if (m >= 9 && m <= 11) return 'autumn';
    return 'winter';
  }

  async loadHolidays(): Promise<void> {
    if (this.loading()) return;
    const now = new Date();
    const today = localDateIso(now);
    const nextYear = now.getFullYear() + 1;
    this.today.set(today);
    this.loading.set(true);
    this.refreshingNameDay.set(true);
    this.errorMessage.set('');
    this.holidays.set([]);
    this.selectedId.set('');

    setTimeout(() => {
      this.refreshingNameDay.set(false);
    }, 180);

    try {
      const holidays = await this.holidayApi.getHolidays(today, `${nextYear}-12-31`);
      const upcoming = holidays.filter((h) => h.startDate >= today);
      this.holidays.set(upcoming);
      const first = upcoming[0];
      if (first) {
        this.selectedSeason.set(this.detectSeason(first.startDate));
        this.selectedId.set(first.id);
      }
    } catch (err) {
      console.error('Svátky se nepodařilo načíst.', err);
      this.errorMessage.set('Svátky se nepodařilo načíst. Zkuste to znovu.');
    } finally {
      this.loading.set(false);
    }
  }
}
