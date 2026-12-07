import { SetSnapshot } from './set-snapshot';

/** A set the user saved to play it again later. */
export interface Bookmark extends SetSnapshot {
    id: string;
    /** Time of bookmarking as ISO string. */
    createdAt: string;
    name?: string;
}
