/** Tells the user how many cards of a loaded set were replaced, `undefined` when none was. */
export function replacedCardsMessage(count: number): string | undefined {
    if (count === 1) {
        return $localize`1 card is no longer available and was replaced by a random card.`;
    }
    if (count > 1) {
        return $localize`${count}:count: cards are no longer available and were replaced by random cards.`;
    }

    return undefined;
}
