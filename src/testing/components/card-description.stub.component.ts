import { Component, input } from '@angular/core';

@Component({
    selector: 'app-card-description',
    standalone: true,
    template: '',
})
export class CardDescriptionStubComponent {
    readonly description = input<string>('');
}
