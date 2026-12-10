/** Tells whether the device is operated by touch, so a finger rather than a mouse points. */
export function isTouchDevice(): boolean {
    return globalThis.matchMedia?.('(pointer: coarse)').matches === true;
}
