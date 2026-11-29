import { ComponentFixture, TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { DebugElement } from '@angular/core';
import { environment } from 'src/environments/environment';

import { CardDescriptionComponent } from './card-description.component';
import { parseCardDescription } from './card-description-parser';

describe('CardDescriptionComponent', () => {
    let component: CardDescriptionComponent;
    let fixture: ComponentFixture<CardDescriptionComponent>;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [CardDescriptionComponent],
        });

        fixture = TestBed.createComponent(CardDescriptionComponent);
        component = fixture.componentInstance;
    });

    function render(description: string): void {
        fixture.componentRef.setInput('description', description);
        fixture.detectChanges();
    }

    describe('blocks', () => {
        it('should return parsed description', () => {
            const description = "'''+1 Action'''{{divline}}{{Cost|2}}";
            fixture.componentRef.setInput('description', description);
            const expected = parseCardDescription(description);

            const actual = component.blocks();

            expect(actual).toEqual(expected);
        });
    });

    describe('template', () => {
        it('with several paragraphs should render each of them', () => {
            render('first<p>second');

            const actual = fixture.debugElement
                .queryAll(By.css('p'))
                .map((paragraph: DebugElement) =>
                    (paragraph.nativeElement as HTMLElement).textContent.trim(),
                );

            expect(actual).toEqual(['first', 'second']);
        });

        it('with divider should render horizontal rule between paragraphs', () => {
            render('above{{divline}}below');

            const actual = fixture.debugElement.query(By.css('p + hr + p'));

            expect(actual).not.toBeNull();
        });

        it('with line break should render "br" element', () => {
            render('first<br>second');

            const actual = fixture.debugElement.query(By.css('p br'));

            expect(actual).not.toBeNull();
        });

        it('with bold text should render it with "bold" class', () => {
            render("'''+1 Card'''");

            const actual = fixture.debugElement.query(By.css('span.bold')).nativeElement
                .textContent;

            expect(actual).toBe('+1 Card');
        });

        it('with italic text should render it with "italic" class', () => {
            render("''(not in the supply)''");

            const actual = fixture.debugElement.query(By.css('span.italic')).nativeElement
                .textContent;

            expect(actual).toBe('(not in the supply)');
        });

        it('with coin symbol should render image of card symbol folder', () => {
            render('{{Cost|4}}');

            const actual: HTMLImageElement = fixture.debugElement.query(
                By.css('.symbol img'),
            ).nativeElement;

            expect(actual.getAttribute('src')).toBe(
                `${environment.entryPoint}/assets/card_symbols/Coin4.png`,
            );
            expect(actual.alt).toBe('$4');
        });

        it('with coin symbol has plus should render plus in front of image', () => {
            render('{{Costplus|1}}');

            const actual = fixture.debugElement.query(By.css('.symbol'));

            expect(actual.nativeElement.textContent).toBe('+');
            expect(actual.query(By.css('img')).nativeElement.getAttribute('src')).toBe(
                `${environment.entryPoint}/assets/card_symbols/Coin1.png`,
            );
        });

        it('with large symbol should render symbol with "large" class', () => {
            render('{{Cost|3|xl}}');

            const actual = fixture.debugElement.query(By.css('.symbol.large'));

            expect(actual).not.toBeNull();
        });

        it('with victory point symbol should render amount in front of image', () => {
            render('{{VP|2}}');

            const actual = fixture.debugElement.query(By.css('.symbol'));

            expect(actual.nativeElement.textContent).toBe('2');
            expect(actual.query(By.css('img')).nativeElement.alt).toBe('VP');
        });

        it('with debt symbol should render image with debt as alternative text', () => {
            render('{{Debt|8}}');

            const actual: HTMLImageElement = fixture.debugElement.query(
                By.css('.symbol img'),
            ).nativeElement;

            expect(actual.getAttribute('src')).toBe(
                `${environment.entryPoint}/assets/card_symbols/Debt8.png`,
            );
            expect(actual.alt).toBe('8 Debt');
        });

        it('with sun symbol should render image with sun as alternative text', () => {
            render('{{Sun}}');

            const actual: HTMLImageElement = fixture.debugElement.query(
                By.css('.symbol img'),
            ).nativeElement;

            expect(actual.getAttribute('src')).toBe(
                `${environment.entryPoint}/assets/card_symbols/Sun.png`,
            );
            expect(actual.alt).toBe('Sun');
        });

        it('with file should render image of card symbol folder', () => {
            render('[[File:Base_Cards_icon.png|x18px]]');

            const actual = fixture.debugElement
                .query(By.css('.symbol img'))
                .nativeElement.getAttribute('src');

            expect(actual).toBe(
                `${environment.entryPoint}/assets/card_symbols/Base_Cards_icon.png`,
            );
        });
    });
});
