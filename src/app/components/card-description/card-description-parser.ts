export type DescriptionSymbolKind = 'coin' | 'debt' | 'vp' | 'potion' | 'sun';

export interface DescriptionText {
    kind: 'text';
    text: string;
    bold: boolean;
    italic: boolean;
}

export interface DescriptionLineBreak {
    kind: 'lineBreak';
}

export interface DescriptionSymbol {
    kind: 'symbol';
    symbol: DescriptionSymbolKind;
    amount: string;
    plus: boolean;
    large: boolean;
    bold: boolean;
}

export interface DescriptionFile {
    kind: 'file';
    file: string;
}

export type DescriptionInline =
    | DescriptionText
    | DescriptionLineBreak
    | DescriptionSymbol
    | DescriptionFile;

export interface DescriptionParagraph {
    kind: 'paragraph';
    inlines: DescriptionInline[];
}

export interface DescriptionDivider {
    kind: 'divider';
}

export type DescriptionBlock = DescriptionParagraph | DescriptionDivider;

const entities = new Map<string, string>([
    ['nbsp', '\u00a0'],
    ['ensp', '\u2002'],
    ['emsp', '\u2003'],
    ['thinsp', '\u2009'],
    ['shy', '\u00ad'],
    ['lrm', '\u200e'],
    ['rlm', '\u200f'],
    ['hellip', '…'],
    ['ndash', '–'],
    ['mdash', '—'],
    ['amp', '&'],
    ['lt', '<'],
    ['gt', '>'],
    ['quot', '"'],
    ['apos', "'"],
    ['auml', 'ä'],
    ['ouml', 'ö'],
    ['uuml', 'ü'],
    ['Auml', 'Ä'],
    ['Ouml', 'Ö'],
    ['Uuml', 'Ü'],
    ['szlig', 'ß'],
]);

/**
 * Returns the file in the card symbol folder that shows the given symbol, or null if there is
 * none. The coin and debt files carry their amount, like the cost icons in the card header.
 */
export function symbolFile(symbol: DescriptionSymbol): string | null {
    const amount = /^\d+$/.test(symbol.amount) ? symbol.amount : '';

    switch (symbol.symbol) {
        case 'coin':
            return `Coin${amount}.png`;
        case 'debt':
            return `Debt${amount}.png`;
        case 'vp':
            return 'VP.png';
        case 'potion':
            return 'Potion.png';
        case 'sun':
            return null;
    }
}

/**
 * Turns the wiki markup of a card description into blocks the card can render without innerHTML.
 *
 * An unknown template is rendered as its last parameter and reported through the given callback,
 * so a spec can catch markup the parser doesn't support yet.
 */
export function parseCardDescription(
    wikiText: string,
    reportUnknownTemplate: (name: string) => void = () => undefined,
): DescriptionBlock[] {
    const parser = new CardDescriptionParser(reportUnknownTemplate);
    parser.parse(wikiText);

    return parser.finish();
}

class CardDescriptionParser {
    private readonly blocks: DescriptionBlock[] = [];
    private inlines: DescriptionInline[] = [];
    private text = '';
    private bold = false;
    private italic = false;

    constructor(private readonly reportUnknownTemplate: (name: string) => void) {}

    parse(wikiText: string): void {
        let index = 0;

        while (index < wikiText.length) {
            const rest = wikiText.slice(index);

            if (rest.startsWith("'''''")) {
                this.flushText();
                this.bold = !this.bold;
                this.italic = !this.italic;
                index += 5;
            } else if (rest.startsWith("'''")) {
                this.flushText();
                this.bold = !this.bold;
                index += 3;
            } else if (rest.startsWith("''")) {
                this.flushText();
                this.italic = !this.italic;
                index += 2;
            } else if (rest.startsWith('{{') || rest.startsWith('[[')) {
                const closing = rest.startsWith('{{') ? '}}' : ']]';
                const end = findClosing(wikiText, index);
                if (end === -1) {
                    this.text += rest;
                    break;
                }
                const params = splitParams(wikiText.slice(index + 2, end));
                if (closing === '}}') {
                    this.handleTemplate(params);
                } else {
                    this.handleLink(params);
                }
                index = end + 2;
            } else if (rest.startsWith('<')) {
                const tag = /^<\s*\/?\s*([a-zA-Z]+)[^>]*>/.exec(rest);
                if (tag) {
                    this.handleTag(tag[1].toLowerCase());
                    index += tag[0].length;
                } else {
                    this.text += '<';
                    index++;
                }
            } else {
                this.text += wikiText[index];
                index++;
            }
        }
    }

    finish(): DescriptionBlock[] {
        this.endParagraph();

        return this.blocks;
    }

    private handleTemplate(params: string[]): void {
        const name = params[0].trim();
        const args = params.slice(1).map((arg: string) => arg.trim());
        const large = (size?: string) => size === 'l' || size === 'xl';

        switch (name.toLowerCase()) {
            case 'divline':
                this.endParagraph();
                this.blocks.push({ kind: 'divider' });
                break;
            case 'cost':
            case 'coin': {
                // positional parameters of the wiki template: coins, size, debt, potion
                const [coins = '', size, debt = '', potion = ''] = args;
                const hasDebt = debt !== '';
                const hasPotion = potion !== '';
                if (coins !== '' || (!hasDebt && !hasPotion)) {
                    this.pushSymbol('coin', coins, false, large(size));
                }
                if (hasDebt) {
                    this.pushSymbol('debt', debt, false, large(size));
                }
                if (hasPotion) {
                    this.pushSymbol('potion', '', false, large(size));
                }
                break;
            }
            case 'costplus':
                this.pushSymbol('coin', args[0] ?? '', true, large(args[1]));
                break;
            case 'debt':
                this.pushSymbol('debt', args[0] ?? '', false, large(args[1]));
                break;
            case 'debtplus':
                this.pushSymbol('debt', args[0] ?? '', true, large(args[1]));
                break;
            case 'vp':
                this.pushSymbol('vp', args[0] ?? '', false, large(args[1]));
                break;
            case 'sun':
                this.pushSymbol('sun', '', false, false);
                break;
            case 'sunplus':
                this.pushSymbol('sun', '', true, false);
                break;
            case 'nowrap':
                this.parse(params.slice(1).join('|'));
                break;
            case 'heirloombanner': {
                const [heirloom = '', label = 'Heirloom'] = args.filter(
                    (arg: string) => !arg.includes('='),
                );
                this.endParagraph();
                this.inlines.push({
                    kind: 'text',
                    text: `${label}: ${heirloom}`,
                    bold: false,
                    italic: true,
                });
                this.endParagraph();
                break;
            }
            case '=':
                this.text += '=';
                break;
            case '!':
                this.text += '|';
                break;
            default:
                this.reportUnknownTemplate(name);
                this.parse(params[params.length - 1]);
        }
    }

    private handleLink(params: string[]): void {
        const target = params[0].trim();

        if (/^file:/i.test(target)) {
            this.flushText();
            this.inlines.push({ kind: 'file', file: target.replace(/^file:/i, '').trim() });
            return;
        }

        this.parse(params[params.length - 1]);
    }

    private handleTag(tag: string): void {
        switch (tag) {
            case 'br':
                this.flushText();
                this.inlines.push({ kind: 'lineBreak' });
                break;
            case 'p':
                this.endParagraph();
                break;
            // other tags only format, their content is kept as text
        }
    }

    private pushSymbol(
        symbol: DescriptionSymbolKind,
        amount: string,
        plus: boolean,
        large: boolean,
    ): void {
        this.flushText();
        this.inlines.push({
            kind: 'symbol',
            symbol,
            amount: amount.replace(/'/g, ''),
            plus,
            large,
            bold: this.bold || amount.includes("'''"),
        });
    }

    private flushText(): void {
        if (this.text === '') {
            return;
        }

        this.inlines.push({
            kind: 'text',
            text: decodeEntities(this.text),
            bold: this.bold,
            italic: this.italic,
        });
        this.text = '';
    }

    private endParagraph(): void {
        this.flushText();

        const inlines = trimInlines(this.inlines);
        if (inlines.length > 0) {
            this.blocks.push({ kind: 'paragraph', inlines });
        }

        this.inlines = [];
        // the wiki closes open formatting at the end of a paragraph
        this.bold = false;
        this.italic = false;
    }
}

/** Returns the index of the brackets that close the ones at the given index, or -1. */
function findClosing(wikiText: string, start: number): number {
    let depth = 0;

    for (let index = start; index < wikiText.length - 1; index++) {
        const pair = wikiText.slice(index, index + 2);
        if (pair === '{{' || pair === '[[') {
            depth++;
            index++;
        } else if (pair === '}}' || pair === ']]') {
            depth--;
            if (depth === 0) {
                return index;
            }
            index++;
        }
    }

    return -1;
}

/** Splits the content of a template or link at every "|" that is not nested deeper. */
function splitParams(content: string): string[] {
    const params: string[] = [];
    let depth = 0;
    let current = '';

    for (let index = 0; index < content.length; index++) {
        const pair = content.slice(index, index + 2);
        if (pair === '{{' || pair === '[[') {
            depth++;
            current += pair;
            index++;
        } else if (pair === '}}' || pair === ']]') {
            depth--;
            current += pair;
            index++;
        } else if (content[index] === '|' && depth === 0) {
            params.push(current);
            current = '';
        } else {
            current += content[index];
        }
    }
    params.push(current);

    return params;
}

function decodeEntities(text: string): string {
    return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (entity: string, code: string) => {
        if (code.startsWith('#x') || code.startsWith('#X')) {
            return String.fromCodePoint(parseInt(code.slice(2), 16));
        }
        if (code.startsWith('#')) {
            return String.fromCodePoint(parseInt(code.slice(1), 10));
        }

        return entities.get(code) ?? entity;
    });
}

/** Drops white space and line breaks at the start and the end of a paragraph. */
function trimInlines(inlines: DescriptionInline[]): DescriptionInline[] {
    const trimmed = [...inlines];

    while (trimmed.length > 0 && isBlank(trimmed[0])) {
        trimmed.shift();
    }
    while (trimmed.length > 0 && isBlank(trimmed[trimmed.length - 1])) {
        trimmed.pop();
    }

    const first = trimmed[0];
    if (first?.kind === 'text') {
        trimmed[0] = { ...first, text: first.text.trimStart() };
    }
    const last = trimmed[trimmed.length - 1];
    if (last?.kind === 'text') {
        trimmed[trimmed.length - 1] = { ...last, text: last.text.trimEnd() };
    }

    return trimmed;
}

function isBlank(inline: DescriptionInline): boolean {
    return inline.kind === 'lineBreak' || (inline.kind === 'text' && inline.text.trim() === '');
}
