import { replacedCardsMessage } from './replaced-cards-message';

describe('replacedCardsMessage', () => {
    it('with no card replaced should return undefined', () => {
        const actual = replacedCardsMessage(0);

        expect(actual).toBeUndefined();
    });

    it('with one card replaced should return message in singular', () => {
        const actual = replacedCardsMessage(1);

        expect(actual).toBe('1 card is no longer available and was replaced by a random card.');
    });

    it('with several cards replaced should return message with their count', () => {
        const actual = replacedCardsMessage(3);

        expect(actual).toBe('3 cards are no longer available and were replaced by random cards.');
    });
});
