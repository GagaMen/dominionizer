import { when } from 'vitest-when';
import { TestBed } from '@angular/core/testing';

import { ConfigurationService } from './configuration.service';
import { CardService } from './card.service';
import { EditionService } from './edition.service';
import { StorageService } from './storage.service';
import { Configuration } from '../models/configuration';
import { Edition } from '../models/edition';
import { CardTypeId } from '../models/card-type';
import { injectSpy, SpyObj } from 'src/testing/spy-obj';
import { DataFixture } from 'src/testing/data-fixture';

describe('ConfigurationService', () => {
    let configurationService: ConfigurationService;
    let cardServiceSpy: SpyObj<CardService>;
    let storageServiceSpy: SpyObj<StorageService>;
    let editionServiceStub: { editions: Edition[] };
    let dataFixture: DataFixture;

    beforeEach(() => {
        editionServiceStub = { editions: [] };

        TestBed.configureTestingModule({
            providers: [
                ConfigurationService,
                {
                    provide: CardService,
                    useValue: {
                        findByCardType: vi.fn(),
                    },
                },
                { provide: EditionService, useValue: editionServiceStub },
                {
                    provide: StorageService,
                    useValue: {
                        read: vi.fn(),
                        write: vi.fn(),
                    },
                },
            ],
        });

        dataFixture = new DataFixture();
        cardServiceSpy = injectSpy(CardService);
        storageServiceSpy = injectSpy(StorageService);
        storageServiceSpy.read.mockReturnValue(undefined);
        configurationService = TestBed.inject(ConfigurationService);
    });

    const anyGuard = expect.any(Function) as (value: unknown) => value is unknown;

    /** Creates a second service, which reads the stored configuration the spec has set up. */
    function createConfigurationService(): ConfigurationService {
        return TestBed.runInInjectionContext(() => new ConfigurationService());
    }

    /** Returns the guard the service passed when it read the given key. */
    function storedValueGuard(key: string): (value: unknown) => boolean {
        const call = storageServiceSpy.read.mock.calls.find(([readKey]) => readKey === key);

        return call![1];
    }

    describe('configuration', () => {
        it('with service just initialized should return default configuration', () => {
            const expected = ConfigurationService.defaultConfiguration;

            const actual = configurationService.configuration();

            expect(actual).toEqual(expected);
        });

        it('with stored edition ids should return editions with these ids', () => {
            const editions = dataFixture.createEditions();
            editionServiceStub.editions = editions;
            when(storageServiceSpy.read)
                .calledWith(ConfigurationService.editionIdsStorageKey, anyGuard)
                .thenReturn([editions[0].id, editions[2].id]);
            const expected = [editions[0], editions[2]];

            const actual = createConfigurationService().configuration().editions;

            expect(actual).toEqual(expected);
        });

        it('with stored edition id is unknown should drop it', () => {
            const edition = dataFixture.createEdition();
            editionServiceStub.editions = [edition];
            when(storageServiceSpy.read)
                .calledWith(ConfigurationService.editionIdsStorageKey, anyGuard)
                .thenReturn([edition.id, 'unknown']);
            const expected = [edition];

            const actual = createConfigurationService().configuration().editions;

            expect(actual).toEqual(expected);
        });

        it('should validate stored edition ids before reading them', () => {
            const isValid = storedValueGuard(ConfigurationService.editionIdsStorageKey);

            const actual = [
                isValid([]),
                isValid(['156-1', '171-2']),
                isValid('156-1'),
                isValid([156]),
                isValid([{ id: '156-1' }]),
                isValid(null),
            ];

            expect(actual).toEqual([true, true, false, false, false, false]);
        });

        it('with stored special cards count should return stored special cards count', () => {
            const count = dataFixture.createSpecialCardsCount();
            when(storageServiceSpy.read)
                .calledWith(ConfigurationService.specialCardsCountStorageKey, anyGuard)
                .thenReturn(count);

            const actual = createConfigurationService().configuration().specialCardsCount;

            expect(actual).toEqual(count);
        });

        it('should validate stored special cards count before reading it', () => {
            const isValid = storedValueGuard(ConfigurationService.specialCardsCountStorageKey);
            const count = { events: 1, landmarks: 0, projects: 2, ways: 0, traits: 5 };

            const actual = [
                isValid(count),
                isValid({ ...count, events: 7 }),
                isValid({ ...count, events: -1 }),
                isValid({ ...count, events: 1.5 }),
                isValid({ ...count, events: '1' }),
                isValid({ events: 1, landmarks: 0, projects: 2, ways: 0 }),
                isValid({ ...count, allies: 1 }),
                isValid([1, 0, 2, 0, 5]),
                isValid(null),
            ];

            expect(actual).toEqual([true, true, false, false, false, false, false, false, false]);
        });
    });

    describe('updateEditions', () => {
        it('should update configuration.editions', () => {
            const editions = dataFixture.createEditions();
            const expected: Configuration = {
                ...ConfigurationService.defaultConfiguration,
                editions: editions,
            };

            configurationService.updateEditions(editions);
            const actual = configurationService.configuration();

            expect(actual).toEqual(expected);
        });

        it('should store ids of editions', () => {
            const editions = dataFixture.createEditions();
            const expected = editions.map((edition: Edition) => edition.id);

            configurationService.updateEditions(editions);

            expect(storageServiceSpy.write).toHaveBeenCalledWith(
                ConfigurationService.editionIdsStorageKey,
                expected,
            );
        });
    });

    describe('updateSpecialCardsCount', () => {
        it('should update configuration.specialCardsCount', () => {
            const count = dataFixture.createSpecialCardsCount();
            const expected: Configuration = {
                ...ConfigurationService.defaultConfiguration,
                specialCardsCount: count,
            };

            configurationService.updateSpecialCardsCount(count);
            const actual = configurationService.configuration();

            expect(actual).toEqual(expected);
        });

        it('should store special cards count', () => {
            const count = dataFixture.createSpecialCardsCount();

            configurationService.updateSpecialCardsCount(count);

            expect(storageServiceSpy.write).toHaveBeenCalledWith(
                ConfigurationService.specialCardsCountStorageKey,
                count,
            );
        });
    });

    describe('isCardTypeAvailable', () => {
        it('with enabled edition has card with given card type should return true', () => {
            const editions = dataFixture.createEditions();
            const enabledEditions = editions.slice(1);
            const cardType = dataFixture.createCardType();
            const card = dataFixture.createCard({ editions: editions, types: [cardType] });
            when(cardServiceSpy.findByCardType)
                .calledWith(cardType.id as CardTypeId)
                .thenReturn([card]);
            configurationService.updateEditions(enabledEditions);

            const actual = configurationService.isCardTypeAvailable(cardType.id as CardTypeId);

            expect(actual).toBe(true);
        });

        it('with enabled edition is a different instance of the same edition should return true', () => {
            const edition = dataFixture.createEdition();
            const cardType = dataFixture.createCardType();
            const card = dataFixture.createCard({ editions: [edition], types: [cardType] });
            when(cardServiceSpy.findByCardType)
                .calledWith(cardType.id as CardTypeId)
                .thenReturn([card]);
            configurationService.updateEditions([{ ...edition }]);

            const actual = configurationService.isCardTypeAvailable(cardType.id as CardTypeId);

            expect(actual).toBe(true);
        });

        it('with enabled edition has no card with given card type should return false', () => {
            const editions = dataFixture.createEditions();
            const enabledEditions = editions.slice(0, 1);
            const cardEditions = editions.slice(1);
            const cardType = dataFixture.createCardType();
            const card = dataFixture.createCard({ editions: cardEditions, types: [cardType] });
            when(cardServiceSpy.findByCardType)
                .calledWith(cardType.id as CardTypeId)
                .thenReturn([card]);
            configurationService.updateEditions(enabledEditions);

            const actual = configurationService.isCardTypeAvailable(cardType.id as CardTypeId);

            expect(actual).toBe(false);
        });
    });
});
