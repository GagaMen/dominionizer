import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { when } from 'vitest-when';

import { SetSnapshotService } from './set-snapshot.service';
import { CardService } from './card.service';
import { ConfigurationService } from './configuration.service';
import { EditionService } from './edition.service';
import { SetService } from './set.service';
import { ShuffleService } from './shuffle.service';
import { Card } from '../models/card';
import { Edition } from '../models/edition';
import { Set } from '../models/set';
import { SetSnapshot } from '../models/set-snapshot';
import { injectSpy, SpyObj } from 'src/testing/spy-obj';
import { DataFixture } from 'src/testing/data-fixture';

describe('SetSnapshotService', () => {
    let setSnapshotService: SetSnapshotService;
    let cardServiceStub: { cards: Map<string, Card> };
    let configurationServiceSpy: SpyObj<ConfigurationService>;
    let editionServiceStub: { editions: Edition[] };
    let setServiceSpy: SpyObj<SetService>;
    let shuffleServiceSpy: SpyObj<ShuffleService>;
    let dataFixture: DataFixture;

    beforeEach(() => {
        cardServiceStub = { cards: new Map() };
        editionServiceStub = { editions: [] };

        TestBed.configureTestingModule({
            providers: [
                { provide: CardService, useValue: cardServiceStub },
                {
                    provide: ConfigurationService,
                    useValue: { updateEditions: vi.fn(), updateSpecialCardsCount: vi.fn() },
                },
                { provide: EditionService, useValue: editionServiceStub },
                { provide: SetService, useValue: { updateSet: vi.fn() } },
                { provide: ShuffleService, useValue: { completeSet: vi.fn() } },
            ],
        });

        dataFixture = new DataFixture();
        configurationServiceSpy = injectSpy(ConfigurationService);
        configurationServiceSpy.configuration = signal(dataFixture.createConfiguration());
        setServiceSpy = injectSpy(SetService);
        setServiceSpy.set = signal(dataFixture.createSet());
        shuffleServiceSpy = injectSpy(ShuffleService);
        shuffleServiceSpy.completeSet.mockImplementation((set: Set) => set);
        setSnapshotService = TestBed.inject(SetSnapshotService);
    });

    /** Registers the cards and editions in their services and returns a snapshot holding them. */
    function createLoadableSnapshot(set: Set, editions: Edition[]): SetSnapshot {
        [...set.kingdomCards, ...set.specialCards].forEach((card: Card) =>
            cardServiceStub.cards.set(card.id, card),
        );
        editionServiceStub.editions = editions;

        return dataFixture.createSetSnapshot({
            kingdomCardIds: set.kingdomCards.map((card: Card) => card.id),
            specialCardIds: set.specialCards.map((card: Card) => card.id),
            editionIds: editions.map((edition: Edition) => edition.id),
        });
    }

    describe('fromCurrentSet', () => {
        it('should return ids of current set and current configuration', () => {
            const set = dataFixture.createSet();
            setServiceSpy.set = signal(set);
            const configuration = dataFixture.createConfiguration();
            configurationServiceSpy.configuration = signal(configuration);
            const expected: SetSnapshot = {
                kingdomCardIds: set.kingdomCards.map((card: Card) => card.id),
                specialCardIds: set.specialCards.map((card: Card) => card.id),
                editionIds: configuration.editions.map((edition: Edition) => edition.id),
                specialCardsCount: configuration.specialCardsCount,
            };

            const actual = setSnapshotService.fromCurrentSet();

            expect(actual).toEqual(expected);
        });
    });

    describe('load', () => {
        it('should make configuration of snapshot the current one', () => {
            const editions = dataFixture.createEditions(2);
            const snapshot = createLoadableSnapshot(dataFixture.createSet(), editions);

            setSnapshotService.load(snapshot);

            expect(configurationServiceSpy.updateEditions).toHaveBeenCalledWith(editions);
            expect(configurationServiceSpy.updateSpecialCardsCount).toHaveBeenCalledWith(
                snapshot.specialCardsCount,
            );
        });

        it('should make set of snapshot the current one', () => {
            const set = dataFixture.createSet();
            const snapshot = createLoadableSnapshot(set, dataFixture.createEditions());

            const actual = setSnapshotService.load(snapshot);

            expect(setServiceSpy.updateSet).toHaveBeenCalledWith(set);
            expect(actual).toEqual({ set, replacedCardsCount: 0 });
        });

        it('with edition id is unknown should load configuration without it', () => {
            const editions = dataFixture.createEditions(2);
            const snapshot = createLoadableSnapshot(dataFixture.createSet(), editions);
            editionServiceStub.editions = [editions[0]];

            setSnapshotService.load(snapshot);

            expect(configurationServiceSpy.updateEditions).toHaveBeenCalledWith([editions[0]]);
        });

        it('with no edition id is known should load nothing', () => {
            const snapshot = createLoadableSnapshot(
                dataFixture.createSet(),
                dataFixture.createEditions(),
            );
            editionServiceStub.editions = [];

            const actual = setSnapshotService.load(snapshot);

            expect(actual).toBeUndefined();
            expect(configurationServiceSpy.updateEditions).not.toHaveBeenCalled();
            expect(setServiceSpy.updateSet).not.toHaveBeenCalled();
        });

        it('with card id is unknown should replace card and report it', () => {
            const editions = dataFixture.createEditions();
            const set = dataFixture.createSet();
            const snapshot = createLoadableSnapshot(set, editions);
            const [missingKingdomCard, ...knownKingdomCards] = set.kingdomCards;
            cardServiceStub.cards.delete(missingKingdomCard.id);
            const knownSet: Set = {
                kingdomCards: knownKingdomCards,
                specialCards: set.specialCards,
            };
            const completedSet: Set = {
                kingdomCards: [...knownKingdomCards, dataFixture.createCard()],
                specialCards: set.specialCards,
            };
            when(shuffleServiceSpy.completeSet)
                .calledWith(knownSet, {
                    editions,
                    specialCardsCount: snapshot.specialCardsCount,
                })
                .thenReturn(completedSet);

            const actual = setSnapshotService.load(snapshot);

            expect(actual).toEqual({ set: completedSet, replacedCardsCount: 1 });
            expect(setServiceSpy.updateSet).toHaveBeenCalledWith(completedSet);
        });
    });

    describe('expansionsOf', () => {
        it('should return expansions of its cards within its editions in order of the editions', () => {
            const [firstEdition, secondEdition, unselectedEdition] = dataFixture.createEditions(3);
            const secondEditionOfFirstExpansion = dataFixture.createEdition({
                expansion: firstEdition.expansion,
            });
            const set = dataFixture.createSet({
                kingdomCards: [
                    dataFixture.createCard({ editions: [secondEdition, unselectedEdition] }),
                    dataFixture.createCard({ editions: [secondEditionOfFirstExpansion] }),
                ],
                specialCards: [dataFixture.createCard({ editions: [firstEdition] })],
            });
            const snapshot = createLoadableSnapshot(set, [
                firstEdition,
                secondEdition,
                secondEditionOfFirstExpansion,
            ]);
            editionServiceStub.editions = [
                firstEdition,
                secondEdition,
                unselectedEdition,
                secondEditionOfFirstExpansion,
            ];
            const expected = [firstEdition.expansion, secondEdition.expansion];

            const actual = setSnapshotService.expansionsOf(snapshot);

            expect(actual).toEqual(expected);
        });

        it('with edition of snapshot has no card in the set should leave out its expansion', () => {
            const [usedEdition, unusedEdition] = dataFixture.createEditions(2);
            const set = dataFixture.createSet({
                kingdomCards: [dataFixture.createCard({ editions: [usedEdition] })],
                specialCards: [],
            });
            const snapshot = createLoadableSnapshot(set, [usedEdition, unusedEdition]);

            const actual = setSnapshotService.expansionsOf(snapshot);

            expect(actual).toEqual([usedEdition.expansion]);
        });
    });
});
