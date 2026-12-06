import { Injectable, computed, inject, signal } from '@angular/core';
import { Bookmark, LoadedBookmark } from '../models/bookmark';
import { Card } from '../models/card';
import { Configuration } from '../models/configuration';
import { Edition } from '../models/edition';
import { Set } from '../models/set';
import { isBookmarks } from '../utils/is-bookmarks';
import { CardService } from './card.service';
import { ConfigurationService } from './configuration.service';
import { EditionService } from './edition.service';
import { SetService } from './set.service';
import { ShuffleService } from './shuffle.service';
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
    private cardService = inject(CardService);
    private configurationService = inject(ConfigurationService);
    private editionService = inject(EditionService);
    private setService = inject(SetService);
    private shuffleService = inject(ShuffleService);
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

        const set = this.setService.set();
        const configuration = this.configurationService.configuration();
        const bookmark: Bookmark = {
            id: crypto.randomUUID(),
            kingdomCardIds: cardIds(set.kingdomCards),
            specialCardIds: cardIds(set.specialCards),
            editionIds: configuration.editions.map((edition: Edition) => edition.id),
            specialCardsCount: configuration.specialCardsCount,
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

    /** Returns the expansions the cards of a bookmark come from, in the order of the editions. */
    expansionsOf(bookmark: Bookmark): string[] {
        const editionIds = this.findCards([...bookmark.kingdomCardIds, ...bookmark.specialCardIds])
            .flatMap((card: Card) => card.editions)
            .map((edition: Edition) => edition.id)
            .filter((id: string) => bookmark.editionIds.includes(id));
        const expansions = this.editionService.editions
            .filter((edition: Edition) => editionIds.includes(edition.id))
            .map((edition: Edition) => edition.expansion);

        // first and second edition of an expansion share its name
        return expansions.filter(
            (expansion: string, index: number) => expansions.indexOf(expansion) === index,
        );
    }

    /**
     * Makes the set and the configuration of a bookmark the current ones. A card the data no longer
     * contains is replaced by a random card, and the bookmark keeps the replacement.
     */
    load(bookmark: Bookmark): LoadedBookmark | undefined {
        // ids of editions the current data no longer contains drop out here
        const editions = this.editionService.editions.filter((edition: Edition) =>
            bookmark.editionIds.includes(edition.id),
        );
        if (editions.length === 0) {
            return undefined;
        }

        const configuration: Configuration = {
            editions,
            specialCardsCount: bookmark.specialCardsCount,
        };
        const storedSet: Set = {
            kingdomCards: this.findCards(bookmark.kingdomCardIds),
            specialCards: this.findCards(bookmark.specialCardIds),
        };
        const set = this.shuffleService.completeSet(storedSet, configuration);
        const replacedCardsCount =
            bookmark.kingdomCardIds.length +
            bookmark.specialCardIds.length -
            storedSet.kingdomCards.length -
            storedSet.specialCards.length;

        this.configurationService.updateEditions(configuration.editions);
        this.configurationService.updateSpecialCardsCount(configuration.specialCardsCount);
        this.setService.updateSet(set);
        if (replacedCardsCount > 0) {
            this.keepReplacements(bookmark, set);
        }

        return { replacedCardsCount };
    }

    private findCards(ids: string[]): Card[] {
        return ids
            .map((id: string) => this.cardService.cards.get(id))
            .filter((card: Card | undefined) => card !== undefined);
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
