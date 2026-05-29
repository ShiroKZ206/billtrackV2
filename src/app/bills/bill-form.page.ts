import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Bill } from '../models/bill.model';
import { BillService } from '../services/bill.service';
import { ToastController } from '@ionic/angular';

@Component({
  selector: 'app-bill-form',
  templateUrl: './bill-form.page.html',
  styleUrls: ['./bill-form.page.scss'],
  standalone: false
})
export class BillFormPage implements OnInit {
  bill: Bill = {
    id: '',
    name: '',
    amount: 0,
    dueDate: new Date().toISOString().slice(0, 10),
    category: 'Listrik',
    recurring: false,
    note: '',
    paid: false,
    createdAt: '',
    updatedAt: ''
  };
  isEdit = false;

  categories = ['Listrik', 'Air', 'Internet', 'Gas', 'Sewa', 'Lainnya'];

  constructor(
    private route: ActivatedRoute,
    private billService: BillService,
    private router: Router,
    private toastController: ToastController
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe((params) => {
      const id = params['id'];
      if (id) {
        const existing = this.billService.getById(id);
        if (existing) {
          this.bill = { ...existing };
          this.isEdit = true;
        }
      }
    });
  }

  async saveBill(): Promise<void> {
    if (!this.bill.name.trim() || !this.bill.amount || !this.bill.dueDate) {
      const toast = await this.toastController.create({
        message: 'Isi semua kolom penting terlebih dahulu.',
        duration: 2000,
        color: 'danger'
      });
      await toast.present();
      return;
    }

    if (this.isEdit) {
      this.billService.updateBill(this.bill);
      await this.showToast('Tagihan berhasil diperbarui.');
    } else {
      this.billService.createBill(this.bill);
      await this.showToast('Tagihan baru berhasil ditambahkan.');
    }
    this.router.navigate(['/bills']);
  }

  cancel(): void {
    this.router.navigate(['/bills']);
  }

  private async showToast(message: string): Promise<void> {
    const toast = await this.toastController.create({
      message,
      duration: 2000,
      color: 'success'
    });
    await toast.present();
  }
}
