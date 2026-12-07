import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import {
    ActivatedRouteSnapshot,
    convertToParamMap,
    RedirectCommand,
    Router,
    RouterStateSnapshot,
    UrlTree,
} from '@angular/router';
import { when } from 'vitest-when';

import { shareGuard } from './share.guard';
import { SetSnapshotService } from '../services/set-snapshot.service';
import { ShareService } from '../services/share.service';
import { SetSnapshot } from '../models/set-snapshot';
import { injectSpy, SpyObj } from 'src/testing/spy-obj';
import { DataFixture } from 'src/testing/data-fixture';

describe('shareGuard', () => {
    let routerSpy: SpyObj<Router>;
    let setSnapshotServiceSpy: SpyObj<SetSnapshotService>;
    let shareServiceSpy: SpyObj<ShareService>;
    let snackBarSpy: SpyObj<MatSnackBar>;
    let dataFixture: DataFixture;
    let setUrlTree: UrlTree;
    let configurationUrlTree: UrlTree;
    let snapshot: SetSnapshot;

    function executeGuard(code: string): RedirectCommand {
        const route = { paramMap: convertToParamMap({ code }) } as ActivatedRouteSnapshot;

        return TestBed.runInInjectionContext(() =>
            shareGuard(route, {} as RouterStateSnapshot),
        ) as RedirectCommand;
    }

    beforeEach(() => {
        TestBed.configureTestingModule({
            providers: [
                { provide: Router, useValue: { parseUrl: vi.fn() } },
                { provide: SetSnapshotService, useValue: { load: vi.fn() } },
                { provide: ShareService, useValue: { parse: vi.fn() } },
                { provide: MatSnackBar, useValue: { open: vi.fn() } },
            ],
        });

        dataFixture = new DataFixture();
        setUrlTree = new UrlTree();
        configurationUrlTree = new UrlTree();
        routerSpy = injectSpy(Router);
        when(routerSpy.parseUrl).calledWith('/set').thenReturn(setUrlTree);
        when(routerSpy.parseUrl).calledWith('/configuration').thenReturn(configurationUrlTree);
        setSnapshotServiceSpy = injectSpy(SetSnapshotService);
        shareServiceSpy = injectSpy(ShareService);
        snackBarSpy = injectSpy(MatSnackBar);
        snapshot = dataFixture.createSetSnapshot();
        when(shareServiceSpy.parse).calledWith('code').thenReturn(snapshot);
    });

    it('should load set of code and redirect to it in place of link', () => {
        setSnapshotServiceSpy.load.mockReturnValue({
            set: dataFixture.createSet(),
            replacedCardsCount: 0,
        });
        const expected = new RedirectCommand(setUrlTree, {
            state: { loadedSet: true },
            replaceUrl: true,
        });

        const actual = executeGuard('code');

        expect(setSnapshotServiceSpy.load).toHaveBeenCalledWith(snapshot);
        expect(actual).toEqual(expected);
        expect(snackBarSpy.open).not.toHaveBeenCalled();
    });

    it('with card replaced should tell so', () => {
        setSnapshotServiceSpy.load.mockReturnValue({
            set: dataFixture.createSet(),
            replacedCardsCount: 1,
        });

        executeGuard('code');

        expect(snackBarSpy.open).toHaveBeenCalledWith(
            '1 card is no longer available and was replaced by a random card.',
        );
    });

    it('with invalid code should redirect to configuration and tell so', () => {
        const expected = new RedirectCommand(configurationUrlTree, { replaceUrl: true });

        const actual = executeGuard('invalid');

        expect(actual).toEqual(expected);
        expect(setSnapshotServiceSpy.load).not.toHaveBeenCalled();
        expect(snackBarSpy.open).toHaveBeenCalledWith('This link is invalid.');
    });

    it('with set can not be loaded should redirect to configuration', () => {
        setSnapshotServiceSpy.load.mockReturnValue(undefined);
        const expected = new RedirectCommand(configurationUrlTree, { replaceUrl: true });

        const actual = executeGuard('code');

        expect(actual).toEqual(expected);
    });
});
