import { Injectable, computed, inject, signal } from '@angular/core';
import { Bookmark } from '../models/bookmark';
import { Card } from '../models/card';
import { LoadedSet } from '../models/loaded-set';
import { Set } from '../models/set';
import { isBookmarks } from '../utils/is-bookmarks';
import { SetService } from './set.service';
import { SetSnapshotService } from './set-snapshot.service';
import { StorageService } from './storage.service';

function cardIds(cards: Card[]): string[] {
    return cards.map((card: Card) => card.id);
}

function haveSameIds(firstIds: string[], secondIds: string[]): boolean {
    return (
        firstIds.length === secondIds.length &&
        firstIds.every((id: string) => secondIds.includes(id))
    );
}

function newestFirst(firstBookmark: Bookmark, secondBookmark: Bookmark): number {
    return secondBookmark.createdAt.localeCompare(firstBookmark.createdAt);
}

@Injectable({
    providedIn: 'root',
})
export class BookmarkService {
    private setService = inject(SetService);
    private setSnapshotService = inject(SetSnapshotService);
    private storageService = inject(StorageService);

    static readonly storageKey = 'bookmarks';

    private readonly bookmarksState = signal<Bookmark[]>(
        (this.storageService.read(BookmarkService.storageKey, isBookmarks) ?? []).sort(newestFirst),
    );

    readonly bookmarks = this.bookmarksState.asReadonly();

    /** The bookmark holding exactly the cards of the current set, regardless of their order. */
    readonly currentBookmark = computed<Bookmark | undefined>(() => {
        const set = this.setService.set();

        if (set.kingdomCards.length === 0) {
            return undefined;
        }

        return this.bookmarks().find(
            (bookmark: Bookmark) =>
                haveSameIds(bookmark.kingdomCardIds, cardIds(set.kingdomCards)) &&
                haveSameIds(bookmark.specialCardIds, cardIds(set.specialCards)),
        );
    });

    private updateBookmarks(update: (bookmarks: Bookmark[]) => Bookmark[]): void {
        this.bookmarksState.update((bookmarks: Bookmark[]) => update(bookmarks).sort(newestFirst));
        this.storageService.write(BookmarkService.storageKey, this.bookmarksState());
    }

    /** Bookmarks the current set with the current configuration, unless it is bookmarked already. */
    add(): Bookmark {
        const currentBookmark = this.currentBookmark();
        if (currentBookmark !== undefined) {
            return currentBookmark;
        }

        const bookmark: Bookmark = {
            id: crypto.randomUUID(),
            ...this.setSnapshotService.fromCurrentSet(),
            createdAt: new Date().toISOString(),
        };

        this.updateBookmarks((bookmarks: Bookmark[]) => [bookmark, ...bookmarks]);

        return bookmark;
    }

    remove(id: string): void {
        this.updateBookmarks((bookmarks: Bookmark[]) =>
            bookmarks.filter((bookmark: Bookmark) => bookmark.id !== id),
        );
    }

    /** Brings a removed bookmark back, at its place among the others. */
    restore(bookmark: Bookmark): void {
        this.updateBookmarks((bookmarks: Bookmark[]) => [
            ...bookmarks.filter((otherBookmark: Bookmark) => otherBookmark.id !== bookmark.id),
            bookmark,
        ]);
    }

    /** Renames a bookmark, an empty name falls back to the automatic one. */
    rename(id: string, name: string): void {
        const trimmedName = name.trim();

        this.updateBookmarks((bookmarks: Bookmark[]) =>
            bookmarks.map((bookmark: Bookmark) => {
                if (bookmark.id !== id) {
                    return bookmark;
                }

                const { name: _name, ...bookmarkWithoutName } = bookmark;

                return trimmedName.length > 0
                    ? { ...bookmarkWithoutName, name: trimmedName }
                    : bookmarkWithoutName;
            }),
        );
    }

    /**
     * Makes the set and the configuration of a bookmark the current ones. A card the data no longer
     * contains is replaced by a random card, and the bookmark keeps the replacement.
     */
    load(bookmark: Bookmark): LoadedSet | undefined {
        const loadedSet = this.setSnapshotService.load(bookmark);

        if (loadedSet !== undefined && loadedSet.replacedCardsCount > 0) {
            this.keepReplacements(bookmark, loadedSet.set);
        }

        return loadedSet;
    }

    /** Writes the replacements back, so the next load finds the same set. */
    private keepReplacements(bookmark: Bookmark, set: Set): void {
        const updatedBookmark: Bookmark = {
            ...bookmark,
            kingdomCardIds: cardIds(set.kingdomCards),
            specialCardIds: cardIds(set.specialCards),
        };

        this.updateBookmarks((bookmarks: Bookmark[]) =>
            bookmarks.map((otherBookmark: Bookmark) =>
                otherBookmark.id === bookmark.id ? updatedBookmark : otherBookmark,
            ),
        );
    }
}
