/// <reference types="node" />
import { readdirSync, readFileSync } from 'node:fs';
import {
    DescriptionBlock,
    DescriptionInline,
    DescriptionSymbol,
    parseCardDescription,
    symbolFile,
} from './card-description-parser';

const text = (value: string, format: { bold?: boolean; italic?: boolean } = {}) => ({
    kind: 'text' as const,
    text: value,
    bold: format.bold ?? false,
    italic: format.italic ?? false,
});

const symbol = (value: Partial<DescriptionSymbol> & Pick<DescriptionSymbol, 'symbol'>) => ({
    kind: 'symbol' as const,
    amount: '',
    plus: false,
    large: false,
    bold: false,
    ...value,
});

const paragraph = (...inlines: DescriptionInline[]): DescriptionBlock => ({
    kind: 'paragraph',
    inlines,
});

describe('parseCardDescription', () => {
    it('with plain text should return it as paragraph', () => {
        const expected = [paragraph(text('Trash a card from your hand.'))];

        const actual = parseCardDescription('Trash a card from your hand.');

        expect(actual).toEqual(expected);
    });

    it('with empty description should return no blocks', () => {
        const actual = parseCardDescription('');

        expect(actual).toEqual([]);
    });

    it('with bold markup should return bold text', () => {
        const expected = [paragraph(text('+1 Card', { bold: true }), text(' now'))];

        const actual = parseCardDescription("'''+1 Card''' now");

        expect(actual).toEqual(expected);
    });

    it('with italic markup should return italic text', () => {
        const expected = [paragraph(text('(not in the supply)', { italic: true }))];

        const actual = parseCardDescription("''(not in the supply)''");

        expect(actual).toEqual(expected);
    });

    it('with bold and italic markup should return bold and italic text', () => {
        const expected = [paragraph(text('both', { bold: true, italic: true }))];

        const actual = parseCardDescription("'''''both'''''");

        expect(actual).toEqual(expected);
    });

    it('with formatting left open should close it at the end of the paragraph', () => {
        const expected = [paragraph(text('open', { bold: true })), paragraph(text('closed'))];

        const actual = parseCardDescription("'''open<p>closed");

        expect(actual).toEqual(expected);
    });

    it('with "br" tag should return line break', () => {
        const expected = [paragraph(text('first'), { kind: 'lineBreak' }, text('second'))];

        const actual = parseCardDescription('first<br>second');

        expect(actual).toEqual(expected);
    });

    it('with "p" tags should return separate paragraphs', () => {
        const expected = [paragraph(text('first')), paragraph(text('second'))];

        const actual = parseCardDescription('first<p>second</p><p/>');

        expect(actual).toEqual(expected);
    });

    it('with "divline" template should return divider between paragraphs', () => {
        const expected = [paragraph(text('above')), { kind: 'divider' }, paragraph(text('below'))];

        const actual = parseCardDescription('above{{Divline}}below');

        expect(actual).toEqual(expected);
    });

    it('with white space and line breaks around paragraph should drop them', () => {
        const expected = [paragraph(text('text'))];

        const actual = parseCardDescription('<br> text <br><p>');

        expect(actual).toEqual(expected);
    });

    it('with named and numeric entities should decode them', () => {
        const expected = [paragraph(text('1\u00a0Card… ä\u200a!'))];

        const actual = parseCardDescription('1&nbsp;Card&hellip; &auml;&#8202;!');

        expect(actual).toEqual(expected);
    });

    it('with unknown entity should keep it', () => {
        const expected = [paragraph(text('+1&bsp;Action'))];

        const actual = parseCardDescription('+1&bsp;Action');

        expect(actual).toEqual(expected);
    });

    it('with "Cost" template should return coin symbol', () => {
        const expected = [
            paragraph(text('gain a card costing up to '), symbol({ symbol: 'coin', amount: '4' })),
        ];

        const actual = parseCardDescription('gain a card costing up to {{Cost|4}}');

        expect(actual).toEqual(expected);
    });

    it('with "Cost" template without amount should return coin symbol without amount', () => {
        const expected = [paragraph(symbol({ symbol: 'coin' }))];

        const actual = parseCardDescription('{{cost}}');

        expect(actual).toEqual(expected);
    });

    it('with "Cost" template has size "xl" should return large coin symbol', () => {
        const expected = [paragraph(symbol({ symbol: 'coin', amount: '3', large: true }))];

        const actual = parseCardDescription('{{Cost|3|xl}}');

        expect(actual).toEqual(expected);
    });

    it('with "Cost" template has potion parameter should return potion symbol only', () => {
        const expected = [paragraph(symbol({ symbol: 'potion' }))];

        const actual = parseCardDescription('{{Cost||||P}}');

        expect(actual).toEqual(expected);
    });

    it('with "Cost" template has debt parameter should return debt symbol only', () => {
        const expected = [paragraph(symbol({ symbol: 'debt', amount: '2' }))];

        const actual = parseCardDescription('{{cost|||2}}');

        expect(actual).toEqual(expected);
    });

    it('with "Costplus" template should return coin symbol with plus', () => {
        const expected = [paragraph(symbol({ symbol: 'coin', amount: '1', plus: true }))];

        const actual = parseCardDescription('{{Costplus|1}}');

        expect(actual).toEqual(expected);
    });

    it('with "Coin" template should return coin symbol', () => {
        const expected = [paragraph(symbol({ symbol: 'coin', amount: '2', large: true }))];

        const actual = parseCardDescription('{{Coin|2|l}}');

        expect(actual).toEqual(expected);
    });

    it('with "Debt" template should return debt symbol', () => {
        const expected = [paragraph(symbol({ symbol: 'debt', amount: '40' }))];

        const actual = parseCardDescription('{{Debt|40}}');

        expect(actual).toEqual(expected);
    });

    it('with "Debtplus" template should return debt symbol with plus', () => {
        const expected = [paragraph(symbol({ symbol: 'debt', amount: '3', plus: true }))];

        const actual = parseCardDescription('{{Debtplus|3}}');

        expect(actual).toEqual(expected);
    });

    it('with "VP" template has bold amount should return bold victory point symbol', () => {
        const expected = [paragraph(symbol({ symbol: 'vp', amount: '-3', bold: true }))];

        const actual = parseCardDescription("{{VP|-'''3'''}}");

        expect(actual).toEqual(expected);
    });

    it('with "Sunplus" template should return sun symbol with plus', () => {
        const expected = [paragraph(symbol({ symbol: 'sun', plus: true }))];

        const actual = parseCardDescription('{{Sunplus}}');

        expect(actual).toEqual(expected);
    });

    it('with "nowrap" template should return its content', () => {
        const expected = [
            paragraph(text('your –'), symbol({ symbol: 'coin', amount: '1' }), text(' token')),
        ];

        const actual = parseCardDescription('your {{nowrap|–{{Cost|1}} token}}');

        expect(actual).toEqual(expected);
    });

    it('with "HeirloomBanner" template should return italic paragraph with label and heirloom', () => {
        const expected = [
            paragraph(text('first')),
            paragraph(text('Patrimoine: Pâturage', { italic: true })),
        ];

        const actual = parseCardDescription('first{{HeirloomBanner|Pâturage|Patrimoine|p=1}}');

        expect(actual).toEqual(expected);
    });

    it('with "=" template should return equals sign', () => {
        const expected = [paragraph(text('a = b'))];

        const actual = parseCardDescription('a {{=}} b');

        expect(actual).toEqual(expected);
    });

    it('with file link should return file', () => {
        const expected = [paragraph(text('–'), { kind: 'file', file: 'Base_Cards_icon.png' })];

        const actual = parseCardDescription('–[[File:Base_Cards_icon.png|x18px]]');

        expect(actual).toEqual(expected);
    });

    it('with unknown template should return its last parameter as text', () => {
        const expected = [paragraph(text('shown'))];

        const actual = parseCardDescription('{{Unknown|hidden|shown}}');

        expect(actual).toEqual(expected);
    });

    it('with unknown template should report its name', () => {
        const reportUnknownTemplate = vi.fn();

        parseCardDescription('{{Unknown|hidden|shown}}', reportUnknownTemplate);

        expect(reportUnknownTemplate).toHaveBeenCalledWith('Unknown');
    });

    describe('with generated card data', () => {
        const dataFolder = 'src/data';
        const symbolFolder = 'src/assets/card_symbols';
        const symbolFiles = readdirSync(symbolFolder);
        const cardFiles = readdirSync(dataFolder).filter((file: string) =>
            /^cards(\.[a-z]+)?\.json$/.test(file),
        );

        const inlinesOf = (blocks: DescriptionBlock[]): DescriptionInline[] =>
            blocks.flatMap((block: DescriptionBlock) =>
                block.kind === 'paragraph' ? block.inlines : [],
            );

        for (const cardFile of cardFiles) {
            const cards: { name: string; description: string }[] = JSON.parse(
                readFileSync(`${dataFolder}/${cardFile}`, 'utf8'),
            );

            it(`with descriptions of "${cardFile}" should know every template`, () => {
                const actual: string[] = [];

                for (const card of cards) {
                    parseCardDescription(card.description, (name: string) =>
                        actual.push(`${card.name}: ${name}`),
                    );
                }

                expect(actual).toEqual([]);
            });

            it(`with descriptions of "${cardFile}" should leave no markup in texts`, () => {
                const actual = cards.flatMap((card: { name: string; description: string }) =>
                    inlinesOf(parseCardDescription(card.description))
                        .filter(
                            (inline: DescriptionInline) =>
                                inline.kind === 'text' &&
                                /\{\{|\}\}|\[\[|\]\]|<|'''/.test(inline.text),
                        )
                        .map(() => card.name),
                );

                expect(actual).toEqual([]);
            });

            it(`with descriptions of "${cardFile}" should leave no undecoded entity in texts`, () => {
                const actual = cards.flatMap((card: { name: string; description: string }) =>
                    inlinesOf(parseCardDescription(card.description))
                        .flatMap((inline: DescriptionInline) =>
                            inline.kind === 'text'
                                ? (inline.text.match(/&[#a-z0-9]+;?/gi) ?? [])
                                : [],
                        )
                        .map((entity: string) => `${card.name}: ${entity}`),
                );

                expect(actual).toEqual([]);
            });

            it(`with descriptions of "${cardFile}" should only reference existing symbol files`, () => {
                const actual = cards.flatMap((card: { name: string; description: string }) =>
                    inlinesOf(parseCardDescription(card.description))
                        .map((inline: DescriptionInline) =>
                            inline.kind === 'symbol'
                                ? symbolFile(inline)
                                : inline.kind === 'file'
                                  ? inline.file
                                  : null,
                        )
                        .filter(
                            (file: string | null) => file !== null && !symbolFiles.includes(file),
                        )
                        .map((file: string | null) => `${card.name}: ${file}`),
                );

                expect(actual).toEqual([]);
            });
        }
    });
});

describe('symbolFile', () => {
    it('with coin symbol should return coin file with amount', () => {
        const actual = symbolFile(symbol({ symbol: 'coin', amount: '3' }));

        expect(actual).toBe('Coin3.png');
    });

    it('with coin symbol has plus should return coin file without plus', () => {
        const actual = symbolFile(symbol({ symbol: 'coin', amount: '1', plus: true }));

        expect(actual).toBe('Coin1.png');
    });

    it('with coin symbol has no numeric amount should return coin file without amount', () => {
        const actual = symbolFile(symbol({ symbol: 'coin', amount: '' }));

        expect(actual).toBe('Coin.png');
    });

    it('with debt symbol should return debt file with amount', () => {
        const actual = symbolFile(symbol({ symbol: 'debt', amount: '2' }));

        expect(actual).toBe('Debt2.png');
    });

    it('with victory point symbol should return victory point file', () => {
        const actual = symbolFile(symbol({ symbol: 'vp', amount: '2' }));

        expect(actual).toBe('VP.png');
    });

    it('with potion symbol should return potion file', () => {
        const actual = symbolFile(symbol({ symbol: 'potion' }));

        expect(actual).toBe('Potion.png');
    });

    it('with sun symbol should return sun file', () => {
        const actual = symbolFile(symbol({ symbol: 'sun' }));

        expect(actual).toBe('Sun.png');
    });
});
