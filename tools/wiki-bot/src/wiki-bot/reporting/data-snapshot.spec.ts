import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import { DataSnapshotReader } from './data-snapshot';

describe('DataSnapshotReader', () => {
    let tempDir: string;
    let reader: DataSnapshotReader;

    beforeEach(async () => {
        tempDir = await fs.promises.mkdtemp(path.join(os.tmpdir(), 'dominionizer-snapshot-'));
        reader = new DataSnapshotReader();
    });

    afterEach(async () => {
        await fs.promises.rm(tempDir, { recursive: true, force: true });
    });

    it('returns an empty snapshot when directories do not exist', async () => {
        const snapshot = await reader.read(tempDir);

        expect(snapshot.editions).toEqual([]);
        expect(snapshot.cardTypes).toEqual([]);
        expect(snapshot.cards).toEqual([]);
        expect(snapshot.editionTranslations.size).toBe(0);
        expect(snapshot.cardTypeTranslations.size).toBe(0);
        expect(snapshot.cardTranslations.size).toBe(0);
        expect(snapshot.images).toEqual({ cardArt: [], cardSymbols: [] });
    });

    it('reads base data, language translations, and image filenames', async () => {
        await fs.promises.mkdir(path.join(tempDir, 'data'), { recursive: true });
        await fs.promises.mkdir(path.join(tempDir, 'assets/card_art'), { recursive: true });
        await fs.promises.mkdir(path.join(tempDir, 'assets/card_symbols'), { recursive: true });

        await fs.promises.writeFile(
            path.join(tempDir, 'data/editions.json'),
            JSON.stringify([{ id: '1-1', expansion: 'Dominion', edition: '1', icon: 'icon.png' }]),
        );
        await fs.promises.writeFile(
            path.join(tempDir, 'data/card-types.json'),
            JSON.stringify([{ id: '216', name: 'Action', scope: 'Basic' }]),
        );
        await fs.promises.writeFile(
            path.join(tempDir, 'data/cards.json'),
            JSON.stringify([
                {
                    id: '20',
                    name: 'Village',
                    description: '+1 Card',
                    image: 'VillageArt.jpg',
                    illustrator: 'Artist',
                    wikiUrl: 'https://wiki.dominionstrategy.com/index.php/Village',
                    editions: ['1-1'],
                    types: ['216'],
                    isKingdomCard: true,
                    cost: 3,
                },
            ]),
        );
        await fs.promises.writeFile(
            path.join(tempDir, 'data/editions.german.json'),
            JSON.stringify([{ id: '1-1', expansion: 'Dominion' }]),
        );
        await fs.promises.writeFile(
            path.join(tempDir, 'data/card-types.german.json'),
            JSON.stringify([{ id: '216', name: 'Aktion' }]),
        );
        await fs.promises.writeFile(
            path.join(tempDir, 'data/cards.german.json'),
            JSON.stringify([{ id: '20', name: 'Dorf', description: '+1 Karte' }]),
        );
        // Unrelated file should be ignored by translation pattern matchers
        await fs.promises.writeFile(path.join(tempDir, 'data/translations.ts'), 'export {};');
        await fs.promises.writeFile(path.join(tempDir, 'assets/card_art/VillageArt.jpg'), 'img');
        await fs.promises.writeFile(path.join(tempDir, 'assets/card_art/CellarArt.jpg'), 'img');
        await fs.promises.writeFile(path.join(tempDir, 'assets/card_art/.gitkeep'), '');
        await fs.promises.writeFile(path.join(tempDir, 'assets/card_symbols/Coin.png'), 'sym');

        const snapshot = await reader.read(tempDir);

        expect(snapshot.editions).toHaveLength(1);
        expect(snapshot.cardTypes).toHaveLength(1);
        expect(snapshot.cards).toHaveLength(1);
        expect(snapshot.editionTranslations.get('german')).toEqual([
            { id: '1-1', expansion: 'Dominion' },
        ]);
        expect(snapshot.cardTypeTranslations.get('german')).toEqual([
            { id: '216', name: 'Aktion' },
        ]);
        expect(snapshot.cardTranslations.get('german')).toEqual([
            { id: '20', name: 'Dorf', description: '+1 Karte' },
        ]);
        expect(snapshot.cardTranslations.size).toBe(1);
        expect(snapshot.images).toEqual({
            cardArt: ['CellarArt.jpg', 'VillageArt.jpg'],
            cardSymbols: ['Coin.png'],
        });
    });
});
