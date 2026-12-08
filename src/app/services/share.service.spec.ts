import { TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';

import { ShareService } from './share.service';
import { EditionService } from './edition.service';
import { SetSnapshotService } from './set-snapshot.service';
import { Edition } from '../models/edition';
import { SetSnapshot } from '../models/set-snapshot';
import { encodeShareCode } from '../utils/encode-share-code';
import { QrCodeDialogComponent } from '../components/qr-code-dialog/qr-code-dialog.component';
import { injectSpy, SpyObj } from 'src/testing/spy-obj';
import { DataFixture } from 'src/testing/data-fixture';

describe('ShareService', () => {
    let shareService: ShareService;
    let editionServiceStub: { editions: Edition[] };
    let setSnapshotServiceSpy: SpyObj<SetSnapshotService>;
    let snackBarSpy: SpyObj<MatSnackBar>;
    let dialogSpy: SpyObj<MatDialog>;
    let dataFixture: DataFixture;
    let snapshot: SetSnapshot;
    let code: string;

    beforeEach(() => {
        editionServiceStub = { editions: [] };

        TestBed.configureTestingModule({
            providers: [
                { provide: EditionService, useValue: editionServiceStub },
                { provide: SetSnapshotService, useValue: { expansionsOf: vi.fn() } },
                { provide: MatSnackBar, useValue: { open: vi.fn() } },
                { provide: MatDialog, useValue: { open: vi.fn() } },
            ],
        });

        dataFixture = new DataFixture();
        setSnapshotServiceSpy = injectSpy(SetSnapshotService);
        setSnapshotServiceSpy.expansionsOf.mockReturnValue(['Seaside', 'Prosperity']);
        snackBarSpy = injectSpy(MatSnackBar);
        dialogSpy = injectSpy(MatDialog);
        snapshot = dataFixture.createSetSnapshot({
            kingdomCardIds: ['3', '16'],
            specialCardIds: ['200'],
            editionIds: ['175-2', '181-1'],
        });
        code = encodeShareCode(snapshot);
        editionServiceStub.editions = [
            dataFixture.createEdition({ id: '175-2' }),
            dataFixture.createEdition({ id: '181-1' }),
        ];
        shareService = TestBed.inject(ShareService);
    });

    afterEach(() => {
        vi.unstubAllGlobals();
    });

    function stubNavigator(navigatorStub: Partial<Navigator>): void {
        vi.stubGlobal('navigator', navigatorStub);
    }

    function stubTouchDevice(isTouchDevice: boolean): void {
        vi.stubGlobal(
            'matchMedia',
            vi.fn((query: string) => ({ matches: query === '(pointer: coarse)' && isTouchDevice })),
        );
    }

    describe('linkFor', () => {
        it('should return code under share path of origin without language prefix', () => {
            const expected = `${location.origin}/share/${code}`;

            const actual = shareService.linkFor(snapshot);

            expect(actual).toBe(expected);
        });
    });

    describe('share', () => {
        it('with touch device should share title, expansions and link', async () => {
            stubTouchDevice(true);
            const share = vi.fn().mockResolvedValue(undefined);
            stubNavigator({ canShare: vi.fn().mockReturnValue(true), share });

            await shareService.share(snapshot);

            expect(share).toHaveBeenCalledWith({
                title: 'Dominion set',
                text: 'Seaside, Prosperity',
                url: `${location.origin}/share/${code}`,
            });
            expect(snackBarSpy.open).not.toHaveBeenCalled();
        });

        it('with sharing aborted by user should not copy link', async () => {
            stubTouchDevice(true);
            const writeText = vi.fn();
            stubNavigator({
                canShare: vi.fn().mockReturnValue(true),
                share: vi.fn().mockRejectedValue(new DOMException('', 'AbortError')),
                clipboard: { writeText } as unknown as Clipboard,
            });

            await shareService.share(snapshot);

            expect(writeText).not.toHaveBeenCalled();
        });

        it('with sharing failed should copy link instead', async () => {
            stubTouchDevice(true);
            const writeText = vi.fn().mockResolvedValue(undefined);
            stubNavigator({
                canShare: vi.fn().mockReturnValue(true),
                share: vi.fn().mockRejectedValue(new DOMException('', 'NotAllowedError')),
                clipboard: { writeText } as unknown as Clipboard,
            });

            await shareService.share(snapshot);

            expect(writeText).toHaveBeenCalledWith(`${location.origin}/share/${code}`);
        });

        it('with no touch device should copy link instead of sharing it', async () => {
            stubTouchDevice(false);
            const share = vi.fn();
            const writeText = vi.fn().mockResolvedValue(undefined);
            stubNavigator({
                canShare: vi.fn().mockReturnValue(true),
                share,
                clipboard: { writeText } as unknown as Clipboard,
            });

            await shareService.share(snapshot);

            expect(share).not.toHaveBeenCalled();
            expect(writeText).toHaveBeenCalledWith(`${location.origin}/share/${code}`);
            expect(snackBarSpy.open).toHaveBeenCalledWith('Link copied');
        });

        it('with no web share should copy link and confirm it', async () => {
            stubTouchDevice(true);
            const writeText = vi.fn().mockResolvedValue(undefined);
            stubNavigator({ clipboard: { writeText } as unknown as Clipboard });

            await shareService.share(snapshot);

            expect(writeText).toHaveBeenCalledWith(`${location.origin}/share/${code}`);
            expect(snackBarSpy.open).toHaveBeenCalledWith('Link copied');
        });

        it('with data web share can not share should copy link', async () => {
            stubTouchDevice(true);
            const writeText = vi.fn().mockResolvedValue(undefined);
            const share = vi.fn();
            stubNavigator({
                canShare: vi.fn().mockReturnValue(false),
                share,
                clipboard: { writeText } as unknown as Clipboard,
            });

            await shareService.share(snapshot);

            expect(share).not.toHaveBeenCalled();
            expect(writeText).toHaveBeenCalled();
        });

        it('with copying failed should tell so', async () => {
            stubNavigator({
                clipboard: {
                    writeText: vi.fn().mockRejectedValue(new Error()),
                } as unknown as Clipboard,
            });

            await shareService.share(snapshot);

            expect(snackBarSpy.open).toHaveBeenCalledWith('The link could not be copied.');
        });
    });

    describe('showQrCode', () => {
        it('should open QR code dialog with link of snapshot', () => {
            shareService.showQrCode(snapshot);

            expect(dialogSpy.open).toHaveBeenCalledWith(
                QrCodeDialogComponent,
                expect.objectContaining({ data: { link: `${location.origin}/share/${code}` } }),
            );
        });
    });

    describe('parse', () => {
        it('with bare code should return its snapshot', () => {
            const actual = shareService.parse(code);

            expect(actual).toEqual(snapshot);
        });

        it('with link should return snapshot of its code', () => {
            const actual = shareService.parse(`https://dominionizer.app/share/${code}`);

            expect(actual).toEqual(snapshot);
        });

        it('with link with language prefix, query and spaces should return snapshot', () => {
            const actual = shareService.parse(
                `  https://dominionizer.app/de/share/${code}/?a=b \n`,
            );

            expect(actual).toEqual(snapshot);
        });

        it('with invalid code should return undefined', () => {
            const actual = shareService.parse('not a code');

            expect(actual).toBeUndefined();
        });

        it('with edition id is unknown should drop it', () => {
            editionServiceStub.editions = [dataFixture.createEdition({ id: '181-1' })];

            const actual = shareService.parse(code);

            expect(actual).toEqual({ ...snapshot, editionIds: ['181-1'] });
        });

        it('with no edition id is known should return undefined', () => {
            editionServiceStub.editions = [];

            const actual = shareService.parse(code);

            expect(actual).toBeUndefined();
        });
    });
});
