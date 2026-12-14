import { Component, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { IonButton, IonContent, IonIcon, IonSearchbar } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { addOutline, star, trashOutline } from 'ionicons/icons';

import { AppHeaderComponent } from '../components/app-header/app-header.component';
import type { SavedCounter } from '../models/saved-counter';
import { FirebaseCounterService } from '../services/firebase-counter.service';
import { WeatherService } from '../services/weather.service';

@Component({
  selector: 'app-tab2',
  templateUrl: 'tab2.page.html',
  styleUrls: ['tab2.page.scss'],
  imports: [IonButton, IonContent, IonIcon, IonSearchbar, AppHeaderComponent],
})
export class Tab2Page {
  readonly counterService = inject(FirebaseCounterService);
  private readonly weatherService = inject(WeatherService);
  private readonly router = inject(Router);

  readonly filterQuery = signal('');

  readonly filteredCounters = computed<SavedCounter[]>(() => {
    const q = this.filterQuery().trim().toLowerCase();
    const list = (this.counterService.counters() as SavedCounter[]) ?? [];
    if (!q) return list;
    return list.filter((item: SavedCounter) =>
      String(item.name ?? '')
        .toLowerCase()
        .includes(q),
    );
  });

  constructor() {
    addIcons({ addOutline, star, trashOutline });
  }

  async openPlaceWeather(placeName: string, savedTemp: number): Promise<void> {
    const current = this.weatherService.weather();
    this.weatherService.weather.set({
      placeName,
      subtitle: 'Načítám aktuální počasí…',
      latitude: current?.latitude ?? 49.2166,
      longitude: current?.longitude ?? 17.6662,
      temperature: savedTemp,
      apparentTemperature: savedTemp,
      humidity: current?.humidity ?? 75,
      windSpeed: current?.windSpeed ?? 10,
      weatherCode: current?.weatherCode ?? 1,
      weatherLabel: 'Uložený stav',
      weatherIcon: 'partly-sunny-outline',
      isDay: true,
      fetchedAt: new Date().toISOString(),
      fromCache: true,
    });

    await this.router.navigateByUrl('/tabs/tab1');
    await this.weatherService.searchPlaces(placeName);
    const firstMatch = this.weatherService.searchResults()[0];
    if (firstMatch) {
      await this.weatherService.selectPlace(firstMatch);
    } else {
      await this.weatherService.loadByCoordinates(49.2166, 17.6662, placeName, 'Oblíbené místo');
    }
  }

  async removeFavorite(id: string, event: Event): Promise<void> {
    event.stopPropagation();
    await this.counterService.remove(id);
  }

  async addNewPlace(): Promise<void> {
    await this.router.navigateByUrl('/tabs/tab1');
  }
}
