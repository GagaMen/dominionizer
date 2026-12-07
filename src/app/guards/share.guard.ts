import { inject } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { CanActivateFn, RedirectCommand, Router } from '@angular/router';
import { SetNavigationState } from '../components/set/set.component';
import { SetSnapshotService } from '../services/set-snapshot.service';
import { ShareService } from '../services/share.service';
import { replacedCardsMessage } from '../utils/replaced-cards-message';

/**
 * Loads the set of a shared link and moves on to it. The link is replaced in the history, so going
 * back does not load it again.
 */
export const shareGuard: CanActivateFn = (route): RedirectCommand => {
    const router = inject(Router);
    const setSnapshotService = inject(SetSnapshotService);
    const shareService = inject(ShareService);
    const snackBar = inject(MatSnackBar);

    const snapshot = shareService.parse(route.paramMap.get('code') ?? '');
    const loadedSet = snapshot === undefined ? undefined : setSnapshotService.load(snapshot);

    if (loadedSet === undefined) {
        snackBar.open($localize`This link is invalid.`);
        return new RedirectCommand(router.parseUrl('/configuration'), { replaceUrl: true });
    }

    const message = replacedCardsMessage(loadedSet.replacedCardsCount);
    if (message !== undefined) {
        snackBar.open(message);
    }

    const state: SetNavigationState = { loadedSet: true };
    return new RedirectCommand(router.parseUrl('/set'), { state, replaceUrl: true });
};
