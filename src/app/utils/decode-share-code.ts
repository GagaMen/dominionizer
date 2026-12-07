import { SetSnapshot } from '../models/set-snapshot';
import { SpecialCardsCount } from '../models/special-cards-count';
import {
    shareCodeBitsPerCount,
    shareCodeSpecialCardsCountKeys,
    shareCodeVersion,
} from './encode-share-code';

const maxSpecialCardsCount = 5;
// five bytes of seven bits cover every id the wiki hands out
const maxVarintBytes = 5;

class InvalidShareCodeError extends Error {}

class ByteReader {
    private position = 0;

    constructor(private readonly bytes: Uint8Array) {}

    get isAtEnd(): boolean {
        return this.position === this.bytes.length;
    }

    readByte(): number {
        if (this.isAtEnd) {
            throw new InvalidShareCodeError();
        }

        return this.bytes[this.position++];
    }

    readVarint(): number {
        let value = 0;
        for (let index = 0; index < maxVarintBytes; index++) {
            const byte = this.readByte();
            value += (byte & 0x7f) * 0x80 ** index;
            if ((byte & 0x80) === 0) {
                return value;
            }
        }

        throw new InvalidShareCodeError();
    }
}

function fromBase64Url(code: string): Uint8Array {
    if (!/^[A-Za-z0-9_-]+$/.test(code)) {
        throw new InvalidShareCodeError();
    }

    try {
        const binary = atob(code.replace(/-/g, '+').replace(/_/g, '/'));
        return Uint8Array.from(binary, (character: string) => character.charCodeAt(0));
    } catch {
        throw new InvalidShareCodeError();
    }
}

function readSpecialCardsCount(reader: ByteReader): SpecialCardsCount {
    let packedCounts = (reader.readByte() << 8) | reader.readByte();
    const count = {} as SpecialCardsCount;

    for (const key of [...shareCodeSpecialCardsCountKeys].reverse()) {
        count[key] = packedCounts & ((1 << shareCodeBitsPerCount) - 1);
        packedCounts >>= shareCodeBitsPerCount;
        if (count[key] > maxSpecialCardsCount) {
            throw new InvalidShareCodeError();
        }
    }

    return count;
}

/**
 * Decodes a code made by `encodeShareCode`, the layout is described there. Returns `undefined` for anything that is not a complete
 * code of the current version with at least one edition.
 */
export function decodeShareCode(code: string): SetSnapshot | undefined {
    try {
        const reader = new ByteReader(fromBase64Url(code));
        if (reader.readByte() !== shareCodeVersion) {
            return undefined;
        }

        const specialCardsCount = readSpecialCardsCount(reader);

        const editionCount = reader.readVarint();
        if (editionCount === 0) {
            return undefined;
        }
        const editionIds: string[] = [];
        for (let index = 0; index < editionCount; index++) {
            editionIds.push(`${reader.readVarint()}-${reader.readByte()}`);
        }

        const kingdomCardCount = reader.readVarint();
        const kingdomCardIds: string[] = [];
        for (let index = 0; index < kingdomCardCount; index++) {
            kingdomCardIds.push(String(reader.readVarint()));
        }
        const specialCardIds: string[] = [];
        while (!reader.isAtEnd) {
            specialCardIds.push(String(reader.readVarint()));
        }

        return { kingdomCardIds, specialCardIds, editionIds, specialCardsCount };
    } catch (error: unknown) {
        if (error instanceof InvalidShareCodeError) {
            return undefined;
        }

        throw error;
    }
}
