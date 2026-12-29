import { CardDto } from '../../../../../src/app/dtos/card-dto';
import { CardTranslation } from '../../../../../src/app/models/card';
import { CardType } from '../../../../../src/app/models/card-type';
import { Edition } from '../../../../../src/app/models/edition';
import { DataSnapshot } from './data-snapshot';

export const GITHUB_PR_BODY_MAX_LENGTH = 65_536;
export const PR_BODY_HEADER =
    'Updates data extracted from [wiki.dominionstrategy.com](https://wiki.dominionstrategy.com/)\n\n';
export const DEFAULT_PR_REPORT_MAX_LENGTH = GITHUB_PR_BODY_MAX_LENGTH - PR_BODY_HEADER.length - 1;

const COLLAPSE_THRESHOLD = 10;
const UNKNOWN_EDITION_LABEL = 'Unknown edition';
const TRUNCATION_NOTE =
    "---\n\n> ⚠️ This report exceeded GitHub's pull request body limit and was truncated. Download the full report from the `validation-report` workflow artifact.";

export interface TruncatedReport {
    content: string;
    truncated: boolean;
}

interface CardDiffBucket {
    added: string[];
    removed: string[];
    renamed: string[];
    turnedEmpty: string[];
}

interface TranslationChanges {
    added: string[];
    removed: string[];
    turnedEmpty: string[];
}

function normalizeLanguageKey(language: string): string {
    return language.trim().toLowerCase();
}

function capitalize(value: string): string {
    return value.length > 0 ? value[0].toUpperCase() + value.slice(1) : value;
}

function escapeMarkdownLinkText(text: string): string {
    return text.replace(/([\\[\]])/g, '\\$1');
}

function formatCardLink(name: string, wikiUrl?: string): string {
    const label = name || '(empty name)';
    if (wikiUrl && wikiUrl.trim() !== '') {
        return `[${escapeMarkdownLinkText(label)}](${wikiUrl})`;
    }
    return label;
}

function isBlank(value: string | undefined): boolean {
    return value === undefined || value.trim() === '';
}

function sortByLocale(values: Iterable<string>): string[] {
    return [...values].sort((a, b) => a.localeCompare(b));
}

function renderListBlock(label: string, items: string[], forceCollapse = false): string {
    if (items.length === 0) {
        return '';
    }
    const list = items.map((item) => `- ${item}`).join('\n');
    if (forceCollapse || items.length > COLLAPSE_THRESHOLD) {
        return `<details>\n<summary>${label}</summary>\n\n${list}\n\n</details>`;
    }
    return `**${label}**\n\n${list}`;
}

function indexById<T extends { id: string }>(items: T[]): Map<string, T> {
    const map = new Map<string, T>();
    for (const item of items) {
        map.set(item.id, item);
    }
    return map;
}

function normalizeTranslationMap<T>(
    source: Map<string, T[]>,
    displayNames: Map<string, string>,
): Map<string, T[]> {
    const normalized = new Map<string, T[]>();
    for (const [language, items] of source) {
        const key = normalizeLanguageKey(language);
        normalized.set(key, items);
        if (!displayNames.has(key) || language !== key) {
            displayNames.set(key, language === key ? capitalize(key) : language);
        }
    }
    return normalized;
}

function formatEditionLabel(edition: Edition, expansionCounts: Map<string, number>): string {
    const count = expansionCounts.get(edition.expansion) ?? 1;
    return count > 1 ? `${edition.expansion} (Edition ${edition.edition})` : edition.expansion;
}

function buildEditionLabelLookup(before: Edition[], after: Edition[]): Map<string, string> {
    const merged = new Map<string, Edition>();
    for (const edition of before) {
        merged.set(edition.id, edition);
    }
    for (const edition of after) {
        merged.set(edition.id, edition);
    }

    const expansionCounts = new Map<string, number>();
    for (const edition of merged.values()) {
        expansionCounts.set(edition.expansion, (expansionCounts.get(edition.expansion) ?? 0) + 1);
    }

    const labels = new Map<string, string>();
    for (const [id, edition] of merged) {
        labels.set(id, formatEditionLabel(edition, expansionCounts));
    }
    return labels;
}

function buildCardMetaLookup(
    beforeCards: CardDto[],
    afterCards: CardDto[],
): Map<string, { name: string; wikiUrl: string }> {
    const lookup = new Map<string, { name: string; wikiUrl: string }>();
    for (const card of beforeCards) {
        lookup.set(card.id, { name: card.name, wikiUrl: card.wikiUrl });
    }
    for (const card of afterCards) {
        lookup.set(card.id, { name: card.name, wikiUrl: card.wikiUrl });
    }
    return lookup;
}

function updateOpenTagState(
    line: string,
    state: { inCodeFence: boolean; openDetails: number },
): { inCodeFence: boolean; openDetails: number } {
    if (line.trimStart().startsWith('```')) {
        return { inCodeFence: !state.inCodeFence, openDetails: state.openDetails };
    }
    if (state.inCodeFence) {
        return state;
    }
    const opens = line.match(/<details(?:\s[^>]*)?>/gi)?.length ?? 0;
    const closes = line.match(/<\/details>/gi)?.length ?? 0;
    return {
        inCodeFence: false,
        openDetails: Math.max(0, state.openDetails + opens - closes),
    };
}

function buildClosingSuffix(state: { inCodeFence: boolean; openDetails: number }): string {
    const closingParts: string[] = [];
    if (state.inCodeFence) {
        closingParts.push('```');
    }
    for (let i = 0; i < state.openDetails; i++) {
        closingParts.push('</details>');
    }
    return closingParts.length > 0 ? `\n\n${closingParts.join('\n')}` : '';
}

export function truncatePrReport(
    fullReport: string,
    maxLength: number = DEFAULT_PR_REPORT_MAX_LENGTH,
): TruncatedReport {
    if (fullReport.length <= maxLength) {
        return { content: fullReport, truncated: false };
    }

    const noteBlock = `\n\n${TRUNCATION_NOTE}\n`;
    if (maxLength <= TRUNCATION_NOTE.length + 1) {
        return {
            content: TRUNCATION_NOTE.slice(0, Math.max(0, maxLength)),
            truncated: true,
        };
    }

    const lines = fullReport.split('\n');
    const keptLines: string[] = [];
    let currentLength = 0;
    let state = { inCodeFence: false, openDetails: 0 };

    for (const line of lines) {
        const candidatePrefix = keptLines.length === 0 ? line : `\n${line}`;
        const nextLength = currentLength + candidatePrefix.length;
        const nextState = updateOpenTagState(line, state);
        const closingSuffix = buildClosingSuffix(nextState);

        if (nextLength + closingSuffix.length + noteBlock.length > maxLength) {
            break;
        }

        keptLines.push(line);
        currentLength = nextLength;
        state = nextState;
    }

    const keptText = keptLines.join('\n').trimEnd();
    const closingBlock = buildClosingSuffix(state);
    const content = keptText ? `${keptText}${closingBlock}${noteBlock}` : `${TRUNCATION_NOTE}\n`;

    return { content, truncated: true };
}

export class DataChangeSummaryBuilder {
    build(before: DataSnapshot, after: DataSnapshot): string {
        const editionLabels = buildEditionLabelLookup(before.editions, after.editions);
        const cardMeta = buildCardMetaLookup(before.cards, after.cards);
        const sections: string[] = [];

        const cardsSection = this.buildCardsSection(before.cards, after.cards, editionLabels);
        if (cardsSection) {
            sections.push(cardsSection);
        }

        const editionsSection = this.buildEditionsSection(
            before.editions,
            after.editions,
            editionLabels,
        );
        if (editionsSection) {
            sections.push(editionsSection);
        }

        const cardTypesSection = this.buildCardTypesSection(before.cardTypes, after.cardTypes);
        if (cardTypesSection) {
            sections.push(cardTypesSection);
        }

        const translationsSection = this.buildTranslationsSection(
            before,
            after,
            editionLabels,
            cardMeta,
        );
        if (translationsSection) {
            sections.push(translationsSection);
        }

        const descriptionsSection = this.buildDescriptionChangesSection(before, after, cardMeta);
        if (descriptionsSection) {
            sections.push(descriptionsSection);
        }

        const imagesSection = this.buildImagesSection(before, after);
        if (imagesSection) {
            sections.push(imagesSection);
        }

        if (sections.length === 0) {
            return '';
        }

        return `### 📊 Data changes\n\n${sections.join('\n\n')}`;
    }

    private buildCardsSection(
        beforeCards: CardDto[],
        afterCards: CardDto[],
        editionLabels: Map<string, string>,
    ): string {
        const beforeById = indexById(beforeCards);
        const afterById = indexById(afterCards);
        const allIds = new Set([...beforeById.keys(), ...afterById.keys()]);
        const buckets = new Map<string, CardDiffBucket>();

        const ensureBucket = (editionLabel: string): CardDiffBucket => {
            let bucket = buckets.get(editionLabel);
            if (!bucket) {
                bucket = { added: [], removed: [], renamed: [], turnedEmpty: [] };
                buckets.set(editionLabel, bucket);
            }
            return bucket;
        };

        const resolveEditionLabels = (editionIds: string[]): string[] => {
            if (editionIds.length === 0) {
                return [UNKNOWN_EDITION_LABEL];
            }
            return [
                ...new Set(
                    editionIds.map((id) => editionLabels.get(id) ?? `Unknown edition (${id})`),
                ),
            ];
        };

        for (const id of allIds) {
            const beforeCard = beforeById.get(id);
            const afterCard = afterById.get(id);

            if (!beforeCard && afterCard) {
                const entry = formatCardLink(afterCard.name, afterCard.wikiUrl);
                for (const label of resolveEditionLabels(afterCard.editions)) {
                    ensureBucket(label).added.push(entry);
                }
            } else if (beforeCard && !afterCard) {
                const entry = `⚠️ ${formatCardLink(beforeCard.name, beforeCard.wikiUrl)}`;
                for (const label of resolveEditionLabels(beforeCard.editions)) {
                    ensureBucket(label).removed.push(entry);
                }
            } else if (beforeCard && afterCard) {
                const url = afterCard.wikiUrl || beforeCard.wikiUrl;
                const editions =
                    afterCard.editions.length > 0 ? afterCard.editions : beforeCard.editions;
                if (beforeCard.name !== afterCard.name && !isBlank(afterCard.name)) {
                    const entry = `${formatCardLink(beforeCard.name, url)} → ${formatCardLink(afterCard.name, url)}`;
                    for (const label of resolveEditionLabels(editions)) {
                        ensureBucket(label).renamed.push(entry);
                    }
                }
                const emptiedFields: string[] = [];
                if (!isBlank(beforeCard.name) && isBlank(afterCard.name)) {
                    emptiedFields.push('name');
                }
                if (!isBlank(beforeCard.description) && isBlank(afterCard.description)) {
                    emptiedFields.push('description');
                }
                if (emptiedFields.length > 0) {
                    const entry = `⚠️ Card (${emptiedFields.join(', ')}): ${formatCardLink(beforeCard.name, url)}`;
                    for (const label of resolveEditionLabels(editions)) {
                        ensureBucket(label).turnedEmpty.push(entry);
                    }
                }
            }
        }

        if (buckets.size === 0) {
            return '';
        }

        const editionBlocks: string[] = [];
        for (const editionLabel of sortByLocale(buckets.keys())) {
            const bucket = buckets.get(editionLabel)!;
            const subBlocks: string[] = [];
            if (bucket.added.length > 0) {
                subBlocks.push(
                    renderListBlock(`Added (${bucket.added.length})`, bucket.added.sort()),
                );
            }
            if (bucket.removed.length > 0) {
                subBlocks.push(
                    renderListBlock(`⚠️ Removed (${bucket.removed.length})`, bucket.removed.sort()),
                );
            }
            if (bucket.renamed.length > 0) {
                subBlocks.push(
                    renderListBlock(`Renamed (${bucket.renamed.length})`, bucket.renamed.sort()),
                );
            }
            if (bucket.turnedEmpty.length > 0) {
                subBlocks.push(
                    renderListBlock(
                        `⚠️ Turned empty (${bucket.turnedEmpty.length})`,
                        bucket.turnedEmpty.sort(),
                    ),
                );
            }
            editionBlocks.push(`##### ${editionLabel}\n\n${subBlocks.join('\n\n')}`);
        }

        return `#### Cards\n\n${editionBlocks.join('\n\n')}`;
    }

    private buildEditionsSection(
        beforeEditions: Edition[],
        afterEditions: Edition[],
        editionLabels: Map<string, string>,
    ): string {
        const beforeById = indexById(beforeEditions);
        const afterById = indexById(afterEditions);
        const added: string[] = [];
        const removed: string[] = [];

        for (const [id, edition] of afterById) {
            if (!beforeById.has(id)) {
                added.push(editionLabels.get(id) ?? edition.expansion);
            }
        }
        for (const [id, edition] of beforeById) {
            if (!afterById.has(id)) {
                removed.push(`⚠️ ${editionLabels.get(id) ?? edition.expansion}`);
            }
        }

        const blocks = [
            renderListBlock(`Added (${added.length})`, added.sort()),
            renderListBlock(`⚠️ Removed (${removed.length})`, removed.sort()),
        ].filter(Boolean);

        return blocks.length > 0 ? `#### Editions\n\n${blocks.join('\n\n')}` : '';
    }

    private buildCardTypesSection(beforeTypes: CardType[], afterTypes: CardType[]): string {
        const beforeById = indexById(beforeTypes);
        const afterById = indexById(afterTypes);
        const added: string[] = [];
        const removed: string[] = [];

        for (const [id, cardType] of afterById) {
            if (!beforeById.has(id)) {
                added.push(cardType.name);
            }
        }
        for (const [id, cardType] of beforeById) {
            if (!afterById.has(id)) {
                removed.push(`⚠️ ${cardType.name}`);
            }
        }

        const blocks = [
            renderListBlock(`Added (${added.length})`, added.sort()),
            renderListBlock(`⚠️ Removed (${removed.length})`, removed.sort()),
        ].filter(Boolean);

        return blocks.length > 0 ? `#### Card types\n\n${blocks.join('\n\n')}` : '';
    }

    private buildTranslationsSection(
        before: DataSnapshot,
        after: DataSnapshot,
        editionLabels: Map<string, string>,
        cardMeta: Map<string, { name: string; wikiUrl: string }>,
    ): string {
        const displayNames = new Map<string, string>();
        const beforeCards = normalizeTranslationMap(before.cardTranslations, displayNames);
        const afterCards = normalizeTranslationMap(after.cardTranslations, displayNames);
        const beforeEditions = normalizeTranslationMap(before.editionTranslations, displayNames);
        const afterEditions = normalizeTranslationMap(after.editionTranslations, displayNames);
        const beforeTypes = normalizeTranslationMap(before.cardTypeTranslations, displayNames);
        const afterTypes = normalizeTranslationMap(after.cardTypeTranslations, displayNames);

        const cardTypeNames = new Map<string, string>();
        for (const ct of before.cardTypes) {
            cardTypeNames.set(ct.id, ct.name);
        }
        for (const ct of after.cardTypes) {
            cardTypeNames.set(ct.id, ct.name);
        }

        const languageKeys = sortByLocale(
            new Set([
                ...beforeCards.keys(),
                ...afterCards.keys(),
                ...beforeEditions.keys(),
                ...afterEditions.keys(),
                ...beforeTypes.keys(),
                ...afterTypes.keys(),
            ]),
        );

        const languageBlocks: string[] = [];

        for (const langKey of languageKeys) {
            const langName = displayNames.get(langKey) ?? capitalize(langKey);
            const blocks: string[] = [];

            const cardChanges = this.diffCardTranslations(
                beforeCards.get(langKey),
                afterCards.get(langKey),
                cardMeta,
            );
            const editionChanges = this.diffNamedTranslations(
                beforeEditions.get(langKey),
                afterEditions.get(langKey),
                'expansion',
                (id) => editionLabels.get(id) ?? id,
                'Edition',
            );
            const typeChanges = this.diffNamedTranslations(
                beforeTypes.get(langKey),
                afterTypes.get(langKey),
                'name',
                (id) => cardTypeNames.get(id) ?? id,
                'Card type',
            );

            const added = [...cardChanges.added, ...editionChanges.added, ...typeChanges.added];
            const removed = [
                ...cardChanges.removed,
                ...editionChanges.removed,
                ...typeChanges.removed,
            ];
            const turnedEmpty = [
                ...cardChanges.turnedEmpty,
                ...editionChanges.turnedEmpty,
                ...typeChanges.turnedEmpty,
            ];

            if (added.length > 0) {
                blocks.push(renderListBlock(`Added (${added.length})`, added));
            }
            if (removed.length > 0) {
                blocks.push(renderListBlock(`⚠️ Removed (${removed.length})`, removed));
            }
            if (turnedEmpty.length > 0) {
                blocks.push(
                    renderListBlock(`⚠️ Turned empty (${turnedEmpty.length})`, turnedEmpty),
                );
            }

            if (blocks.length > 0) {
                languageBlocks.push(`##### ${langName}\n\n${blocks.join('\n\n')}`);
            }
        }

        return languageBlocks.length > 0
            ? `#### Translations\n\n${languageBlocks.join('\n\n')}`
            : '';
    }

    private diffCardTranslations(
        beforeList: CardTranslation[] | undefined,
        afterList: CardTranslation[] | undefined,
        cardMeta: Map<string, { name: string; wikiUrl: string }>,
    ): TranslationChanges {
        const changes: TranslationChanges = { added: [], removed: [], turnedEmpty: [] };

        if (!beforeList && afterList && afterList.length > 0) {
            changes.added.push(`Card translations added (${afterList.length} cards)`);
            return changes;
        }
        if (beforeList && beforeList.length > 0 && !afterList) {
            changes.removed.push(
                `⚠️ Card translations no longer generated (${beforeList.length} cards)`,
            );
            return changes;
        }

        const beforeById = indexById(beforeList ?? []);
        const afterById = indexById(afterList ?? []);

        for (const [id, afterItem] of afterById) {
            const meta = cardMeta.get(id);
            const link = formatCardLink(afterItem.name || meta?.name || id, meta?.wikiUrl);
            if (!beforeById.has(id)) {
                changes.added.push(`Card: ${link}`);
                continue;
            }
            const beforeItem = beforeById.get(id)!;
            const emptiedFields: string[] = [];
            if (!isBlank(beforeItem.name) && isBlank(afterItem.name)) {
                emptiedFields.push('name');
            }
            if (!isBlank(beforeItem.description) && isBlank(afterItem.description)) {
                emptiedFields.push('description');
            }
            if (emptiedFields.length > 0) {
                const displayLink = formatCardLink(
                    beforeItem.name || meta?.name || id,
                    meta?.wikiUrl,
                );
                changes.turnedEmpty.push(`⚠️ Card (${emptiedFields.join(', ')}): ${displayLink}`);
            }
        }

        for (const [id, beforeItem] of beforeById) {
            if (!afterById.has(id)) {
                const meta = cardMeta.get(id);
                const link = formatCardLink(beforeItem.name || meta?.name || id, meta?.wikiUrl);
                changes.removed.push(`⚠️ Card: ${link}`);
            }
        }

        return changes;
    }

    private diffNamedTranslations<T extends { id: string }>(
        beforeList: T[] | undefined,
        afterList: T[] | undefined,
        field: keyof T,
        fallbackLabel: (id: string) => string,
        kindLabel: string,
    ): TranslationChanges {
        const changes: TranslationChanges = { added: [], removed: [], turnedEmpty: [] };

        if (!beforeList && afterList && afterList.length > 0) {
            changes.added.push(`${kindLabel} translations added (${afterList.length} entries)`);
            return changes;
        }
        if (beforeList && beforeList.length > 0 && !afterList) {
            changes.removed.push(
                `⚠️ ${kindLabel} translations no longer generated (${beforeList.length} entries)`,
            );
            return changes;
        }

        const beforeById = indexById(beforeList ?? []);
        const afterById = indexById(afterList ?? []);

        for (const [id, afterItem] of afterById) {
            const afterValue = String(afterItem[field] ?? '');
            if (!beforeById.has(id)) {
                changes.added.push(`${kindLabel}: ${afterValue || fallbackLabel(id)}`);
                continue;
            }
            const beforeValue = String(beforeById.get(id)![field] ?? '');
            if (!isBlank(beforeValue) && isBlank(afterValue)) {
                changes.turnedEmpty.push(
                    `⚠️ ${kindLabel} (${String(field)}): ${fallbackLabel(id)}`,
                );
            }
        }

        for (const [id, beforeItem] of beforeById) {
            if (!afterById.has(id)) {
                const beforeValue = String(beforeItem[field] ?? '');
                changes.removed.push(`⚠️ ${kindLabel}: ${beforeValue || fallbackLabel(id)}`);
            }
        }

        return changes;
    }

    private buildDescriptionChangesSection(
        before: DataSnapshot,
        after: DataSnapshot,
        cardMeta: Map<string, { name: string; wikiUrl: string }>,
    ): string {
        const blocks: string[] = [];

        const englishChanged = this.findChangedDescriptions(before.cards, after.cards, cardMeta);
        if (englishChanged.length > 0) {
            blocks.push(
                renderListBlock(`English (${englishChanged.length})`, englishChanged, true),
            );
        }

        const displayNames = new Map<string, string>();
        const beforeTranslations = normalizeTranslationMap(before.cardTranslations, displayNames);
        const afterTranslations = normalizeTranslationMap(after.cardTranslations, displayNames);
        const languageKeys = sortByLocale(
            new Set([...beforeTranslations.keys(), ...afterTranslations.keys()]),
        );

        for (const langKey of languageKeys) {
            const beforeList = beforeTranslations.get(langKey);
            const afterList = afterTranslations.get(langKey);
            if (!beforeList || !afterList) {
                continue;
            }
            const changed = this.findChangedDescriptions(beforeList, afterList, cardMeta);
            if (changed.length > 0) {
                const langName = displayNames.get(langKey) ?? capitalize(langKey);
                blocks.push(renderListBlock(`${langName} (${changed.length})`, changed, true));
            }
        }

        return blocks.length > 0 ? `#### Changed card descriptions\n\n${blocks.join('\n\n')}` : '';
    }

    private findChangedDescriptions(
        beforeList: { id: string; name: string; description: string }[],
        afterList: { id: string; name: string; description: string }[],
        cardMeta: Map<string, { name: string; wikiUrl: string }>,
    ): string[] {
        const beforeById = indexById(beforeList);
        const afterById = indexById(afterList);
        const changed: string[] = [];

        for (const [id, afterItem] of afterById) {
            const beforeItem = beforeById.get(id);
            if (!beforeItem) {
                continue;
            }
            if (
                beforeItem.description !== afterItem.description &&
                !isBlank(afterItem.description)
            ) {
                const meta = cardMeta.get(id);
                changed.push(formatCardLink(afterItem.name || meta?.name || id, meta?.wikiUrl));
            }
        }

        return changed.sort((a, b) => a.localeCompare(b));
    }

    private buildImagesSection(before: DataSnapshot, after: DataSnapshot): string {
        const added: string[] = [];
        const removed: string[] = [];

        this.diffImageSet('card_art', before.images.cardArt, after.images.cardArt, added, removed);
        this.diffImageSet(
            'card_symbols',
            before.images.cardSymbols,
            after.images.cardSymbols,
            added,
            removed,
        );

        const blocks = [
            renderListBlock(`Added (${added.length})`, added.sort()),
            renderListBlock(`⚠️ Removed (${removed.length})`, removed.sort()),
        ].filter(Boolean);

        return blocks.length > 0 ? `#### Images\n\n${blocks.join('\n\n')}` : '';
    }

    private diffImageSet(
        folder: string,
        beforeFiles: string[],
        afterFiles: string[],
        added: string[],
        removed: string[],
    ): void {
        const beforeSet = new Set(beforeFiles);
        const afterSet = new Set(afterFiles);

        for (const file of afterSet) {
            if (!beforeSet.has(file)) {
                added.push(`\`${folder}/${file}\``);
            }
        }
        for (const file of beforeSet) {
            if (!afterSet.has(file)) {
                removed.push(`⚠️ \`${folder}/${file}\``);
            }
        }
    }
}
