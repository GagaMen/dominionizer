import { environment } from 'src/environments/environment';

/** Returns the url of a file in the generated card symbol folder. */
export function cardSymbolUrl(file: string): string {
    return `${environment.entryPoint}/assets/card_symbols/${file}`;
}
