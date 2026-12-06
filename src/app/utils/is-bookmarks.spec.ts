import { DataFixture } from 'src/testing/data-fixture';
import { isBookmarks } from './is-bookmarks';

describe('isBookmarks', () => {
    const bookmark = new DataFixture().createBookmark();

    it.each([
        { precondition: 'no bookmarks', value: [] },
        { precondition: 'bookmark without name', value: [bookmark] },
        { precondition: 'bookmark with name', value: [{ ...bookmark, name: 'Favourite' }] },
    ])('with $precondition should return true', ({ value }) => {
        const actual = isBookmarks(value);

        expect(actual).toBe(true);
    });

    it.each([
        { precondition: 'single bookmark instead of list', value: bookmark },
        { precondition: 'null in list', value: [null] },
        { precondition: 'numeric id', value: [{ ...bookmark, id: 1 }] },
        { precondition: 'numeric kingdom card id', value: [{ ...bookmark, kingdomCardIds: [1] }] },
        {
            precondition: 'no special card ids',
            value: [{ ...bookmark, specialCardIds: undefined }],
        },
        { precondition: 'edition ids as string', value: [{ ...bookmark, editionIds: 'a' }] },
        {
            precondition: 'incomplete special cards count',
            value: [{ ...bookmark, specialCardsCount: { events: 1 } }],
        },
        { precondition: 'numeric creation date', value: [{ ...bookmark, createdAt: 0 }] },
        { precondition: 'numeric name', value: [{ ...bookmark, name: 1 }] },
    ])('with $precondition should return false', ({ value }) => {
        const actual = isBookmarks(value);

        expect(actual).toBe(false);
    });
});
