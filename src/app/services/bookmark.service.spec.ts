import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { when } from 'vitest-when';

import { BookmarkService } from './bookmark.service';
import { CardService } from './card.service';
import { ConfigurationService } from './configuration.service';
import { EditionService } from './edition.service';
import { SetService } from './set.service';
import { ShuffleService } from './shuffle.service';
import { StorageService } from './storage.service';
import { Bookmark } from '../models/bookmark';
import { Card } from '../models/card';
import { Edition } from '../models/edition';
import { Set } from '../models/set';
import { isBookmarks } from '../utils/is-bookmarks';
import { injectSpy, SpyObj } from 'src/testing/spy-obj';
import { DataFixture } from 'src/testing/data-fixture';

describe('BookmarkService', () => {
    let bookmarkService: BookmarkService;
    let cardServiceStub: { cards: Map<string, Card> };
    let configurationServiceSpy: SpyObj<ConfigurationService>;
    let editionServiceStub: { editions: Edition[] };
    let setServiceSpy: SpyObj<SetService>;
    let shuffleServiceSpy: SpyObj<ShuffleService>;
    let storageServiceSpy: SpyObj<StorageService>;
    let dataFixture: DataFixture;

    const anyGuard = expect.any(Function) as (value: unknown) => value is unknown;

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
                { provide: StorageService, useValue: { read: vi.fn(), write: vi.fn() } },
            ],
        });

        dataFixture = new DataFixture();
        configurationServiceSpy = injectSpy(ConfigurationService);
        configurationServiceSpy.configuration = signal(dataFixture.createConfiguration());
        setServiceSpy = injectSpy(SetService);
        setServiceSpy.set = signal(dataFixture.createSet());
        shuffleServiceSpy = injectSpy(ShuffleService);
        shuffleServiceSpy.completeSet.mockImplementation((set: Set) => set);
        storageServiceSpy = injectSpy(StorageService);
        storageServiceSpy.read.mockReturnValue(undefined);
    });

    function createBookmarkService(storedBookmarks?: Bookmark[]): BookmarkService {
        when(storageServiceSpy.read)
            .calledWith(BookmarkService.storageKey, anyGuard)
            .thenReturn(storedBookmarks);

        return TestBed.inject(BookmarkService);
    }

    /** Registers the cards in the card service and returns a bookmark holding them. */
    function createLoadableBookmark(set: Set, editions: Edition[]): Bookmark {
        [...set.kingdomCards, ...set.specialCards].forEach((card: Card) =>
            cardServiceStub.cards.set(card.id, card),
        );
        editionServiceStub.editions = editions;

        return dataFixture.createBookmark({
            kingdomCardIds: set.kingdomCards.map((card: Card) => card.id),
            specialCardIds: set.specialCards.map((card: Card) => card.id),
            editionIds: editions.map((edition: Edition) => edition.id),
        });
    }

    function storedBookmarks(): Bookmark[] {
        return storageServiceSpy.write.mock.lastCall![1] as Bookmark[];
    }

    describe('bookmarks', () => {
        it('with no stored bookmarks should return empty list', () => {
            bookmarkService = createBookmarkService();

            const actual = bookmarkService.bookmarks();

            expect(actual).toEqual([]);
        });

        it('with stored bookmarks should return them newest first', () => {
            const olderBookmark = dataFixture.createBookmark({ createdAt: '2026-12-01T10:00:00Z' });
            const newerBookmark = dataFixture.createBookmark({ createdAt: '2026-12-02T10:00:00Z' });
            bookmarkService = createBookmarkService([olderBookmark, newerBookmark]);

            const actual = bookmarkService.bookmarks();

            expect(actual).toEqual([newerBookmark, olderBookmark]);
        });

        it('should validate stored bookmarks before reading them', () => {
            bookmarkService = createBookmarkService();

            expect(storageServiceSpy.read).toHaveBeenCalledWith(
                BookmarkService.storageKey,
                isBookmarks,
            );
        });
    });

    describe('currentBookmark', () => {
        it('with bookmark holds cards of current set in another order should return it', () => {
            const set = dataFixture.createSet();
            setServiceSpy.set = signal(set);
            const expected = dataFixture.createBookmark({
                kingdomCardIds: set.kingdomCards.map((card: Card) => card.id).reverse(),
                specialCardIds: set.specialCards.map((card: Card) => card.id).reverse(),
            });
            bookmarkService = createBookmarkService([dataFixture.createBookmark(), expected]);

            const actual = bookmarkService.currentBookmark();

            expect(actual).toBe(expected);
        });

        it('with no bookmark holds cards of current set should return undefined', () => {
            bookmarkService = createBookmarkService(dataFixture.createBookmarks());

            const actual = bookmarkService.currentBookmark();

            expect(actual).toBeUndefined();
        });

        it('with current set is empty should return undefined', () => {
            setServiceSpy.set = signal(SetService.defaultSet);
            bookmarkService = createBookmarkService([
                dataFixture.createBookmark({ kingdomCardIds: [], specialCardIds: [] }),
            ]);

            const actual = bookmarkService.currentBookmark();

            expect(actual).toBeUndefined();
        });
    });

    describe('add', () => {
        it('should bookmark current set with current configuration', () => {
            vi.useFakeTimers({ now: new Date('2026-12-01T20:14:00Z') });
            vi.spyOn(crypto, 'randomUUID').mockReturnValue('1-2-3-4-5');
            const set = dataFixture.createSet();
            setServiceSpy.set = signal(set);
            const configuration = dataFixture.createConfiguration();
            configurationServiceSpy.configuration = signal(configuration);
            const expected: Bookmark = {
                id: '1-2-3-4-5',
                kingdomCardIds: set.kingdomCards.map((card: Card) => card.id),
                specialCardIds: set.specialCards.map((card: Card) => card.id),
                editionIds: configuration.editions.map((edition: Edition) => edition.id),
                specialCardsCount: configuration.specialCardsCount,
                createdAt: '2026-12-01T20:14:00.000Z',
            };
            bookmarkService = createBookmarkService();

            const actual = bookmarkService.add();

            expect(actual).toEqual(expected);
            expect(bookmarkService.bookmarks()).toEqual([expected]);
            vi.useRealTimers();
        });

        it('should store bookmarks with new one first', () => {
            const existingBookmark = dataFixture.createBookmark({
                createdAt: '2026-12-01T10:00:00Z',
            });
            bookmarkService = createBookmarkService([existingBookmark]);

            const newBookmark = bookmarkService.add();

            expect(storageServiceSpy.write).toHaveBeenCalledWith(BookmarkService.storageKey, [
                newBookmark,
                existingBookmark,
            ]);
        });

        it('with current set is bookmarked already should return existing bookmark', () => {
            const set = dataFixture.createSet();
            setServiceSpy.set = signal(set);
            const expected = dataFixture.createBookmark({
                kingdomCardIds: set.kingdomCards.map((card: Card) => card.id),
                specialCardIds: set.specialCards.map((card: Card) => card.id),
            });
            bookmarkService = createBookmarkService([expected]);

            const actual = bookmarkService.add();

            expect(actual).toBe(expected);
            expect(bookmarkService.bookmarks()).toEqual([expected]);
        });
    });

    describe('remove', () => {
        it('should remove and store bookmarks without bookmark with given id', () => {
            const bookmarks = dataFixture.createBookmarks(2);
            bookmarkService = createBookmarkService(bookmarks);
            const expected = bookmarkService.bookmarks().slice(1);

            bookmarkService.remove(bookmarkService.bookmarks()[0].id);
            const actual = bookmarkService.bookmarks();

            expect(actual).toEqual(expected);
            expect(storedBookmarks()).toEqual(expected);
        });
    });

    describe('restore', () => {
        it('should put bookmark back at its place among the others', () => {
            const bookmarks = [
                dataFixture.createBookmark({ createdAt: '2026-12-03T10:00:00Z' }),
                dataFixture.createBookmark({ createdAt: '2026-12-02T10:00:00Z' }),
                dataFixture.createBookmark({ createdAt: '2026-12-01T10:00:00Z' }),
            ];
            bookmarkService = createBookmarkService(bookmarks);
            bookmarkService.remove(bookmarks[1].id);

            bookmarkService.restore(bookmarks[1]);
            const actual = bookmarkService.bookmarks();

            expect(actual).toEqual(bookmarks);
            expect(storedBookmarks()).toEqual(bookmarks);
        });
    });

    describe('rename', () => {
        it('with name should store trimmed name', () => {
            const bookmark = dataFixture.createBookmark();
            bookmarkService = createBookmarkService([bookmark]);
            const expected = { ...bookmark, name: 'Game night' };

            bookmarkService.rename(bookmark.id, '  Game night ');
            const actual = bookmarkService.bookmarks();

            expect(actual).toEqual([expected]);
            expect(storedBookmarks()).toEqual([expected]);
        });

        it('with blank name should drop name', () => {
            const bookmark = dataFixture.createBookmark();
            bookmarkService = createBookmarkService([{ ...bookmark, name: 'Game night' }]);

            bookmarkService.rename(bookmark.id, '  ');
            const actual = bookmarkService.bookmarks();

            expect(actual).toEqual([bookmark]);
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
            const bookmark = createLoadableBookmark(set, [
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
            bookmarkService = createBookmarkService([bookmark]);
            const expected = [firstEdition.expansion, secondEdition.expansion];

            const actual = bookmarkService.expansionsOf(bookmark);

            expect(actual).toEqual(expected);
        });

        it('with edition of bookmark has no card in the set should leave out its expansion', () => {
            const [usedEdition, unusedEdition] = dataFixture.createEditions(2);
            const set = dataFixture.createSet({
                kingdomCards: [dataFixture.createCard({ editions: [usedEdition] })],
                specialCards: [],
            });
            const bookmark = createLoadableBookmark(set, [usedEdition, unusedEdition]);
            bookmarkService = createBookmarkService([bookmark]);

            const actual = bookmarkService.expansionsOf(bookmark);

            expect(actual).toEqual([usedEdition.expansion]);
        });
    });

    describe('load', () => {
        it('should make configuration of bookmark the current one', () => {
            const editions = dataFixture.createEditions(2);
            const bookmark = createLoadableBookmark(dataFixture.createSet(), editions);
            bookmarkService = createBookmarkService([bookmark]);

            bookmarkService.load(bookmark);

            expect(configurationServiceSpy.updateEditions).toHaveBeenCalledWith(editions);
            expect(configurationServiceSpy.updateSpecialCardsCount).toHaveBeenCalledWith(
                bookmark.specialCardsCount,
            );
        });

        it('should make set of bookmark the current one', () => {
            const set = dataFixture.createSet();
            const bookmark = createLoadableBookmark(set, dataFixture.createEditions());
            bookmarkService = createBookmarkService([bookmark]);

            const actual = bookmarkService.load(bookmark);

            expect(setServiceSpy.updateSet).toHaveBeenCalledWith(set);
            expect(actual).toEqual({ replacedCardsCount: 0 });
        });

        it('with no card replaced should not store bookmarks', () => {
            const bookmark = createLoadableBookmark(
                dataFixture.createSet(),
                dataFixture.createEditions(),
            );
            bookmarkService = createBookmarkService([bookmark]);

            bookmarkService.load(bookmark);

            expect(storageServiceSpy.write).not.toHaveBeenCalled();
        });

        it('with edition id is unknown should load configuration without it', () => {
            const editions = dataFixture.createEditions(2);
            const bookmark = createLoadableBookmark(dataFixture.createSet(), editions);
            editionServiceStub.editions = [editions[0]];
            bookmarkService = createBookmarkService([bookmark]);

            bookmarkService.load(bookmark);

            expect(configurationServiceSpy.updateEditions).toHaveBeenCalledWith([editions[0]]);
        });

        it('with no edition id is known should load nothing', () => {
            const bookmark = createLoadableBookmark(
                dataFixture.createSet(),
                dataFixture.createEditions(),
            );
            editionServiceStub.editions = [];
            bookmarkService = createBookmarkService([bookmark]);

            const actual = bookmarkService.load(bookmark);

            expect(actual).toBeUndefined();
            expect(configurationServiceSpy.updateEditions).not.toHaveBeenCalled();
            expect(setServiceSpy.updateSet).not.toHaveBeenCalled();
        });

        it('with card id is unknown should replace card and report it', () => {
            const editions = dataFixture.createEditions();
            const set = dataFixture.createSet();
            const bookmark = createLoadableBookmark(set, editions);
            const [missingKingdomCard, ...knownKingdomCards] = set.kingdomCards;
            cardServiceStub.cards.delete(missingKingdomCard.id);
            const knownSet: Set = {
                kingdomCards: knownKingdomCards,
                specialCards: set.specialCards,
            };
            const replacement = dataFixture.createCard();
            const completedSet: Set = {
                kingdomCards: [...knownKingdomCards, replacement],
                specialCards: set.specialCards,
            };
            when(shuffleServiceSpy.completeSet)
                .calledWith(knownSet, {
                    editions,
                    specialCardsCount: bookmark.specialCardsCount,
                })
                .thenReturn(completedSet);
            bookmarkService = createBookmarkService([bookmark]);

            const actual = bookmarkService.load(bookmark);

            expect(actual).toEqual({ replacedCardsCount: 1 });
            expect(setServiceSpy.updateSet).toHaveBeenCalledWith(completedSet);
            expect(storedBookmarks()).toEqual([
                {
                    ...bookmark,
                    kingdomCardIds: completedSet.kingdomCards.map((card: Card) => card.id),
                },
            ]);
        });
    });
});
