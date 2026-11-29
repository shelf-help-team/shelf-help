/**
 * Shelf Help - Scan Session State
 *
 * Hands data from one screen to the next: scan results to the confirm
 * screen, a dish result to the dish screen, and "find similar recipes"
 * to the Cookbook. Held in memory only; nothing here is saved.
 */

import { useSyncExternalStore } from 'react';

import type { DishScanResponse, ScannedItem } from '../types/scan';

export interface ScanSession {
  detected: ScannedItem[];
  dish: DishScanResponse | null;
  dishPhotoUri: string | null;
  similarTo: string | null;
}

let session: ScanSession = {
  detected: [],
  dish: null,
  dishPhotoUri: null,
  similarTo: null,
};

type Listener = () => void;

const listeners = new Set<Listener>();

function subscribe(listener: Listener): () => void {
  listeners.add(listener);

  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): ScanSession {
  return session;
}

function update(changes: Partial<ScanSession>): void {
  session = { ...session, ...changes };

  listeners.forEach((listener) => listener());
}

export const scanSession = {
  get(): ScanSession {
    return session;
  },

  setDetected(items: ScannedItem[]): void {
    update({ detected: items });
  },

  setDish(dish: DishScanResponse | null, photoUri: string | null): void {
    update({ dish, dishPhotoUri: photoUri });
  },

  setSimilarTo(name: string | null): void {
    update({ similarTo: name });
  },

  /** Returns the "find similar" request once, then clears it. */
  takeSimilarTo(): string | null {
    const name = session.similarTo;

    if (name !== null) update({ similarTo: null });

    return name;
  },
};

export function useScanSession(): ScanSession {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
