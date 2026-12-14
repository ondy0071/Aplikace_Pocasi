import { Component, type OnInit, inject, signal, viewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  IonButton,
  IonContent,
  IonHeader,
  IonIcon,
  IonItem,
  IonLabel,
  IonList,
  IonModal,
  IonSearchbar,
  IonSpinner,
  IonTitle,
  IonToolbar,
} from '@ionic/angular';
import { addIcons } from 'ionicons';
import { locationOutline, starOutline } from 'ionicons/icons';

import { AppHeaderComponent } from '../components/app-header/app-header.component';
import { WeatherCardComponent } from '../components/weather-card/weather-card.component';
import type { SavedCounter } from '../models/saved-counter';
import type { GeoPlace } from '../models/weather.model';
import { FirebaseCounterService } from '../services/firebase-counter.service';
import { WeatherService } from '../services/weather.service';

@Component({
  selector: 'app-tab1',
  templateUrl: 'tab1.page.html',
  styleUrls: ['tab1.page.scss'],
  imports: [
    FormsModule,
    IonButton,
    IonContent,
    IonHeader,
    IonIcon,
    IonItem,
    IonLabel,
    IonList,
    IonModal,
    IonSearchbar,
    IonSpinner,
    IonTitle,
    IonToolbar,
    AppHeaderComponent,
    WeatherCardComponent,
  ],
})
export class Tab1Page implements OnInit {
  readonly weatherService = inject(WeatherService);
  readonly counterService = inject(FirebaseCounterService);

  private readonly duplicateModal = viewChild<IonModal>('duplicateModal');

  searchQuery = '';
  readonly duplicateCityName = signal<string | null>(null);

  constructor() {
    addIcons({ locationOutline, starOutline });
  }

  ngOnInit(): void {
    void this.weatherService.loadDefaultWeather();
  }

  onSearchChange(): void {
    void this.weatherService.searchPlaces(this.searchQuery);
  }

  formatPlaceSubtitle(place: GeoPlace): string {
    const parts: string[] = [];
    if (place.admin1) parts.push(place.admin1);
    if (place.country) parts.push(place.country);
    return parts.join(', ');
  }

  async selectSearchResult(place: GeoPlace): Promise<void> {
    this.searchQuery = '';
    await this.weatherService.selectPlace(place);
  }

  async useLocation(): Promise<void> {
    await this.weatherService.loadCurrentLocationWeather();
  }

  async saveToFavorites(): Promise<void> {
    const w = this.weatherService.weather();
    if (!w) return;

    const normalizedName = w.placeName.trim().toLowerCase();
    const alreadyExists = this.counterService
      .counters()
      .some((item) => item.name.trim().toLowerCase() === normalizedName);

    if (alreadyExists) {
      this.duplicateCityName.set(w.placeName);
      return;
    }

    const favoriteRecord = {
      id: `${w.placeName.toLowerCase().replace(/[^a-z0-9]+/gi, '-')}-${Date.now()}`,
      name: w.placeName,
      value: Math.round(w.temperature),
      createdAt: new Date().toISOString(),
    } as SavedCounter;

    await this.counterService.add(favoriteRecord);
  }

  async closeDuplicateModal(): Promise<void> {
    this.duplicateCityName.set(null);
    await this.duplicateModal()
      ?.dismiss()
      .catch(() => undefined);
  }
}
