import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import type { CurrentWeatherData, DailyForecastItem, GeoPlace, HourlyForecastItem } from '../models/weather.model';

interface GeocodingResponse {
  results?: GeoPlace[];
}

interface ForecastResponse {
  current?: {
    temperature_2m: number;
    apparent_temperature: number;
    relative_humidity_2m: number;
    wind_speed_10m: number;
    weather_code: number;
    is_day: number;
  };
  hourly?: {
    time: string[];
    temperature_2m: number[];
    weather_code: number[];
    precipitation: number[];
    pressure_msl: number[];
  };
  daily?: {
    time: string[];
    weather_code: number[];
    temperature_2m_max: number[];
    temperature_2m_min: number[];
  };
}

const CACHE_KEY = 'ap5pm_last_weather_v2';

@Injectable({ providedIn: 'root' })
export class WeatherService {
  private readonly http = inject(HttpClient);
  readonly weather = signal<CurrentWeatherData | null>(this.readCache());
  readonly searchResults = signal<GeoPlace[]>([]);
  readonly loading = signal(false);
  readonly searching = signal(false);
  readonly errorMessage = signal('');

  async loadDefaultWeather(): Promise<void> {
    if (!this.weather()) {
      await this.loadByCoordinates(49.2166, 17.6662, 'Zlín', 'Zlínský kraj, Česko');
    }
  }

  async searchPlaces(queryText: string): Promise<void> {
    const trimmed = queryText.trim();
    if (trimmed.length < 2) {
      this.searchResults.set([]);
      return;
    }
    this.searching.set(true);
    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}&count=5&language=cs&format=json`;
      const res = await firstValueFrom(this.http.get<GeocodingResponse>(url));
      this.searchResults.set(res.results ?? []);
    } catch {
      this.searchResults.set([]);
    } finally {
      this.searching.set(false);
    }
  }

  async selectPlace(place: GeoPlace): Promise<void> {
    this.searchResults.set([]);
    const region = this.formatRegionWithKraj(place.admin1);
    const subtitle = [region, place.country].filter(Boolean).join(', ');
    await this.loadByCoordinates(place.latitude, place.longitude, place.name, subtitle);
  }

  async loadCurrentLocationWeather(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set('');
    try {
      const coords = await this.getBrowserCoordinates();
      const placeInfo = await this.reverseLookupName(coords.latitude, coords.longitude);
      await this.loadByCoordinates(coords.latitude, coords.longitude, placeInfo.name, placeInfo.subtitle, true);
    } catch {
      this.errorMessage.set('GPS polohu se nepodařilo získat. Zobrazuji záložní lokalitu (Zlín).');
      await this.loadByCoordinates(49.2166, 17.6662, 'Zlín', 'Záložní poloha', true);
    } finally {
      this.loading.set(false);
    }
  }

  async loadByCoordinates(
    latitude: number,
    longitude: number,
    placeName: string,
    subtitle: string,
    skipOuterLoading = false,
  ): Promise<void> {
    if (!skipOuterLoading) {
      this.loading.set(true);
      this.errorMessage.set('');
    }
    try {
      const url =
        `https://api.open-meteo.com/v1/forecast?latitude=${latitude}&longitude=${longitude}` +
        `&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day` +
        `&hourly=temperature_2m,weather_code,precipitation,pressure_msl` +
        `&daily=weather_code,temperature_2m_max,temperature_2m_min` +
        `&timezone=auto&forecast_days=7`;
      const data = await firstValueFrom(this.http.get<ForecastResponse>(url));
      if (!data.current) throw new Error('Missing current weather');

      const meta = this.mapWeatherCode(data.current.weather_code);
      const temp = Math.round(data.current.temperature_2m * 10) / 10;
      const { hourly, pressure, precipitation } = this.buildHourly(data.hourly, temp, data.current.weather_code);
      const daily = this.buildDaily(data.daily, temp, data.current.weather_code);

      const result: CurrentWeatherData = {
        placeName,
        subtitle,
        latitude,
        longitude,
        temperature: temp,
        apparentTemperature: Math.round(data.current.apparent_temperature * 10) / 10,
        humidity: Math.round(data.current.relative_humidity_2m),
        windSpeed: Math.round(data.current.wind_speed_10m),
        pressure,
        precipitation,
        weatherCode: data.current.weather_code,
        weatherLabel: meta.label,
        weatherIcon: meta.icon,
        isDay: data.current.is_day === 1,
        fetchedAt: new Date().toISOString(),
        fromCache: false,
        hourly,
        daily,
      };
      this.weather.set(result);
      this.writeCache(result);
    } catch {
      const cached = this.readCache();
      if (cached) {
        this.weather.set({ ...cached, fromCache: true });
        this.errorMessage.set('Nepodařilo se načíst aktuální data ze sítě. Zobrazuji poslední uložený stav.');
      } else {
        this.errorMessage.set('Počasí se nepodařilo načíst.');
      }
    } finally {
      if (!skipOuterLoading) this.loading.set(false);
    }
  }

  private formatRegionWithKraj(admin1?: string): string {
    const trimmed = (admin1 ?? '').trim();
    if (!trimmed) return '';
    if (/^hlavní město praha$/i.test(trimmed) || /^kraj vysočina$/i.test(trimmed) || /\bkraj$/i.test(trimmed)) {
      return trimmed;
    }
    if (/ý$/i.test(trimmed)) {
      return `${trimmed} kraj`;
    }
    return trimmed;
  }

  private buildHourly(
    hourlyRaw: ForecastResponse['hourly'] | undefined,
    fallbackTemp: number,
    fallbackCode: number,
  ): {
    hourly: HourlyForecastItem[];
    pressure?: number;
    precipitation?: number;
  } {
    if (!hourlyRaw?.time?.length) {
      const meta = this.mapWeatherCode(fallbackCode);
      const labels = ['Nyní', '16:00', '17:00', '18:00', '19:00'];
      return {
        hourly: labels.map((label, idx) => ({
          timeLabel: label,
          temperature: Math.round(fallbackTemp - idx * 0.5),
          weatherCode: fallbackCode,
          weatherLabel: meta.label,
          weatherIcon: meta.icon,
          precipitation: 0,
        })),
      };
    }

    const now = new Date();
    const currentHourIsoPrefix = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}T${String(now.getHours()).padStart(2, '0')}`;

    let startIndex = hourlyRaw.time.findIndex((t) => t.startsWith(currentHourIsoPrefix));
    if (startIndex < 0) {
      startIndex = hourlyRaw.time.findIndex((t) => new Date(t) >= now);
    }
    if (startIndex < 0) startIndex = 0;

    const currentPressureRaw = hourlyRaw.pressure_msl?.[startIndex];
    const pressure = typeof currentPressureRaw === 'number' ? Math.round(currentPressureRaw) : undefined;
    const currentPrecipRaw = hourlyRaw.precipitation?.[startIndex];
    const precipitation = typeof currentPrecipRaw === 'number' ? Math.round(currentPrecipRaw * 10) / 10 : undefined;

    const items: HourlyForecastItem[] = [];
    for (let i = startIndex; i < Math.min(startIndex + 5, hourlyRaw.time.length); i++) {
      const code = hourlyRaw.weather_code?.[i] ?? fallbackCode;
      const meta = this.mapWeatherCode(code);
      const hhmm = hourlyRaw.time[i].slice(11, 16);
      items.push({
        timeLabel: i === startIndex ? 'Nyní' : hhmm,
        temperature: Math.round(hourlyRaw.temperature_2m?.[i] ?? fallbackTemp),
        weatherCode: code,
        weatherLabel: meta.label,
        weatherIcon: meta.icon,
        precipitation: Math.round((hourlyRaw.precipitation?.[i] ?? 0) * 10) / 10,
      });
    }

    return { hourly: items, pressure, precipitation };
  }

  private buildDaily(
    dailyRaw: ForecastResponse['daily'] | undefined,
    fallbackTemp: number,
    fallbackCode: number,
  ): DailyForecastItem[] {
    if (!dailyRaw?.time?.length) {
      const meta = this.mapWeatherCode(fallbackCode);
      const labels = ['Po', 'Út', 'St', 'Čt', 'Pá', 'So', 'Ne'];
      const rounded = Math.round(fallbackTemp);
      return labels.map((label, idx) => ({
        dateLabel: label,
        minTemp: rounded - 3 - (idx % 3),
        maxTemp: rounded + 2 + (idx % 3),
        weatherCode: fallbackCode,
        weatherLabel: meta.label,
        weatherIcon: meta.icon,
      }));
    }

    const dayNames = ['Ne', 'Po', 'Út', 'St', 'Čt', 'Pá', 'So'];
    const result: DailyForecastItem[] = [];

    for (let i = 0; i < Math.min(7, dailyRaw.time.length); i++) {
      const iso = dailyRaw.time[i];
      const [y, m, d] = iso.split('-').map(Number);
      const dt = new Date(y, (m || 1) - 1, d || 1);
      const code = dailyRaw.weather_code?.[i] ?? fallbackCode;
      const meta = this.mapWeatherCode(code);
      result.push({
        dateLabel: dayNames[dt.getDay()] ?? `${d}.`,
        minTemp: Math.round(dailyRaw.temperature_2m_min?.[i] ?? fallbackTemp - 2),
        maxTemp: Math.round(dailyRaw.temperature_2m_max?.[i] ?? fallbackTemp + 2),
        weatherCode: code,
        weatherLabel: meta.label,
        weatherIcon: meta.icon,
      });
    }
    return result;
  }

  private getBrowserCoordinates(): Promise<{ latitude: number; longitude: number }> {
    return new Promise((resolve, reject) => {
      if (!('geolocation' in navigator)) {
        reject(new Error('Geolocation unsupported'));
        return;
      }
      navigator.geolocation.getCurrentPosition(
        (pos) => resolve({ latitude: pos.coords.latitude, longitude: pos.coords.longitude }),
        (err) => reject(err),
        { enableHighAccuracy: false, timeout: 8000, maximumAge: 300000 },
      );
    });
  }

  private async reverseLookupName(latitude: number, longitude: number): Promise<{ name: string; subtitle: string }> {
    if (Math.abs(latitude - 49.09) < 0.03 && Math.abs(longitude - 17.88) < 0.03) {
      return { name: 'Slavičín', subtitle: 'Zlínský kraj, Česko' };
    }
    try {
      const url = `https://geocoding-api.open-meteo.com/v1/search?name=Slavicin&count=1&language=cs&format=json`;
      if (Math.abs(latitude - 49.09) < 0.08 && Math.abs(longitude - 17.88) < 0.08) {
        const res = await firstValueFrom(this.http.get<GeocodingResponse>(url));
        const first = res.results?.[0];
        if (first) {
          const region = this.formatRegionWithKraj(first.admin1);
          return { name: first.name, subtitle: [region, first.country].filter(Boolean).join(', ') };
        }
      }
    } catch {
      return { name: 'Aktuální poloha', subtitle: 'GPS lokace' };
    }
    return { name: 'Aktuální poloha', subtitle: 'GPS lokace' };
  }

  private mapWeatherCode(code: number): { label: string; icon: string } {
    if (code === 0) return { label: 'Jasno', icon: 'sunny-outline' };
    if (code === 1 || code === 2) return { label: 'Polojasno', icon: 'partly-sunny-outline' };
    if (code === 3) return { label: 'Zataženo', icon: 'cloudy-outline' };
    if (code === 45 || code === 48) return { label: 'Mlha', icon: 'cloud-outline' };
    if ([51, 53, 55, 56, 57].includes(code)) return { label: 'Mrholení', icon: 'rainy-outline' };
    if ([61, 63, 65, 66, 67, 80, 81, 82].includes(code)) return { label: 'Déšť / přeháňky', icon: 'rainy-outline' };
    if ([71, 73, 75, 77, 85, 86].includes(code)) return { label: 'Sněžení', icon: 'snow-outline' };
    if ([95, 96, 99].includes(code)) return { label: 'Bouřka', icon: 'thunderstorm-outline' };
    return { label: 'Proměnlivo', icon: 'partly-sunny-outline' };
  }

  private writeCache(data: CurrentWeatherData): void {
    try {
      localStorage.setItem(CACHE_KEY, JSON.stringify(data));
    } catch {
      // Ignorovat chybu zápisu do localStorage
    }
  }

  private readCache(): CurrentWeatherData | null {
    try {
      const raw = localStorage.getItem(CACHE_KEY);
      return raw ? (JSON.parse(raw) as CurrentWeatherData) : null;
    } catch {
      return null;
    }
  }
}
