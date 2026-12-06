import { Bookmark } from '../models/bookmark';
import { isSpecialCardsCount } from './is-special-cards-count';

function isStringArray(value: unknown): value is string[] {
    return Array.isArray(value) && value.every((item: unknown) => typeof item === 'string');
}

function isBookmark(value: unknown): value is Bookmark {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        return false;
    }

    const bookmark = value as Record<string, unknown>;

    return (
        typeof bookmark['id'] === 'string' &&
        isStringArray(bookmark['kingdomCardIds']) &&
        isStringArray(bookmark['specialCardIds']) &&
        isStringArray(bookmark['editionIds']) &&
        isSpecialCardsCount(bookmark['specialCardsCount']) &&
        typeof bookmark['createdAt'] === 'string' &&
        (bookmark['name'] === undefined || typeof bookmark['name'] === 'string')
    );
}

/** Checks a value read from storage, which may come from an older version of the app. */
export function isBookmarks(value: unknown): value is Bookmark[] {
    return Array.isArray(value) && value.every(isBookmark);
}
