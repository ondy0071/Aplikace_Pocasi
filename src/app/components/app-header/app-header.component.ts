import { Component, inject, input, signal, viewChild } from '@angular/core';
import { Router } from '@angular/router';
import { IonButton, IonButtons, IonContent, IonHeader, IonIcon, IonModal, IonTitle, IonToolbar } from '@ionic/angular';
import { addIcons } from 'ionicons';
import { arrowBackOutline, informationCircleOutline, logOutOutline } from 'ionicons/icons';

import { FirebaseAuthService } from '../../services/firebase-auth.service';

@Component({
  selector: 'app-app-header',
  standalone: true,
  imports: [IonHeader, IonToolbar, IonTitle, IonButtons, IonButton, IonIcon, IonModal, IonContent],
  template: `
    <ion-header [translucent]="true">
      <ion-toolbar>
        <div style="display:flex;align-items:center;gap:8px;padding-left:12px;">
          <img [src]="iconSrc()" alt="" style="width:24px;height:24px;object-fit:contain;" />
          <ion-title>{{ title() }}</ion-title>
        </div>

        <ion-buttons slot="end">
          <ion-button type="button" fill="clear" aria-label="Informace o aplikaci" (click)="openInfo()">
            <ion-icon slot="icon-only" name="information-circle-outline"></ion-icon>
          </ion-button>
          <ion-button type="button" fill="clear" (click)="signOut()">
            <ion-icon slot="start" name="log-out-outline"></ion-icon>
            Odhlásit
          </ion-button>
        </ion-buttons>
      </ion-toolbar>
    </ion-header>

    <ion-modal #infoModal [isOpen]="infoOpen()" [backdropDismiss]="true" (didDismiss)="onModalDismissed()">
      <ng-template>
        <ion-header>
          <ion-toolbar>
            <ion-title>O aplikaci</ion-title>
            <ion-buttons slot="end">
              <ion-button type="button" (click)="closeInfo()">Zavřít</ion-button>
            </ion-buttons>
          </ion-toolbar>
        </ion-header>
        <ion-content class="ion-padding">
          <div style="max-width:560px;margin:0 auto;display:flex;flex-direction:column;gap:14px;">
            <div style="background:#121218;border:1px solid rgba(212,175,55,0.22);border-radius:16px;padding:16px;">
              <h2 style="margin:0 0 8px;">Počasí a svátky</h2>
              <p style="margin:4px 0;"><strong>Autor:</strong> Ondřej Kurtin</p>
              <p style="margin:4px 0;"><strong>Platforma:</strong> Ionic / Angular / Capacitor</p>
              <p style="margin:8px 0 0;color:#d4d4d8;">
                Zdroje dat:
                <a href="https://open-meteo.com/" target="_blank" rel="noopener" style="color:#e6c687;"
                  >Open-Meteo API</a
                >,
                <a href="https://www.openholidaysapi.org/en/" target="_blank" rel="noopener" style="color:#e6c687;">
                  OpenHolidays API
                </a>
                (<a
                  href="https://www.openholidaysapi.org/en/faq/"
                  target="_blank"
                  rel="noopener"
                  style="color:#e6c687;"
                >
                  licence ODbL </a
                >).
              </p>
            </div>

            <ion-button
              type="button"
              expand="block"
              style="--background:#d4af37;--color:#0a0a0e;font-weight:700;"
              (click)="goToWeather()"
            >
              <ion-icon slot="start" name="arrow-back-outline"></ion-icon>
              Zpět na Počasí
            </ion-button>
          </div>
        </ion-content>
      </ng-template>
    </ion-modal>
  `,
})
export class AppHeaderComponent {
  readonly title = input.required<string>();
  readonly iconSrc = input.required<string>();

  private readonly infoModal = viewChild<IonModal>('infoModal');
  private readonly authService = inject(FirebaseAuthService);
  private readonly router = inject(Router);
  readonly infoOpen = signal(false);

  constructor() {
    addIcons({ informationCircleOutline, logOutOutline, arrowBackOutline });
  }

  openInfo(): void {
    this.infoOpen.set(true);
  }

  async closeInfo(): Promise<void> {
    this.infoOpen.set(false);
    await this.infoModal()
      ?.dismiss()
      .catch(() => undefined);
  }

  onModalDismissed(): void {
    this.infoOpen.set(false);
  }

  async goToWeather(): Promise<void> {
    await this.closeInfo();
    await this.router.navigateByUrl('/tabs/tab1');
  }

  async signOut(): Promise<void> {
    await this.closeInfo();
    await this.authService.logout();
  }
}
