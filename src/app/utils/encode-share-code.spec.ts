import { encodeShareCode } from './encode-share-code';
import { SetSnapshot } from '../models/set-snapshot';
import { DataFixture } from 'src/testing/data-fixture';

describe('encodeShareCode', () => {
    let dataFixture: DataFixture;

    beforeEach(() => {
        dataFixture = new DataFixture();
    });

    it('should encode snapshot into fixed format', () => {
        const snapshot: SetSnapshot = {
            kingdomCardIds: ['3', '200'],
            specialCardIds: ['11455'],
            editionIds: ['181-2'],
            specialCardsCount: { events: 1, landmarks: 2, projects: 3, ways: 4, traits: 5 },
        };

        const actual = encodeShareCode(snapshot);

        expect(actual).toBe('ARTlAbUBAgIDyAG_WQ');
    });

    it('with typical set should return code of about 56 characters', () => {
        const snapshot: SetSnapshot = {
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
            specialCardIds: ['10380', '10422'],
            editionIds: ['175-2', '181-2', '2409-2', '13903-1'],
            specialCardsCount: dataFixture.createSpecialCardsCount(),
        };

        const actual = encodeShareCode(snapshot);

        expect(actual.length).toBeLessThanOrEqual(56);
        expect(actual).toMatch(/^[A-Za-z0-9_-]+$/);
    });

    it('with id is not numeric should throw', () => {
        const snapshot = dataFixture.createSetSnapshot({
            kingdomCardIds: ['tunnel'],
            editionIds: ['181-1'],
        });

        const actual = () => encodeShareCode(snapshot);

        expect(actual).toThrow('Id "tunnel" is not numeric and can not be shared.');
    });

    it('with edition id is not page id plus edition number should throw', () => {
        const snapshot = dataFixture.createSetSnapshot({ editionIds: ['181'] });

        const actual = () => encodeShareCode(snapshot);

        expect(actual).toThrow('Edition id "181" can not be shared.');
    });
});
