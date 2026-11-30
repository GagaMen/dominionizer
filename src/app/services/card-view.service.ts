import { Injectable, computed, inject, signal } from '@angular/core';
import { StorageService } from './storage.service';

export type CardViewMode = 'compact' | 'description' | 'image' | 'descriptionAndImage';

// a record instead of an array, so the compiler reports a mode the union adds or drops
const cardViewModes: unknown[] = Object.keys({
    compact: true,
    description: true,
    image: true,
    descriptionAndImage: true,
} satisfies Record<CardViewMode, true>);

function isCardViewMode(value: unknown): value is CardViewMode {
    return cardViewModes.includes(value);
}

/** Holds which parts of a card the set shows besides name, types and cost. */
@Injectable({
    providedIn: 'root',
})
export class CardViewService {
    private storageService = inject(StorageService);

    static readonly storageKey = 'cardViewMode';
    static readonly defaultMode: CardViewMode = 'compact';

    private readonly modeState = signal<CardViewMode>(
        this.storageService.read(CardViewService.storageKey, isCardViewMode) ??
            CardViewService.defaultMode,
    );

    readonly mode = this.modeState.asReadonly();
    readonly showDescription = computed(
        () => this.mode() === 'description' || this.mode() === 'descriptionAndImage',
    );
    readonly showImage = computed(
        () => this.mode() === 'image' || this.mode() === 'descriptionAndImage',
    );

    select(mode: CardViewMode): void {
        this.modeState.set(mode);
        this.storageService.write(CardViewService.storageKey, mode);
    }
}
