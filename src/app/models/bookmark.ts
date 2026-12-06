import { SpecialCardsCount } from './special-cards-count';

/**
 * A set the user saved to play it again later. It stores ids only, which are the same in every
 * language, and the configuration the set was generated with.
 */
export interface Bookmark {
    id: string;
    kingdomCardIds: string[];
    specialCardIds: string[];
    editionIds: string[];
    specialCardsCount: SpecialCardsCount;
    /** Time of bookmarking as ISO string. */
    createdAt: string;
    name?: string;
}

/** The outcome of loading a bookmark, `undefined` when none of its editions exists anymore. */
export interface LoadedBookmark {
    /** Number of stored cards the data no longer contains, each replaced by a random card. */
    replacedCardsCount: number;
}
