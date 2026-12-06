import { SpecialCardsCount } from '../models/special-cards-count';

// derived from a typed object, so the compiler reports a key the interface adds or drops
const specialCardsCountKeys: string[] = Object.keys({
    events: true,
    landmarks: true,
    projects: true,
    ways: true,
    traits: true,
} satisfies Record<keyof SpecialCardsCount, true>);

/** Checks a value read from storage, which may come from an older version of the app. */
export function isSpecialCardsCount(value: unknown): value is SpecialCardsCount {
    if (typeof value !== 'object' || value === null || Array.isArray(value)) {
        return false;
    }

    const entries = Object.entries(value);

    return (
        entries.length === specialCardsCountKeys.length &&
        entries.every(
            ([key, count]: [string, unknown]) =>
                specialCardsCountKeys.includes(key) &&
                Number.isInteger(count) &&
                Number(count) >= 0,
        )
    );
}
