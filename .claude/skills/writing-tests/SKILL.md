---
name: writing-tests
description: Test conventions of this repo - AAA layout, the `should` title schema, DataFixture, component stubs and signal assertions. Use when writing or changing a spec file, in the app or in tools/wiki-bot.
---

# Writing tests

Every change ships with tests. The conventions below are already followed across all 44 spec files -
match them instead of introducing a second style.

## Layout

Arrange, act and assert, separated by one blank line each. The act result is called `actual`, the
value it is compared against `expected`.

```ts
it('should return expansion', () => {
    const cargoEdition: CargoEdition = {
        PageId: '206',
        Expansion: 'Promo',
        Edition: '1',
        Icon: 'Promo_icon.png',
    };
    const expected: Edition = {
        id: '206-1',
        expansion: 'Promo',
        edition: '1',
        icon: 'Promo_icon.png',
    };

    const actual = editionBuilder.build(cargoEdition);

    expect(actual).toEqual(expected);
});
```

Reference specs: `src/app/services/set.service.spec.ts` for a service,
`src/app/components/card-list/card-list.component.spec.ts` for a component,
`tools/wiki-bot/src/wiki-bot/builder/edition-builder.spec.ts` for the wiki bot.

## Naming

`describe` blocks nest twice: the outer one names the class under test, the inner one the member
under test - or `template` for assertions against rendered DOM.

Every `it` title starts with `should` and states the expectation. When several cases differ by their
precondition, put it in front: `with <precondition> should <expectation>`.

```txt
should return expansion
with spaces in icon should replace them by underscores
with grouping option is "without" should render "Without" menu item with "check" icon
```

The precondition always leads. A title that starts with `should` can still hide one in its tail -
`given`, `initially`, `only if`, or a `with` that describes the input rather than the result give it
away. Move it to the front, or phrase the expectation without it:

```txt
should return url of given file             -> with file name should return its url
should render bold text with "bold" class   -> with bold text should render it with "bold" class
should return "loading" initially           -> with image not loaded yet should return "loading"
should read stored option only if it is valid -> should validate stored option before reading it
```

## Test data in the app

Build models with `DataFixture` (`src/testing/data-fixture.ts`) rather than by hand. Every factory
takes a partial override, and the `create<Model>s` variants take an amount:

```ts
const card = dataFixture.createCard({ cost: 5 });
const editions = dataFixture.createEditions(2);
```

When a model has no factory yet, add one to `DataFixture` instead of assembling the object in the
spec.

## Doubles

Vitest is the runner in both workspaces, its API is global: `describe`, `it`, `expect` and `vi` need
no import.

In the app, provide an object of `vi.fn()` mocks through the TestBed and read it back with
`injectSpy` from `src/testing/spy-obj`, which types it as `SpyObj<T>`:

```ts
let shuffleServiceSpy: SpyObj<ShuffleService>;
// in configureTestingModule
{ provide: ShuffleService, useValue: { shuffleSingleCard: vi.fn() } }
// after it
shuffleServiceSpy = injectSpy(ShuffleService);
shuffleServiceSpy.shuffleSingleCard.mockReturnValue(undefined);
```

`vi.spyOn(object, 'method')` calls the original unless it gets a return value. Spies are restored
after every test.

A stub that answers depending on its arguments uses `vitest-when`. Set a fallback with
`mockReturnValue` before it, not after:

```ts
when(cardServiceSpy.findByCardType).calledWith(CardTypeId.Event).thenReturn(events);
```

## Component tests

Import the component under test in `TestBed.configureTestingModule({ imports: [...] })` and replace
its children with the stubs from `src/testing/components/` via `overrideComponent`:

```ts
.overrideComponent(CardListComponent, {
    remove: { imports: [CardComponent] },
    add: { imports: [CardStubComponent] },
});
```

Assertions against rendered DOM live in `describe('template')` and query through
`By.directive(...)`.

The specs run in jsdom, not in a browser. It has no layout: read `textContent` instead of
`innerText`, and assign a `vi.fn()` to methods such as `scrollIntoView` before the code under test
calls them.

Set an input through the component ref and read the input of a stub by calling it:

```ts
fixture.componentRef.setInput('cardList', cards);

expect(cardListStub.cardList()).toBe(cards);
```

The components use on push change detection, so `fixture.detectChanges()` only re-renders a
component that was marked dirty. A spy installed on a component method after the first render is
therefore never read. Bring the component into the state instead - set an input, change a signal or
act through a harness - and call `fixture.detectChanges()` afterwards:

```ts
component.formGroup.markAllAsTouched();
fixture.detectChanges();

const actual = fixture.debugElement.query(By.css('.error-message'));
```

## Signals

Read a signal in the act step and assert on the value:

```ts
const expected = SetService.defaultSet;

const actual = setService.set();

expect(actual).toEqual(expected);
```

A spied service keeps its signals as signals. Assign a real one instead of spying on it:

```ts
configurationServiceSpy.configuration = signal(dataFixture.createConfiguration());
```

Only `InstallService` still returns observables. Stub their source with `of(...)` and subscribe in
the act step.

## Several cases of the same shape

Write the cases out. Reach for a loop only when it saves several tests, and pass a named object
instead of a positional tuple, so the call site reads without scrolling back to the array:

```ts
// good, when it really saves tests
[{ triggeringCardTypeId: CardTypeId.Liaison, dependentCardTypeId: CardTypeId.Ally }].forEach(...)
```

Duplication in tests is cheaper than indirection the reader has to resolve.

## Runners

The app runs vitest through the Angular `unit-test` builder: `npm run test:ci`. The plain `npm test`
script watches and never returns.

The wiki bot is a separate workspace with its own vitest config: `npm run test:ci -w tools/wiki-bot`.
It has no TestBed and no `DataFixture` - build the cargo fixtures as literals in the spec, and create
doubles with `createSpyObj` from `tools/wiki-bot/src/testing/spy-obj`:

```ts
wikiClientSpy = createSpyObj<WikiClient>({ fetchImage: vi.fn() });
```

Everything else above applies unchanged.
