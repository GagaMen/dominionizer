import { signal, WritableSignal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { Router } from '@angular/router';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar, MatSnackBarRef, TextOnlySnackBar } from '@angular/material/snack-bar';
import { HarnessLoader } from '@angular/cdk/testing';
import { TestbedHarnessEnvironment } from '@angular/cdk/testing/testbed';
import { MatMenuHarness } from '@angular/material/menu/testing';
import { of, Subject } from 'rxjs';
import { when } from 'vitest-when';

import { BookmarksComponent } from './bookmarks.component';
import { BookmarkRenameDialogComponent } from '../bookmark-rename-dialog/bookmark-rename-dialog.component';
import { SetComponent } from '../set/set.component';
import { AppBarService } from 'src/app/services/app-bar.service';
import { BookmarkService } from 'src/app/services/bookmark.service';
import { SetSnapshotService } from 'src/app/services/set-snapshot.service';
import { ShareService } from 'src/app/services/share.service';
import { Bookmark } from 'src/app/models/bookmark';
import { injectSpy, SpyObj } from 'src/testing/spy-obj';
import { DataFixture } from 'src/testing/data-fixture';

describe('BookmarksComponent', () => {
    let component: BookmarksComponent;
    let fixture: ComponentFixture<BookmarksComponent>;
    let harnessLoader: HarnessLoader;
    let appBarServiceSpy: SpyObj<AppBarService>;
    let bookmarkServiceSpy: SpyObj<BookmarkService>;
    let setSnapshotServiceSpy: SpyObj<SetSnapshotService>;
    let shareServiceSpy: SpyObj<ShareService>;
    let dialogSpy: SpyObj<MatDialog>;
    let routerSpy: SpyObj<Router>;
    let snackBarSpy: SpyObj<MatSnackBar>;
    let snackBarAction: Subject<void>;
    let bookmarks: WritableSignal<Bookmark[]>;
    let dataFixture: DataFixture;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [BookmarksComponent],
            providers: [
                { provide: AppBarService, useValue: { updateConfiguration: vi.fn() } },
                {
                    provide: BookmarkService,
                    useValue: {
                        load: vi.fn(),
                        remove: vi.fn(),
                        rename: vi.fn(),
                        restore: vi.fn(),
                    },
                },
                { provide: SetSnapshotService, useValue: { expansionsOf: vi.fn() } },
                { provide: ShareService, useValue: { share: vi.fn(), showQrCode: vi.fn() } },
                { provide: MatDialog, useValue: { open: vi.fn() } },
                { provide: Router, useValue: { navigate: vi.fn() } },
                { provide: MatSnackBar, useValue: { open: vi.fn() } },
            ],
        });

        dataFixture = new DataFixture();
        appBarServiceSpy = injectSpy(AppBarService);
        bookmarks = signal([]);
        bookmarkServiceSpy = injectSpy(BookmarkService);
        bookmarkServiceSpy.bookmarks = bookmarks;
        setSnapshotServiceSpy = injectSpy(SetSnapshotService);
        setSnapshotServiceSpy.expansionsOf.mockReturnValue([]);
        shareServiceSpy = injectSpy(ShareService);
        shareServiceSpy.share.mockResolvedValue(undefined);
        dialogSpy = injectSpy(MatDialog);
        routerSpy = injectSpy(Router);
        snackBarAction = new Subject<void>();
        snackBarSpy = injectSpy(MatSnackBar);
        snackBarSpy.open.mockReturnValue({
            onAction: () => snackBarAction,
        } as unknown as MatSnackBarRef<TextOnlySnackBar>);

        fixture = TestBed.createComponent(BookmarksComponent);
        harnessLoader = TestbedHarnessEnvironment.documentRootLoader(fixture);
        component = fixture.componentInstance;
    });

    function openDialogClosingWith(name: string | undefined): void {
        dialogSpy.open.mockReturnValue({
            afterClosed: () => of(name),
        } as MatDialogRef<unknown>);
    }

    describe('ngOnInit', () => {
        it('should show back navigation without actions in app bar', () => {
            fixture.detectChanges();

            expect(appBarServiceSpy.updateConfiguration).toHaveBeenCalledWith({
                navigationAction: 'back',
                actions: [],
            });
        });
    });

    describe('load', () => {
        it('should load bookmark and navigate to set without shuffling', () => {
            const bookmark = dataFixture.createBookmark();
            bookmarkServiceSpy.load.mockReturnValue({
                set: dataFixture.createSet(),
                replacedCardsCount: 0,
            });

            component.load(bookmark);

            expect(bookmarkServiceSpy.load).toHaveBeenCalledWith(bookmark);
            expect(routerSpy.navigate).toHaveBeenCalledWith(['/set'], {
                state: { loadedSet: true },
            });
            expect(snackBarSpy.open).not.toHaveBeenCalled();
        });

        it('with one card replaced should tell so', () => {
            bookmarkServiceSpy.load.mockReturnValue({
                set: dataFixture.createSet(),
                replacedCardsCount: 1,
            });

            component.load(dataFixture.createBookmark());

            expect(snackBarSpy.open).toHaveBeenCalledWith(
                '1 card is no longer available and was replaced by a random card.',
            );
        });

        it('with several cards replaced should tell their number', () => {
            bookmarkServiceSpy.load.mockReturnValue({
                set: dataFixture.createSet(),
                replacedCardsCount: 3,
            });

            component.load(dataFixture.createBookmark());

            expect(snackBarSpy.open).toHaveBeenCalledWith(
                '3 cards are no longer available and were replaced by random cards.',
            );
        });

        it('with bookmark can not be loaded should tell so and stay on page', () => {
            bookmarkServiceSpy.load.mockReturnValue(undefined);

            component.load(dataFixture.createBookmark());

            expect(snackBarSpy.open).toHaveBeenCalledWith('This bookmark can no longer be loaded.');
            expect(routerSpy.navigate).not.toHaveBeenCalled();
        });
    });

    describe('share', () => {
        it('should share bookmark', () => {
            const bookmark = dataFixture.createBookmark();

            component.share(bookmark);

            expect(shareServiceSpy.share).toHaveBeenCalledWith(bookmark);
        });
    });

    describe('showQrCode', () => {
        it('should show bookmark as QR code', () => {
            const bookmark = dataFixture.createBookmark();

            component.showQrCode(bookmark);

            expect(shareServiceSpy.showQrCode).toHaveBeenCalledWith(bookmark);
        });
    });

    describe('rename', () => {
        it('should open dialog with current name', () => {
            const bookmark = dataFixture.createBookmark({ name: 'Game night' });
            openDialogClosingWith(undefined);

            component.rename(bookmark);

            expect(dialogSpy.open).toHaveBeenCalledWith(BookmarkRenameDialogComponent, {
                data: { name: 'Game night' },
            });
        });

        it('with bookmark without name should open dialog with empty name', () => {
            openDialogClosingWith(undefined);

            component.rename(dataFixture.createBookmark());

            expect(dialogSpy.open).toHaveBeenCalledWith(BookmarkRenameDialogComponent, {
                data: { name: '' },
            });
        });

        it('with dialog closed with name should rename bookmark', () => {
            const bookmark = dataFixture.createBookmark();
            openDialogClosingWith('Game night');

            component.rename(bookmark);

            expect(bookmarkServiceSpy.rename).toHaveBeenCalledWith(bookmark.id, 'Game night');
        });

        it('with dialog cancelled should not rename bookmark', () => {
            openDialogClosingWith(undefined);

            component.rename(dataFixture.createBookmark());

            expect(bookmarkServiceSpy.rename).not.toHaveBeenCalled();
        });
    });

    describe('delete', () => {
        it('should remove bookmark and offer undo', () => {
            const bookmark = dataFixture.createBookmark();

            component.delete(bookmark);

            expect(bookmarkServiceSpy.remove).toHaveBeenCalledWith(bookmark.id);
            expect(snackBarSpy.open).toHaveBeenCalledWith('Bookmark deleted', 'Undo', {
                duration: SetComponent.undoDuration,
            });
        });

        it('with "Undo" clicked should restore bookmark', () => {
            const bookmark = dataFixture.createBookmark();
            component.delete(bookmark);

            snackBarAction.next();

            expect(bookmarkServiceSpy.restore).toHaveBeenCalledWith(bookmark);
        });
    });

    describe('template', () => {
        it('with no bookmarks should render hint', () => {
            fixture.detectChanges();
            const actual = fixture.debugElement.query(By.css('.empty-hint'));

            expect(actual.nativeElement.textContent).toContain('No bookmarks yet.');
        });

        it('should render bookmarks with name or date and their expansions', () => {
            const namedBookmark = dataFixture.createBookmark({ name: 'Game night' });
            const unnamedBookmark = dataFixture.createBookmark({
                createdAt: '2026-12-01T20:14:00',
            });
            when(setSnapshotServiceSpy.expansionsOf)
                .calledWith(namedBookmark)
                .thenReturn(['Seaside', 'Prosperity']);
            bookmarks.set([namedBookmark, unnamedBookmark]);

            fixture.detectChanges();
            const actual = fixture.debugElement
                .queryAll(By.css('.load-button'))
                .map((button) => (button.nativeElement as HTMLElement).textContent?.trim());

            expect(actual[0]).toMatch(/^Game night\s+Seaside, Prosperity$/);
            expect(actual[1]).toMatch(/^Dec 1, 2026,\s+8:14\s?PM$/);
        });

        it('with bookmark clicked should load it', () => {
            const bookmark = dataFixture.createBookmark();
            bookmarks.set([bookmark]);
            const loadSpy = vi.spyOn(component, 'load').mockReturnValue(undefined);
            fixture.detectChanges();

            fixture.debugElement.query(By.css('.load-button')).nativeElement.click();

            expect(loadSpy).toHaveBeenCalledWith(bookmark);
        });

        it('should render menu with "Rename", "Share", "Show QR code" and "Delete" for each bookmark', async () => {
            const bookmark = dataFixture.createBookmark();
            bookmarks.set([bookmark]);
            const renameSpy = vi.spyOn(component, 'rename').mockReturnValue(undefined);
            fixture.detectChanges();
            const menu = await harnessLoader.getHarness(MatMenuHarness);
            await menu.open();
            const items = await menu.getItems();

            const actual = await Promise.all(items.map((item) => item.getText()));
            await items[0].click();

            expect(actual).toEqual([
                'editRename',
                'shareShare',
                'qr_codeShow QR code',
                'deleteDelete',
            ]);
            expect(renameSpy).toHaveBeenCalledWith(bookmark);
        });

        it('with "Share" clicked should share bookmark', async () => {
            const bookmark = dataFixture.createBookmark();
            bookmarks.set([bookmark]);
            const shareSpy = vi.spyOn(component, 'share').mockReturnValue(undefined);
            fixture.detectChanges();
            const menu = await harnessLoader.getHarness(MatMenuHarness);
            await menu.open();

            await menu.clickItem({ text: 'shareShare' });

            expect(shareSpy).toHaveBeenCalledWith(bookmark);
        });

        it('with "Show QR code" clicked should show bookmark as QR code', async () => {
            const bookmark = dataFixture.createBookmark();
            bookmarks.set([bookmark]);
            const showQrCodeSpy = vi.spyOn(component, 'showQrCode').mockReturnValue(undefined);
            fixture.detectChanges();
            const menu = await harnessLoader.getHarness(MatMenuHarness);
            await menu.open();

            await menu.clickItem({ text: 'qr_codeShow QR code' });

            expect(showQrCodeSpy).toHaveBeenCalledWith(bookmark);
        });
    });
});
