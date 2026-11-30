import { Card } from './../models/card';
import { Set } from './../models/set';
import { Injectable, computed, inject, signal } from '@angular/core';
import { StorageService } from './storage.service';

export type GroupingOption = 'without' | 'byExpansion';
export type SortingOption = 'byName' | 'byCost';

// records instead of arrays, so the compiler reports an option the union adds or drops
const groupingOptions: unknown[] = Object.keys({
    without: true,
    byExpansion: true,
} satisfies Record<GroupingOption, true>);
const sortingOptions: unknown[] = Object.keys({
    byName: true,
    byCost: true,
} satisfies Record<SortingOption, true>);

function isGroupingOption(value: unknown): value is GroupingOption {
    return groupingOptions.includes(value);
}

function isSortingOption(value: unknown): value is SortingOption {
    return sortingOptions.includes(value);
}

@Injectable({
    providedIn: 'root',
})
export class SetService {
    private storageService = inject(StorageService);

    static readonly groupingOptionStorageKey = 'groupingOption';
    static readonly sortingOptionStorageKey = 'sortingOption';
    static readonly defaultSet: Set = {
        kingdomCards: [],
        specialCards: [],
    };
    static readonly defaultGroupingOption: GroupingOption = 'without';
    static readonly defaultSortingOption: SortingOption = 'byName';

    private readonly unorderedSet = signal<Set>(SetService.defaultSet);
    private readonly groupingOptionState = signal<GroupingOption>(
        this.storageService.read(SetService.groupingOptionStorageKey, isGroupingOption) ??
            SetService.defaultGroupingOption,
    );
    private readonly sortingOptionState = signal<SortingOption>(
        this.storageService.read(SetService.sortingOptionStorageKey, isSortingOption) ??
            SetService.defaultSortingOption,
    );

    readonly groupingOption = this.groupingOptionState.asReadonly();
    readonly sortingOption = this.sortingOptionState.asReadonly();
    readonly set = computed<Set>(() => {
        const set = this.unorderedSet();
        const groupingOption = this.groupingOption();
        const sortingOption = this.sortingOption();
        const orderCards = (firstCard: Card, secondCard: Card) =>
            SetService.orderCards(firstCard, secondCard, groupingOption, sortingOption);

        // order copies, a signal does not notify about changes inside of its value
        return {
            kingdomCards: [...set.kingdomCards].sort(orderCards),
            specialCards: [...set.specialCards].sort(orderCards),
        };
    });

    static orderCards(
        firstCard: Card,
        secondCard: Card,
        groupingOption: GroupingOption,
        sortingOption: SortingOption,
    ): number {
        if (groupingOption === 'byExpansion') {
            const expansionComparison = (firstCard.editions[0]?.expansion ?? '').localeCompare(
                secondCard.editions[0]?.expansion ?? '',
            );
            if (expansionComparison !== 0) return expansionComparison;
        }

        switch (sortingOption) {
            case 'byCost': {
                const costComparison = firstCard.cost - secondCard.cost;
                if (costComparison !== 0) return costComparison;
            }
            // falls through
            case 'byName':
                return firstCard.name.localeCompare(secondCard.name);
        }
    }

    updateSet(set: Set): void {
        this.unorderedSet.set(set);
    }

    updateGroupingOption(groupingOption: GroupingOption): void {
        this.groupingOptionState.set(groupingOption);
        this.storageService.write(SetService.groupingOptionStorageKey, groupingOption);
    }

    updateSortingOption(sortingOption: SortingOption): void {
        this.sortingOptionState.set(sortingOption);
        this.storageService.write(SetService.sortingOptionStorageKey, sortingOption);
    }
}
