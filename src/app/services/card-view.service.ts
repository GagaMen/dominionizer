import { Injectable, computed, inject, signal } from '@angular/core';
import { StorageService } from './storage.service';

export interface CardView {
    showDescription: boolean;
    showImage: boolean;
}

function isCardView(value: unknown): value is CardView {
    const cardView = value as Partial<CardView> | null;

    return (
        typeof cardView === 'object' &&
        cardView !== null &&
        typeof cardView.showDescription === 'boolean' &&
        typeof cardView.showImage === 'boolean'
    );
}

/** Holds which parts of a card the set shows besides name, types and cost. */
@Injectable({
    providedIn: 'root',
})
export class CardViewService {
    private storageService = inject(StorageService);

    static readonly storageKey = 'cardView';
    static readonly defaultCardView: CardView = {
        showDescription: false,
        showImage: false,
    };

    private readonly cardViewState = signal<CardView>(
        this.storageService.read(CardViewService.storageKey, isCardView) ??
            CardViewService.defaultCardView,
    );

    readonly cardView = this.cardViewState.asReadonly();

    /** Whether a card shows more than its header, the set then lays out narrower cards. */
    readonly showsDetails = computed(() => {
        const cardView = this.cardView();

        return cardView.showDescription || cardView.showImage;
    });

    toggleDescription(): void {
        this.update({ showDescription: !this.cardView().showDescription });
    }

    toggleImage(): void {
        this.update({ showImage: !this.cardView().showImage });
    }

    private update(change: Partial<CardView>): void {
        this.cardViewState.update((cardView: CardView) => ({ ...cardView, ...change }));
        this.storageService.write(CardViewService.storageKey, this.cardView());
    }
}
