import { Injectable } from '@angular/core';

/**
 * Persists small settings in the local storage of the browser.
 *
 * The storage is not guaranteed: a private window, blocked site data or an exceeded quota make it
 * throw, and a stored value may come from an older version of the app. Every access is therefore
 * guarded, a failed or invalid read returns undefined and a failed write is dropped.
 */
@Injectable({
    providedIn: 'root',
})
export class StorageService {
    read<T>(key: string, isValid: (value: unknown) => value is T): T | undefined {
        try {
            const serializedValue = localStorage.getItem(key);
            if (serializedValue === null) {
                return undefined;
            }

            const value: unknown = JSON.parse(serializedValue);

            return isValid(value) ? value : undefined;
        } catch {
            return undefined;
        }
    }

    write(key: string, value: unknown): void {
        try {
            localStorage.setItem(key, JSON.stringify(value));
        } catch {
            // a setting that can't be persisted still applies to the running app
        }
    }
}
