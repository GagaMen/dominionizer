import { Set } from './set';

/** The outcome of loading a set snapshot, `undefined` when none of its editions exists anymore. */
export interface LoadedSet {
    set: Set;
    /** Number of stored cards the data no longer contains, each replaced by a random card. */
    replacedCardsCount: number;
}
