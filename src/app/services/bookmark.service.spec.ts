import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { when } from 'vitest-when';

import { BookmarkService } from './bookmark.service';
import { SetService } from './set.service';
import { SetSnapshotService } from './set-snapshot.service';
import { StorageService } from './storage.service';
import { Bookmark } from '../models/bookmark';
import { Card } from '../models/card';
import { Set } from '../models/set';
import { isBookmarks } from '../utils/is-bookmarks';
import { injectSpy, SpyObj } from 'src/testing/spy-obj';
import { DataFixture } from 'src/testing/data-fixture';

describe('BookmarkService', () => {
    let bookmarkService: BookmarkService;
    let setServiceSpy: SpyObj<SetService>;
    let setSnapshotServiceSpy: SpyObj<SetSnapshotService>;
    let storageServiceSpy: SpyObj<StorageService>;
    let dataFixture: DataFixture;

    const anyGuard = expect.any(Function) as (value: unknown) => value is unknown;

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                { provide: SetService, useValue: {} },
                {
                    provide: SetSnapshotService,
                    useValue: { fromCurrentSet: vi.fn(), load: vi.fn() },
                },
                { provide: StorageService, useValue: { read: vi.fn(), write: vi.fn() } },
            ],
        });

        dataFixture = new DataFixture();
        setServiceSpy = injectSpy(SetService);
        setServiceSpy.set = signal(dataFixture.createSet());
        setSnapshotServiceSpy = injectSpy(SetSnapshotService);
        setSnapshotServiceSpy.fromCurrentSet.mockImplementation(() =>
            dataFixture.createSetSnapshot(),
        );
        storageServiceSpy = injectSpy(StorageService);
        storageServiceSpy.read.mockReturnValue(undefined);
    });

    function createBookmarkService(storedBookmarks?: Bookmark[]): BookmarkService {
        when(storageServiceSpy.read)
            .calledWith(BookmarkService.storageKey, anyGuard)
            .thenReturn(storedBookmarks);

        return TestBed.inject(BookmarkService);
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
        it('should bookmark snapshot of current set', () => {
            vi.useFakeTimers({ now: new Date('2026-12-01T20:14:00Z') });
            vi.spyOn(crypto, 'randomUUID').mockReturnValue('1-2-3-4-5');
            const snapshot = dataFixture.createSetSnapshot();
            setSnapshotServiceSpy.fromCurrentSet.mockReturnValue(snapshot);
            const expected: Bookmark = {
                id: '1-2-3-4-5',
                ...snapshot,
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

    describe('load', () => {
        it('should load bookmark as snapshot and return outcome', () => {
            const bookmark = dataFixture.createBookmark();
            const expected = { set: dataFixture.createSet(), replacedCardsCount: 0 };
            when(setSnapshotServiceSpy.load).calledWith(bookmark).thenReturn(expected);
            bookmarkService = createBookmarkService([bookmark]);

            const actual = bookmarkService.load(bookmark);

            expect(actual).toBe(expected);
        });

        it('with no card replaced should not store bookmarks', () => {
            const bookmark = dataFixture.createBookmark();
            setSnapshotServiceSpy.load.mockReturnValue({
                set: dataFixture.createSet(),
                replacedCardsCount: 0,
            });
            bookmarkService = createBookmarkService([bookmark]);

            bookmarkService.load(bookmark);

            expect(storageServiceSpy.write).not.toHaveBeenCalled();
        });

        it('with bookmark can not be loaded should return undefined', () => {
            const bookmark = dataFixture.createBookmark();
            setSnapshotServiceSpy.load.mockReturnValue(undefined);
            bookmarkService = createBookmarkService([bookmark]);

            const actual = bookmarkService.load(bookmark);

            expect(actual).toBeUndefined();
            expect(storageServiceSpy.write).not.toHaveBeenCalled();
        });

        it('with card replaced should store bookmark with replacement', () => {
            const bookmark = dataFixture.createBookmark();
            const completedSet: Set = dataFixture.createSet();
            setSnapshotServiceSpy.load.mockReturnValue({
                set: completedSet,
                replacedCardsCount: 1,
            });
            bookmarkService = createBookmarkService([bookmark]);

            bookmarkService.load(bookmark);

            expect(storedBookmarks()).toEqual([
                {
                    ...bookmark,
                    kingdomCardIds: completedSet.kingdomCards.map((card: Card) => card.id),
                    specialCardIds: completedSet.specialCards.map((card: Card) => card.id),
                },
            ]);
        });
    });
});
