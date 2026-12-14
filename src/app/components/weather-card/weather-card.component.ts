import { Component, input } from '@angular/core';
import { IonCard, IonCardContent, IonIcon, IonText } from '@ionic/angular';
import { addIcons } from 'ionicons';
import {
  cloudOutline,
  cloudyOutline,
  locationOutline,
  partlySunnyOutline,
  rainyOutline,
  snowOutline,
  speedometerOutline,
  sunnyOutline,
  thermometerOutline,
  thunderstormOutline,
  waterOutline,
} from 'ionicons/icons';

import type { CurrentWeatherData } from '../../models/weather.model';

@Component({
  selector: 'app-weather-card',
  standalone: true,
  imports: [IonCard, IonCardContent, IonIcon, IonText],
  template: `
    @if (data(); as w) {
      <ion-card
        style="background:#121218;border:1px solid rgba(212,175,55,0.18);border-radius:18px;margin:8px 0 16px;color:#f4f4f6;"
      >
        <ion-card-content>
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:12px;">
            <div>
              @if (isCurrentLocationMode(w)) {
                <div style="display:flex;align-items:center;gap:6px;font-size:1.15rem;font-weight:700;color:#fff;">
                  <ion-icon name="location-outline" style="color:#e6c687;"></ion-icon>
                  <span>Aktuální poloha</span>
                </div>
                <div style="font-size:1.05rem;font-weight:700;color:#e6c687;margin-top:4px;">
                  {{ w.placeName }}
                </div>
                <div style="font-size:0.84rem;color:#a1a1aa;margin-top:2px;">
                  GPS lokace ({{ w.latitude.toFixed(2) }}, {{ w.longitude.toFixed(2) }})
                </div>
              } @else {
                <div style="display:flex;align-items:center;gap:6px;font-size:1.15rem;font-weight:700;color:#fff;">
                  <ion-icon name="location-outline" style="color:#e6c687;"></ion-icon>
                  <span>{{ w.placeName }}</span>
                </div>
                <div style="font-size:0.84rem;color:#a1a1aa;margin-top:4px;">
                  {{ formatSubtitle(w) }} ({{ w.latitude.toFixed(2) }}, {{ w.longitude.toFixed(2) }})
                </div>
              }
            </div>
            <div
              style="display:inline-flex;align-items:center;gap:6px;padding:6px 10px;border-radius:999px;background:rgba(212,175,55,0.14);border:1px solid rgba(212,175,55,0.3);color:#e6c687;font-size:0.85rem;font-weight:600;white-space:nowrap;"
            >
              <ion-icon [name]="w.weatherIcon"></ion-icon>
              <span>{{ w.weatherLabel }}</span>
            </div>
          </div>

          <div style="display:flex;justify-content:space-between;align-items:center;gap:12px;margin:18px 0 14px;">
            <div>
              <div style="font-size:2.8rem;font-weight:800;line-height:1;color:#fff;">{{ w.temperature }}°C</div>
              <div style="font-size:0.88rem;color:#d4d4d8;margin-top:8px;">
                <ion-icon name="thermometer-outline" style="color:#e6c687;"></ion-icon>
                Pocitově: <strong>{{ w.apparentTemperature }}°C</strong>
              </div>
            </div>
            <div
              style="width:54px;height:54px;border-radius:16px;background:rgba(212,175,55,0.12);border:1px solid rgba(212,175,55,0.28);display:flex;align-items:center;justify-content:center;color:#e6c687;font-size:1.8rem;"
            >
              <ion-icon [name]="w.weatherIcon"></ion-icon>
            </div>
          </div>

          @if (w.hourly && w.hourly.length > 0) {
            <div
              style="display:grid;grid-template-columns:repeat(5,1fr);gap:6px;padding:12px 6px;margin:12px 0 14px;border-top:1px solid rgba(255,255,255,0.08);border-bottom:1px solid rgba(255,255,255,0.08);text-align:center;"
            >
              @for (h of w.hourly; track h.timeLabel) {
                <div style="display:flex;flex-direction:column;align-items:center;gap:4px;">
                  <span style="font-size:0.78rem;color:#a1a1aa;">{{ h.timeLabel }}</span>
                  <ion-icon [name]="h.weatherIcon" style="font-size:1.15rem;color:#e6c687;"></ion-icon>
                  <strong style="font-size:0.9rem;color:#f4f4f6;">{{ h.temperature }}°</strong>
                </div>
              }
            </div>
          }

          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:10px;">
            <div
              style="background:#0a0a0e;border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:10px 12px;"
            >
              <div style="font-size:0.8rem;color:#a1a1aa;display:flex;align-items:center;gap:6px;">
                <ion-icon name="water-outline" style="color:#e6c687;"></ion-icon> Vlhkost
              </div>
              <div style="font-size:1.05rem;font-weight:700;color:#f4f4f6;margin-top:4px;">{{ w.humidity }} %</div>
            </div>

            <div
              style="background:#0a0a0e;border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:10px 12px;"
            >
              <div style="font-size:0.8rem;color:#a1a1aa;display:flex;align-items:center;gap:6px;">
                <ion-icon name="cloud-outline" style="color:#e6c687;"></ion-icon> Vítr
              </div>
              <div style="font-size:1.05rem;font-weight:700;color:#f4f4f6;margin-top:4px;">{{ w.windSpeed }} km/h</div>
            </div>

            <div
              style="background:#0a0a0e;border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:10px 12px;"
            >
              <div style="font-size:0.8rem;color:#a1a1aa;display:flex;align-items:center;gap:6px;">
                <ion-icon name="speedometer-outline" style="color:#e6c687;"></ion-icon> Tlak
              </div>
              <div style="font-size:1.05rem;font-weight:700;color:#f4f4f6;margin-top:4px;">
                {{ w.pressure !== undefined ? w.pressure + ' hPa' : '—' }}
              </div>
            </div>

            <div
              style="background:#0a0a0e;border:1px solid rgba(255,255,255,0.08);border-radius:12px;padding:10px 12px;"
            >
              <div style="font-size:0.8rem;color:#a1a1aa;display:flex;align-items:center;gap:6px;">
                <ion-icon name="rainy-outline" style="color:#e6c687;"></ion-icon> Srážky
              </div>
              <div style="font-size:1.05rem;font-weight:700;color:#f4f4f6;margin-top:4px;">
                {{ w.precipitation !== undefined ? w.precipitation + ' mm' : '0 mm' }}
              </div>
            </div>
          </div>

          @if (w.daily && w.daily.length > 0) {
            <div style="margin-top:16px;padding-top:14px;border-top:1px solid rgba(255,255,255,0.08);">
              <div style="font-size:0.9rem;font-weight:700;color:#e4e4e7;margin-bottom:10px;">7denní přehled</div>
              <div style="display:flex;flex-direction:column;gap:8px;">
                @for (d of w.daily; track d.dateLabel) {
                  <div
                    style="display:grid;grid-template-columns:36px 26px 42px 1fr 42px;align-items:center;gap:8px;font-size:0.88rem;"
                  >
                    <strong style="color:#f4f4f6;">{{ d.dateLabel }}</strong>
                    <ion-icon [name]="d.weatherIcon" style="color:#e6c687;font-size:1.1rem;"></ion-icon>
                    <span style="color:#a1a1aa;text-align:right;">{{ d.minTemp }}°</span>
                    <div style="height:6px;border-radius:999px;background:rgba(255,255,255,0.08);overflow:hidden;">
                      <div
                        style="height:100%;width:72%;margin-left:14%;border-radius:999px;background:linear-gradient(90deg,#e6c687,#d4af37);"
                      ></div>
                    </div>
                    <strong style="color:#f4f4f6;">{{ d.maxTemp }}°</strong>
                  </div>
                }
              </div>
            </div>
          }

          @if (w.fromCache) {
            <div style="margin-top:12px;">
              <ion-text color="secondary"><small>Zobrazeno z uložené mezipaměti</small></ion-text>
            </div>
          }
        </ion-card-content>
      </ion-card>
    }
  `,
})
export class WeatherCardComponent {
  readonly data = input<CurrentWeatherData | null>(null);

  constructor() {
    addIcons({
      locationOutline,
      thermometerOutline,
      waterOutline,
      cloudOutline,
      speedometerOutline,
      sunnyOutline,
      partlySunnyOutline,
      cloudyOutline,
      rainyOutline,
      snowOutline,
      thunderstormOutline,
    });
  }

  isCurrentLocationMode(w: CurrentWeatherData): boolean {
    return w.subtitle === 'Aktuální poloha' || w.subtitle === 'Záložní poloha';
  }

  formatSubtitle(w: CurrentWeatherData): string {
    return w.subtitle || 'Česko';
  }
}
