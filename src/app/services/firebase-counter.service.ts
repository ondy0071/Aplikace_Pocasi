import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { collection, deleteDoc, doc, getDocs, onSnapshot, orderBy, query, setDoc } from 'firebase/firestore';

import { firestore } from '../firebase.client';
import type { SavedCounter } from '../models/saved-counter';

import { FirebaseAuthService } from './firebase-auth.service';

@Injectable({ providedIn: 'root' })
export class FirebaseCounterService {
  private readonly auth = inject(FirebaseAuthService);
  private readonly owner = signal<string | null>(null);
  private readonly countersState = signal<SavedCounter[]>([]);
  private readonly initializedState = signal(false);
  private readonly errorState = signal('');

  readonly initialized = computed(() => this.owner() === this.auth.userId() && this.initializedState());
  readonly counters = computed(() => (this.initialized() ? this.countersState() : []));
  readonly errorMessage = computed(() => (this.owner() === this.auth.userId() ? this.errorState() : ''));

  constructor() {
    effect((onCleanup) => {
      const uid = this.auth.userId();
      this.owner.set(uid);
      this.countersState.set([]);
      this.initializedState.set(false);
      this.errorState.set('');

      if (uid !== null) {
        const unsubscribe = this.connect(uid);
        if (unsubscribe) {
          onCleanup(unsubscribe);
        }
      }
    });
  }

  private userCounters(uid: string) {
    return collection(firestore, 'users', uid, 'counters');
  }

  private connect(uid: string) {
    try {
      const counters = this.userCounters(uid);
      const q = query(counters, orderBy('createdAt', 'desc'));
      return onSnapshot(
        q,
        (snapshot) => {
          const items = snapshot.docs.map((item) => item.data() as SavedCounter);
          this.countersState.set(items);
          this.initializedState.set(true);
        },
        (error) => {
          console.error(error);
          this.errorState.set('Historii se nepodařilo načíst.');
          this.initializedState.set(true);
        },
      );
    } catch (error) {
      console.error(error);
      this.errorState.set('Historii se nepodařilo načíst.');
      this.initializedState.set(true);
      return undefined;
    }
  }

  async add(counter: SavedCounter): Promise<void> {
    const uid = this.auth.userId();
    if (uid === null) {
      return;
    }

    this.errorState.set('');

    try {
      const counters = this.userCounters(uid);
      await setDoc(doc(counters, counter.id), counter);
      await getDocs(counters);
    } catch (error) {
      console.error(error);
      if (this.auth.userId() === uid) {
        this.errorState.set('Záznam se nepodařilo uložit.');
      }
    }
  }

  async remove(id: string): Promise<void> {
    const uid = this.auth.userId();
    if (uid === null) {
      return;
    }

    this.errorState.set('');

    try {
      const counters = this.userCounters(uid);
      await deleteDoc(doc(counters, id));
    } catch (error) {
      console.error(error);
      if (this.auth.userId() === uid) {
        this.errorState.set('Záznam se nepodařilo odstranit.');
      }
    }
  }

  async clear(): Promise<void> {
    const uid = this.auth.userId();
    if (uid === null) {
      return;
    }

    this.errorState.set('');

    try {
      const counters = this.userCounters(uid);
      const items = this.counters();
      await Promise.all(items.map((item) => deleteDoc(doc(counters, item.id))));
    } catch (error) {
      console.error(error);
      if (this.auth.userId() === uid) {
        this.errorState.set('Historii se nepodařilo vymazat.');
      }
    }
  }
}
