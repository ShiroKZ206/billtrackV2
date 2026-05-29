import { NgModule } from '@angular/core';
import { SharedModule } from '../shared/shared.module';
import { BillsPage } from './bills.page';
import { BillsPageRoutingModule } from './bills-routing.module';

@NgModule({
  imports: [SharedModule, BillsPageRoutingModule],
  declarations: [BillsPage]
})
export class BillsPageModule {}
