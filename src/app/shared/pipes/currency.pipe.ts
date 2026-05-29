import { Pipe, PipeTransform } from '@angular/core';

@Pipe({
  name: 'rupiah',
  standalone: false
})
export class CurrencyPipe implements PipeTransform {
  transform(value: number | string): string {
    const amount = typeof value === 'string' ? Number(value) : value;
    if (isNaN(amount)) {
      return 'Rp0';
    }
    return new Intl.NumberFormat('id-ID', {
      style: 'currency',
      currency: 'IDR',
      maximumFractionDigits: 0
    }).format(amount);
  }
}
