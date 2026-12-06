import { isSpecialCardsCount } from './is-special-cards-count';

describe('isSpecialCardsCount', () => {
    it('with count of every special card type should return true', () => {
        const count = { events: 1, landmarks: 0, projects: 2, ways: 0, traits: 5 };

        const actual = isSpecialCardsCount(count);

        expect(actual).toBe(true);
    });

    it('with invalid count should return false', () => {
        const count = { events: 1, landmarks: 0, projects: 2, ways: 0, traits: 5 };

        const actual = [
            isSpecialCardsCount({ ...count, events: -1 }),
            isSpecialCardsCount({ ...count, events: 1.5 }),
            isSpecialCardsCount({ ...count, events: '1' }),
            isSpecialCardsCount({ events: 1, landmarks: 0, projects: 2, ways: 0 }),
            isSpecialCardsCount({ ...count, allies: 1 }),
            isSpecialCardsCount([1, 0, 2, 0, 5]),
            isSpecialCardsCount(null),
        ];

        expect(actual).toEqual([false, false, false, false, false, false, false]);
    });
});
