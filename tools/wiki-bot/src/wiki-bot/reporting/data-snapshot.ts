import * as fs from 'fs';
import { CardDto } from '../../../../../src/app/dtos/card-dto';
import { CardTranslation } from '../../../../../src/app/models/card';
import { CardType, CardTypeTranslation } from '../../../../../src/app/models/card-type';
import { Edition, EditionTranslation } from '../../../../../src/app/models/edition';

export interface ImageSnapshot {
    cardArt: string[];
    cardSymbols: string[];
}

export interface DataSnapshot {
    editions: Edition[];
    cardTypes: CardType[];
    cards: CardDto[];
    editionTranslations: Map<string, EditionTranslation[]>;
    cardTypeTranslations: Map<string, CardTypeTranslation[]>;
    cardTranslations: Map<string, CardTranslation[]>;
    images: ImageSnapshot;
}

const EDITION_TRANSLATION_PATTERN = /^editions\.([a-z0-9_-]+)\.json$/;
const CARD_TYPE_TRANSLATION_PATTERN = /^card-types\.([a-z0-9_-]+)\.json$/;
const CARD_TRANSLATION_PATTERN = /^cards\.([a-z0-9_-]+)\.json$/;

export function createEmptyDataSnapshot(): DataSnapshot {
    return {
        editions: [],
        cardTypes: [],
        cards: [],
        editionTranslations: new Map(),
        cardTypeTranslations: new Map(),
        cardTranslations: new Map(),
        images: {
            cardArt: [],
            cardSymbols: [],
        },
    };
}

export class DataSnapshotReader {
    async read(targetPath: string): Promise<DataSnapshot> {
        const dataDir = `${targetPath}/data`;
        const [
            editions,
            cardTypes,
            cards,
            editionTranslations,
            cardTypeTranslations,
            cardTranslations,
            images,
        ] = await Promise.all([
            this.readJsonArray<Edition>(`${dataDir}/editions.json`),
            this.readJsonArray<CardType>(`${dataDir}/card-types.json`),
            this.readJsonArray<CardDto>(`${dataDir}/cards.json`),
            this.readTranslationMap<EditionTranslation>(dataDir, EDITION_TRANSLATION_PATTERN),
            this.readTranslationMap<CardTypeTranslation>(dataDir, CARD_TYPE_TRANSLATION_PATTERN),
            this.readTranslationMap<CardTranslation>(dataDir, CARD_TRANSLATION_PATTERN),
            this.readImages(targetPath),
        ]);

        return {
            editions,
            cardTypes,
            cards,
            editionTranslations,
            cardTypeTranslations,
            cardTranslations,
            images,
        };
    }

    async readImages(targetPath: string): Promise<ImageSnapshot> {
        const [cardArt, cardSymbols] = await Promise.all([
            this.readFileNames(`${targetPath}/assets/card_art`),
            this.readFileNames(`${targetPath}/assets/card_symbols`),
        ]);

        return { cardArt, cardSymbols };
    }

    private async readJsonArray<T>(filePath: string): Promise<T[]> {
        try {
            const raw = await fs.promises.readFile(filePath, 'utf8');
            const parsed: unknown = JSON.parse(raw);
            return Array.isArray(parsed) ? (parsed as T[]) : [];
        } catch (error) {
            if (this.isNotFoundError(error)) {
                return [];
            }
            throw error;
        }
    }

    private async readTranslationMap<T>(
        dataDir: string,
        filePattern: RegExp,
    ): Promise<Map<string, T[]>> {
        const map = new Map<string, T[]>();
        const entries = await this.readFileNames(dataDir);

        for (const entry of entries) {
            const match = filePattern.exec(entry);
            if (match === null) {
                continue;
            }
            const languageKey = match[1];
            const items = await this.readJsonArray<T>(`${dataDir}/${entry}`);
            map.set(languageKey, items);
        }

        return map;
    }

    private async readFileNames(directoryPath: string): Promise<string[]> {
        try {
            const entries = await fs.promises.readdir(directoryPath, { withFileTypes: true });
            return entries
                .filter((entry) => !entry.isDirectory() && !entry.name.startsWith('.'))
                .map((entry) => entry.name)
                .sort((a, b) => a.localeCompare(b));
        } catch (error) {
            if (this.isNotFoundError(error)) {
                return [];
            }
            throw error;
        }
    }

    private isNotFoundError(error: unknown): boolean {
        return (
            typeof error === 'object' &&
            error !== null &&
            'code' in error &&
            (error as { code?: unknown }).code === 'ENOENT'
        );
    }
}
