import { NgModule } from '@angular/core';
import { SharedModule } from '../shared/shared.module';
import { BillFormPage } from './bill-form.page';
import { BillFormPageRoutingModule } from './bill-form-routing.module';

@NgModule({
  imports: [SharedModule, BillFormPageRoutingModule],
  declarations: [BillFormPage]
})
export class BillFormPageModule {}
