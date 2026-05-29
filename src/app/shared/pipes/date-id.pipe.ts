import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'dateId',
  standalone: false
})
export class DateIdPipe implements PipeTransform {
  transform(value: string | Date): string {
    const date = typeof value === 'string' ? new Date(value) : value;
    if (!date || isNaN(date.getTime())) {
      return '';
    }
    return new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(date);
  }
}
