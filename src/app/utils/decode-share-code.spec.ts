import { decodeShareCode } from './decode-share-code';
import { encodeShareCode } from './encode-share-code';
import { SetSnapshot } from '../models/set-snapshot';
import { DataFixture } from 'src/testing/data-fixture';

function toCode(bytes: number[]): string {
    return btoa(String.fromCharCode(...bytes))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
}

describe('decodeShareCode', () => {
    let dataFixture: DataFixture;

    beforeEach(() => {
        dataFixture = new DataFixture();
    });

    it('should decode code of fixed format', () => {
        const expected: SetSnapshot = {
            kingdomCardIds: ['3', '200'],
            specialCardIds: ['11455'],
            editionIds: ['181-2'],
            specialCardsCount: { events: 1, landmarks: 2, projects: 3, ways: 4, traits: 5 },
        };

        const actual = decodeShareCode('ARTlAbUBAgIDyAG_WQ');

        expect(actual).toEqual(expected);
    });

    it('with code of encoded snapshot should return snapshot', () => {
        const expected: SetSnapshot = {
            kingdomCardIds: [
                '3',
                '1016',
                '2045',
                '4433',
                '5120',
                '6001',
                '7311',
                '8204',
                '9999',
                '11455',
            ],
            specialCardIds: ['10380', '10422', '127', '128'],
            editionIds: ['175-2', '181-2', '2409-2', '13903-1'],
            specialCardsCount: dataFixture.createSpecialCardsCount(),
        };

        const actual = decodeShareCode(encodeShareCode(expected));

        expect(actual).toEqual(expected);
    });

    it('with no special cards should return snapshot without special cards', () => {
        const expected = dataFixture.createSetSnapshot({
            kingdomCardIds: ['3', '16'],
            specialCardIds: [],
            editionIds: ['181-1'],
        });

        const actual = decodeShareCode(encodeShareCode(expected));

        expect(actual).toEqual(expected);
    });

    it('with empty code should return undefined', () => {
        const actual = decodeShareCode('');

        expect(actual).toBeUndefined();
    });

    it('with characters outside of base64url should return undefined', () => {
        const actual = decodeShareCode('ARTl+AbUB/');

        expect(actual).toBeUndefined();
    });

    it('with length base64 can not have should return undefined', () => {
        const actual = decodeShareCode('ARTlA');

        expect(actual).toBeUndefined();
    });

    it('with unknown version should return undefined', () => {
        const actual = decodeShareCode(toCode([2, 0x14, 0xe5, 1, 0xb5, 1, 2, 2, 3]));

        expect(actual).toBeUndefined();
    });

    it('with special card count above 5 should return undefined', () => {
        // events 6, all others 0
        const actual = decodeShareCode(toCode([1, 0x60, 0x00, 1, 0xb5, 1, 2, 1, 3]));

        expect(actual).toBeUndefined();
    });

    it('with no editions should return undefined', () => {
        const actual = decodeShareCode(toCode([1, 0x14, 0xe5, 0, 1, 3]));

        expect(actual).toBeUndefined();
    });

    it('with fewer kingdom cards than announced should return undefined', () => {
        const actual = decodeShareCode(toCode([1, 0x14, 0xe5, 1, 0xb5, 1, 2, 10, 3]));

        expect(actual).toBeUndefined();
    });

    it('with varint cut off should return undefined', () => {
        const actual = decodeShareCode(toCode([1, 0x14, 0xe5, 1, 0xb5, 1, 2, 1, 3, 0xbf]));

        expect(actual).toBeUndefined();
    });

    it('with varint longer than five bytes should return undefined', () => {
        const actual = decodeShareCode(
            toCode([1, 0x14, 0xe5, 1, 0xb5, 1, 2, 1, 0x80, 0x80, 0x80, 0x80, 0x80, 0x01]),
        );

        expect(actual).toBeUndefined();
    });
});
