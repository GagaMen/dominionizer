import { CardDto } from '../../../../../src/app/dtos/card-dto';
import { CardType } from '../../../../../src/app/models/card-type';
import { Edition } from '../../../../../src/app/models/edition';
import { createEmptyDataSnapshot, DataSnapshot } from './data-snapshot';
import { DataChangeSummaryBuilder, truncatePrReport } from './data-change-summary-builder';

function makeCard(overrides: Partial<CardDto>): CardDto {
    return {
        id: '1',
        name: 'Card',
        description: 'Effect',
        image: 'CardArt.jpg',
        illustrator: 'Artist',
        wikiUrl: 'https://wiki.dominionstrategy.com/index.php/Card',
        editions: ['914-2'],
        types: ['216'],
        isKingdomCard: true,
        cost: 3,
        ...overrides,
    };
}

function makeEdition(overrides: Partial<Edition>): Edition {
    return {
        id: '914-2',
        expansion: 'Dominion',
        edition: '2',
        icon: 'Dominion_icon.png',
        ...overrides,
    };
}

function makeCardType(overrides: Partial<CardType>): CardType {
    return {
        id: '216',
        name: 'Action',
        scope: 'Basic',
        ...overrides,
    };
}

describe('DataChangeSummaryBuilder', () => {
    let builder: DataChangeSummaryBuilder;

    beforeEach(() => {
        builder = new DataChangeSummaryBuilder();
    });

    it('returns an empty string when there are no changes', () => {
        const snapshot: DataSnapshot = {
            ...createEmptyDataSnapshot(),
            editions: [makeEdition({})],
            cardTypes: [makeCardType({})],
            cards: [makeCard({})],
            cardTranslations: new Map([
                ['german', [{ id: '1', name: 'Karte', description: 'Effekt' }]],
            ]),
            images: { cardArt: ['CardArt.jpg'], cardSymbols: ['Coin.png'] },
        };

        expect(builder.build(snapshot, snapshot)).toBe('');
    });

    it('reports added, removed, and renamed cards grouped by edition with wiki links', () => {
        const before: DataSnapshot = {
            ...createEmptyDataSnapshot(),
            editions: [
                makeEdition({ id: '914-1', expansion: 'Dominion', edition: '1' }),
                makeEdition({ id: '914-2', expansion: 'Dominion', edition: '2' }),
            ],
            cards: [
                makeCard({
                    id: '10',
                    name: 'Old Name',
                    wikiUrl: 'https://wiki.dominionstrategy.com/index.php/Old_Name',
                    editions: ['914-2'],
                }),
                makeCard({
                    id: '20',
                    name: 'Removed [Promo]',
                    wikiUrl: 'https://wiki.dominionstrategy.com/index.php/Removed',
                    editions: ['914-1'],
                }),
            ],
        };
        const after: DataSnapshot = {
            ...createEmptyDataSnapshot(),
            editions: before.editions,
            cards: [
                makeCard({
                    id: '10',
                    name: 'New Name',
                    wikiUrl: 'https://wiki.dominionstrategy.com/index.php/New_Name',
                    editions: ['914-2'],
                }),
                makeCard({
                    id: '30',
                    name: 'Merchant',
                    wikiUrl: 'https://wiki.dominionstrategy.com/index.php/Merchant',
                    editions: ['914-2'],
                }),
            ],
        };

        const summary = builder.build(before, after);

        expect(summary).toContain('##### Dominion (Edition 1)');
        expect(summary).toContain(
            '⚠️ [Removed \\[Promo\\]](https://wiki.dominionstrategy.com/index.php/Removed)',
        );
        expect(summary).toContain('##### Dominion (Edition 2)');
        expect(summary).toContain(
            '[Merchant](https://wiki.dominionstrategy.com/index.php/Merchant)',
        );
        expect(summary).toContain(
            '[Old Name](https://wiki.dominionstrategy.com/index.php/New_Name) → [New Name](https://wiki.dominionstrategy.com/index.php/New_Name)',
        );
    });

    it('reports added and removed editions and card types with warnings on removals', () => {
        const before: DataSnapshot = {
            ...createEmptyDataSnapshot(),
            editions: [makeEdition({ id: '156-1', expansion: 'Dark Ages', edition: '1' })],
            cardTypes: [makeCardType({ id: '216', name: 'Action' })],
        };
        const after: DataSnapshot = {
            ...createEmptyDataSnapshot(),
            editions: [makeEdition({ id: '13903-1', expansion: 'Arcana', edition: '1' })],
            cardTypes: [makeCardType({ id: '11331', name: 'Omen' })],
        };

        const summary = builder.build(before, after);

        expect(summary).toContain('#### Editions');
        expect(summary).toContain('- Arcana');
        expect(summary).toContain('- ⚠️ Dark Ages');
        expect(summary).toContain('#### Card types');
        expect(summary).toContain('- Omen');
        expect(summary).toContain('- ⚠️ Action');
    });

    it('reports translations added, removed, and turned empty per language', () => {
        const card = makeCard({
            id: '16',
            name: 'Cellar',
            wikiUrl: 'https://wiki.dominionstrategy.com/index.php/Cellar',
        });
        const card2 = makeCard({
            id: '17',
            name: 'Chapel',
            wikiUrl: 'https://wiki.dominionstrategy.com/index.php/Chapel',
        });
        const card3 = makeCard({
            id: '18',
            name: 'Moat',
            wikiUrl: 'https://wiki.dominionstrategy.com/index.php/Moat',
        });
        const before: DataSnapshot = {
            ...createEmptyDataSnapshot(),
            cards: [card, card2, card3],
            cardTranslations: new Map([
                [
                    'german',
                    [
                        { id: '16', name: 'Keller', description: 'Ablegen' },
                        { id: '17', name: 'Kapelle', description: 'Entsorgen' },
                    ],
                ],
                ['french', [{ id: '16', name: 'Cave', description: 'Défaussez' }]],
            ]),
            editionTranslations: new Map([['german', [{ id: '914-2', expansion: 'Dominion' }]]]),
            cardTypeTranslations: new Map([['german', [{ id: '216', name: 'Aktion' }]]]),
        };
        const after: DataSnapshot = {
            ...createEmptyDataSnapshot(),
            cards: [card, card2, card3],
            cardTranslations: new Map([
                [
                    'German',
                    [
                        { id: '16', name: 'Keller', description: '' },
                        { id: '18', name: 'Burggraben', description: '+2 Karten' },
                    ],
                ],
            ]),
            editionTranslations: new Map([['German', [{ id: '914-2', expansion: '' }]]]),
            cardTypeTranslations: new Map([['German', [{ id: '216', name: 'Aktion' }]]]),
        };

        const summary = builder.build(before, after);

        expect(summary).toContain('##### French');
        expect(summary).toContain('⚠️ Card translations no longer generated (1 cards)');
        expect(summary).toContain('##### German');
        expect(summary).toContain(
            'Card: [Burggraben](https://wiki.dominionstrategy.com/index.php/Moat)',
        );
        expect(summary).toContain(
            '⚠️ Card: [Kapelle](https://wiki.dominionstrategy.com/index.php/Chapel)',
        );
        expect(summary).toContain(
            '⚠️ Card (description): [Keller](https://wiki.dominionstrategy.com/index.php/Cellar)',
        );
        expect(summary).toContain('⚠️ Edition (expansion): 914-2');
    });

    it('reports changed card descriptions per language in collapsible details blocks', () => {
        const card1 = makeCard({
            id: '1',
            name: 'Cellar',
            description: 'Old English',
            wikiUrl: 'https://wiki.dominionstrategy.com/index.php/Cellar',
        });
        const card2 = makeCard({
            id: '2',
            name: 'Chapel',
            description: 'Trash up to 4',
            wikiUrl: 'https://wiki.dominionstrategy.com/index.php/Chapel',
        });
        const before: DataSnapshot = {
            ...createEmptyDataSnapshot(),
            cards: [card1, card2],
            cardTranslations: new Map([
                [
                    'german',
                    [
                        { id: '1', name: 'Keller', description: 'Alt' },
                        { id: '2', name: 'Kapelle', description: 'Bleibt' },
                    ],
                ],
            ]),
        };
        const after: DataSnapshot = {
            ...createEmptyDataSnapshot(),
            cards: [
                { ...card1, description: 'New English' },
                { ...card2, description: '' },
                makeCard({ id: '3', name: 'Moat', description: 'Brand new' }),
            ],
            cardTranslations: new Map([
                [
                    'German',
                    [
                        { id: '1', name: 'Keller', description: 'Neu' },
                        { id: '2', name: 'Kapelle', description: 'Bleibt' },
                        { id: '3', name: 'Burggraben', description: 'Neu' },
                    ],
                ],
            ]),
        };

        const summary = builder.build(before, after);

        expect(summary).toContain('#### Changed card descriptions');
        expect(summary).toContain('<summary>English (1)</summary>');
        expect(summary).toContain('<summary>German (1)</summary>');
        // Emptied description goes to Turned empty with warning, not informational description edits
        expect(summary).toContain('⚠️ Card (description): [Chapel]');
    });

    it('reports added and removed images with warnings on removals', () => {
        const before: DataSnapshot = {
            ...createEmptyDataSnapshot(),
            images: { cardArt: ['OldArt.jpg'], cardSymbols: ['Old.png'] },
        };
        const after: DataSnapshot = {
            ...createEmptyDataSnapshot(),
            images: { cardArt: ['NewArt.jpg'], cardSymbols: ['Old.png', 'New.png'] },
        };

        const summary = builder.build(before, after);

        expect(summary).toContain('#### Images');
        expect(summary).toContain('`card_art/NewArt.jpg`');
        expect(summary).toContain('`card_symbols/New.png`');
        expect(summary).toContain('⚠️ `card_art/OldArt.jpg`');
    });

    it('collapses lists longer than 10 items in details blocks', () => {
        const afterCards = Array.from({ length: 12 }, (_, i) =>
            makeCard({
                id: String(i + 1),
                name: `Card ${i + 1}`,
                wikiUrl: `https://wiki.dominionstrategy.com/index.php/Card_${i + 1}`,
            }),
        );
        const before: DataSnapshot = {
            ...createEmptyDataSnapshot(),
            editions: [makeEdition({})],
        };
        const after: DataSnapshot = {
            ...before,
            cards: afterCards,
        };

        const summary = builder.build(before, after);

        expect(summary).toContain('<details>\n<summary>Added (12)</summary>');
    });
});

describe('truncatePrReport', () => {
    it('leaves reports within maxLength unchanged', () => {
        const result = truncatePrReport('short report', 100);
        expect(result).toEqual({ content: 'short report', truncated: false });
    });

    it('truncates long reports at a line boundary, closes open tags, and appends artifact note', () => {
        const lines = [
            '### 📊 Data changes',
            '',
            '<details>',
            '<summary>Added (100)</summary>',
            '',
            ...Array.from({ length: 40 }, (_, i) => `- Card entry line number ${i + 1}`),
            '',
            '</details>',
        ];
        const full = lines.join('\n');
        const maxLength = 450;

        const result = truncatePrReport(full, maxLength);

        expect(result.truncated).toBe(true);
        expect(result.content.length).toBeLessThanOrEqual(maxLength);
        expect(result.content).toContain('</details>');
        expect(result.content).toContain('validation-report');
    });

    it('closes an open fenced code block when truncating inside validation output', () => {
        const full = [
            '### ⚠️ Validation warnings (50)',
            '',
            '```',
            ...Array.from({ length: 40 }, (_, i) => `Warning line number ${i + 1} with details`),
            '```',
        ].join('\n');
        const maxLength = 400;

        const result = truncatePrReport(full, maxLength);

        expect(result.truncated).toBe(true);
        expect(result.content.length).toBeLessThanOrEqual(maxLength);
        const fenceCount = result.content.match(/```/g)?.length ?? 0;
        expect(fenceCount % 2).toBe(0);
    });
});
