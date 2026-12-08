import { Injectable, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
    QrCodeDialogComponent,
    QrCodeDialogData,
} from '../components/qr-code-dialog/qr-code-dialog.component';
import { Edition } from '../models/edition';
import { SetSnapshot } from '../models/set-snapshot';
import { decodeShareCode } from '../utils/decode-share-code';
import { encodeShareCode } from '../utils/encode-share-code';
import { EditionService } from './edition.service';
import { SetSnapshotService } from './set-snapshot.service';

const sharePathSegment = '/share/';

/** Hands a set snapshot to other players as a link and reads one back. */
@Injectable({
    providedIn: 'root',
})
export class ShareService {
    private editionService = inject(EditionService);
    private setSnapshotService = inject(SetSnapshotService);
    private snackBar = inject(MatSnackBar);
    private dialog = inject(MatDialog);

    /**
     * Returns the link of a snapshot. It has no language prefix, so the country redirect opens it in
     * the language of the receiver.
     */
    linkFor(snapshot: SetSnapshot): string {
        return `${location.origin}${sharePathSegment}${encodeShareCode(snapshot)}`;
    }

    /**
     * Shares the link through the share sheet of a touch device, or copies it elsewhere. The share
     * dialog of Windows copies the link unreliably and reports success as soon as it opens, so a
     * failed copy there would go unnoticed.
     */
    async share(snapshot: SetSnapshot): Promise<void> {
        const url = this.linkFor(snapshot);
        // card names are left out, they would be in the language of the sender
        const data: ShareData = {
            title: $localize`Dominion set`,
            text: this.setSnapshotService.expansionsOf(snapshot).join(', '),
            url,
        };

        if (this.isTouchDevice() && navigator.canShare?.(data) === true) {
            try {
                await navigator.share(data);
                return;
            } catch (error: unknown) {
                if (error instanceof DOMException && error.name === 'AbortError') {
                    return;
                }
            }
        }

        await this.copy(url);
    }

    /** Shows the link of a snapshot as QR code for the players at the same table. */
    showQrCode(snapshot: SetSnapshot): void {
        this.dialog.open<QrCodeDialogComponent, QrCodeDialogData>(QrCodeDialogComponent, {
            data: { link: this.linkFor(snapshot) },
            // a phone gives the code all of its width, the default leaves 20 % unused
            width: '480px',
            maxWidth: 'calc(100vw - 32px)',
        });
    }

    /**
     * Reads a shared link or its bare code. Editions the data does not contain are dropped, a code
     * without any known edition is rejected with `undefined`.
     */
    parse(input: string): SetSnapshot | undefined {
        const trimmedInput = input.trim();
        const sharePathIndex = trimmedInput.lastIndexOf(sharePathSegment);
        const code =
            sharePathIndex === -1
                ? trimmedInput
                : trimmedInput.slice(sharePathIndex + sharePathSegment.length).split(/[/?#]/)[0];
        const snapshot = decodeShareCode(code);

        if (snapshot === undefined) {
            return undefined;
        }

        const knownEditionIds = this.editionService.editions.map((edition: Edition) => edition.id);
        const editionIds = snapshot.editionIds.filter((id: string) => knownEditionIds.includes(id));

        return editionIds.length === 0 ? undefined : { ...snapshot, editionIds };
    }

    private isTouchDevice(): boolean {
        return globalThis.matchMedia?.('(pointer: coarse)').matches === true;
    }

    private async copy(url: string): Promise<void> {
        try {
            await navigator.clipboard.writeText(url);
            this.snackBar.open($localize`Link copied`);
        } catch {
            this.snackBar.open($localize`The link could not be copied.`);
        }
    }
}
