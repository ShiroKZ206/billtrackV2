import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { IonicModule } from '@ionic/angular';
import { CurrencyPipe } from './pipes/currency.pipe';
import { DateIdPipe } from './pipes/date-id.pipe';

@NgModule({
  declarations: [CurrencyPipe, DateIdPipe],
  imports: [CommonModule, FormsModule, IonicModule],
  exports: [CommonModule, FormsModule, IonicModule, CurrencyPipe, DateIdPipe]
})
export class SharedModule {}
