import { Injectable, inject, signal } from '@angular/core';
import {
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  setDoc,
} from 'firebase/firestore';
import { firestore } from '../firebase.client';
import { SavedCounter } from '../models/saved-counter';
import { FirebaseAuthService } from './firebase-auth.service';

@Injectable({ providedIn: 'root' })
export class FirebaseCounterService {
  private readonly auth = inject(FirebaseAuthService);
  private readonly countersState = signal<SavedCounter[]>([]);
  private readonly initializedState = signal(false);
  private readonly errorState = signal('');

  readonly counters = this.countersState.asReadonly();
  readonly initialized = this.initializedState.asReadonly();
  readonly errorMessage = this.errorState.asReadonly();

  private async userCounters() {
    const uid = await this.auth.initialize();
    return collection(firestore, 'users', uid, 'counters');
  }

  async load(): Promise<void> {
    this.errorState.set('');

    try {
      const counters = await this.userCounters();
      const snapshot = await getDocs(query(counters, orderBy('createdAt', 'desc')));
      const items = snapshot.docs.map((item) => item.data() as SavedCounter);
      this.countersState.set(items);
    } catch (error) {
      console.error(error);
      this.errorState.set('Historii se nepodařilo načíst.');
    } finally {
      this.initializedState.set(true);
    }
  }

  async initialize(): Promise<void> {
    await this.load();
  }

  async add(counter: SavedCounter): Promise<void> {
    this.errorState.set('');

    try {
      const counters = await this.userCounters();
      await setDoc(doc(counters, counter.id), counter);
      await this.load();
    } catch (error) {
      console.error(error);
      this.errorState.set('Záznam se nepodařilo uložit.');
    }
  }

  async remove(id: string): Promise<void> {
    this.errorState.set('');

    try {
      const counters = await this.userCounters();
      await deleteDoc(doc(counters, id));
      await this.load();
    } catch (error) {
      console.error(error);
      this.errorState.set('Záznam se nepodařilo odstranit.');
    }
  }

  async clear(): Promise<void> {
    this.errorState.set('');

    try {
      const counters = await this.userCounters();
      const snapshot = await getDocs(counters);
      await Promise.all(snapshot.docs.map((item) => deleteDoc(item.ref)));
      await this.load();
    } catch (error) {
      console.error(error);
      this.errorState.set('Historii se nepodařilo vymazat.');
    }
  }
}