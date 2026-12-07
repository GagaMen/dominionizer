import { SpecialCardsCount } from './special-cards-count';

/**
 * A set together with the configuration it was generated with. It holds ids only, which are the
 * same in every language, so it can be stored or handed to another device.
 */
export interface SetSnapshot {
    kingdomCardIds: string[];
    specialCardIds: string[];
    editionIds: string[];
    specialCardsCount: SpecialCardsCount;
}
