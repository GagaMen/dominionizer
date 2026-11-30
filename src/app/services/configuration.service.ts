import { SpecialCardsCount } from '../models/special-cards-count';
import { Injectable, inject, signal } from '@angular/core';
import { Configuration } from '../models/configuration';
import { Edition } from '../models/edition';
import { CardTypeId } from '../models/card-type';
import { CardService } from './card.service';
import { Card } from '../models/card';
import { EditionService } from './edition.service';
import { StorageService } from './storage.service';

const defaultSpecialCardsCount: SpecialCardsCount = {
    events: 0,
    landmarks: 0,
    projects: 0,
    ways: 0,
    traits: 0,
};

// derived from a typed object, so the compiler reports a key the interface adds or drops
const specialCardsCountKeys: string[] = Object.keys(defaultSpecialCardsCount);

function isEditionIds(value: unknown): value is string[] {
    return Array.isArray(value) && value.every((id: unknown) => typeof id === 'string');
}

function isSpecialCardsCount(value: unknown): value is SpecialCardsCount {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        return false;
    }

    const entries = Object.entries(value);

    return (
        entries.length === specialCardsCountKeys.length &&
        entries.every(
            ([key, count]: [string, unknown]) =>
                specialCardsCountKeys.includes(key) &&
                Number.isInteger(count) &&
                Number(count) >= 0,
        )
    );
}

@Injectable({
    providedIn: 'root',
})
export class ConfigurationService {
    private cardService = inject(CardService);
    private editionService = inject(EditionService);
    private storageService = inject(StorageService);

    static readonly editionIdsStorageKey = 'editionIds';
    static readonly specialCardsCountStorageKey = 'specialCardsCount';
    static readonly defaultConfiguration: Configuration = {
        editions: [],
        specialCardsCount: defaultSpecialCardsCount,
    };

    private readonly configurationState = signal<Configuration>({
        editions: this.readStoredEditions(),
        specialCardsCount:
            this.storageService.read(
                ConfigurationService.specialCardsCountStorageKey,
                isSpecialCardsCount,
            ) ?? ConfigurationService.defaultConfiguration.specialCardsCount,
    });

    readonly configuration = this.configurationState.asReadonly();

    private readStoredEditions(): Edition[] {
        const editionIds =
            this.storageService.read(ConfigurationService.editionIdsStorageKey, isEditionIds) ?? [];

        // ids of editions the current data no longer contains drop out here
        return this.editionService.editions.filter((edition: Edition) =>
            editionIds.includes(edition.id),
        );
    }

    updateEditions(editions: Edition[]): void {
        this.configurationState.update((configuration: Configuration) => ({
            ...configuration,
            editions,
        }));
        this.storageService.write(
            ConfigurationService.editionIdsStorageKey,
            editions.map((edition: Edition) => edition.id),
        );
    }

    updateSpecialCardsCount(count: SpecialCardsCount): void {
        this.configurationState.update((configuration: Configuration) => ({
            ...configuration,
            specialCardsCount: count,
        }));
        this.storageService.write(ConfigurationService.specialCardsCountStorageKey, count);
    }

    isCardTypeAvailable(type: CardTypeId): boolean {
        const enabledEditionIds = this.configuration().editions.map(
            (edition: Edition) => edition.id,
        );

        return this.cardService
            .findByCardType(type)
            .some((card: Card) =>
                card.editions.some((edition: Edition) => enabledEditionIds.includes(edition.id)),
            );
    }
}
