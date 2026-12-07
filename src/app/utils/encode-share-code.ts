import { SetSnapshot } from '../models/set-snapshot';
import { SpecialCardsCount } from '../models/special-cards-count';

/*
 * Layout of a share code, all numbers as unsigned LEB128 varints (seven bits per byte, the high bit
 * tells that another byte follows) unless stated otherwise:
 *
 * 1. version, one byte
 * 2. special card counts, two bytes: three bits per count in the order of
 *    `shareCodeSpecialCardsCountKeys`, the first count in the highest bits
 * 3. number of editions, then per edition its wiki page id and its edition number as one byte
 * 4. number of kingdom cards, then their ids
 * 5. the ids of the special cards up to the end, they need no number in front
 *
 * The bytes are encoded as base64url without padding.
 *
 * Example: kingdom cards 3 and 200, special card 11455, edition 181-2 (Hinterlands, second
 * edition), 1 event, 2 landmarks, 3 projects, 4 ways and 5 traits.
 *
 *     01         version 1
 *     14 E5      counts 001 010 011 100 101
 *     01         1 edition
 *     B5 01 02   page id 181 (0x35 + 1 * 128), edition 2
 *     02         2 kingdom cards
 *     03         id 3
 *     C8 01      id 200 (0x48 + 1 * 128)
 *     BF 59      id 11455 (0x3F + 89 * 128), a special card as it follows the kingdom cards
 *
 * This becomes the code `ARTlAbUBAgIDyAG_WQ`. A typical set with ten kingdom cards, two special
 * cards and four editions takes about 40 bytes, about 54 characters.
 */

/** Version of the share code format, the first byte of every code. */
export const shareCodeVersion = 1;

/** Order of the special card counts in a share code. */
export const shareCodeSpecialCardsCountKeys: (keyof SpecialCardsCount)[] = [
    'events',
    'landmarks',
    'projects',
    'ways',
    'traits',
];

/** Bits per special card count, enough for the five that the configuration allows at most. */
export const shareCodeBitsPerCount = 3;

function writeVarint(bytes: number[], value: number): void {
    let remaining = value;
    while (remaining >= 0x80) {
        bytes.push((remaining & 0x7f) | 0x80);
        remaining = Math.floor(remaining / 0x80);
    }
    bytes.push(remaining);
}

function parseId(id: string): number {
    if (!/^\d+$/.test(id)) {
        throw new Error(`Id "${id}" is not numeric and can not be shared.`);
    }

    return Number(id);
}

function toBase64Url(bytes: number[]): string {
    return btoa(String.fromCharCode(...bytes))
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
}

/** Encodes a set snapshot into a compact, URL-safe code, see the layout above. */
export function encodeShareCode(snapshot: SetSnapshot): string {
    const bytes: number[] = [shareCodeVersion];

    const packedCounts = shareCodeSpecialCardsCountKeys.reduce(
        (packed: number, key: keyof SpecialCardsCount) =>
            (packed << shareCodeBitsPerCount) | snapshot.specialCardsCount[key],
        0,
    );
    bytes.push(packedCounts >> 8, packedCounts & 0xff);

    writeVarint(bytes, snapshot.editionIds.length);
    for (const editionId of snapshot.editionIds) {
        const [, pageId, edition] = /^(\d+)-(\d)$/.exec(editionId) ?? [];
        if (pageId === undefined || edition === undefined) {
            throw new Error(`Edition id "${editionId}" can not be shared.`);
        }
        writeVarint(bytes, Number(pageId));
        bytes.push(Number(edition));
    }

    writeVarint(bytes, snapshot.kingdomCardIds.length);
    for (const id of [...snapshot.kingdomCardIds, ...snapshot.specialCardIds]) {
        writeVarint(bytes, parseId(id));
    }

    return toBase64Url(bytes);
}
