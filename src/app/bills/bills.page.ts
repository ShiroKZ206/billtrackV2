import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController, ToastController, ActionSheetController } from '@ionic/angular';
import { Bill } from '../models/bill.model';
import { BillService } from '../services/bill.service';

@Component({
  selector: 'app-bills',
  templateUrl: './bills.page.html',
  styleUrls: ['./bills.page.scss'],
  standalone: false
})
export class BillsPage implements OnInit {
  searchQuery = '';
  filter = 'all';
  sortMode = 'date_asc'; // Default: terdekat
  bills: Bill[] = [];
  filteredBills: Bill[] = [];

  constructor(
    private billService: BillService,
    private router: Router,
    private alertController: AlertController,
    private toastController: ToastController,
    private actionSheetController: ActionSheetController
  ) {}

  ngOnInit(): void {
    this.billService.bills$.subscribe((bills) => {
      this.bills = bills;
      this.applyFilters();
    });
  }

  applyFilters(): void {
    const query = this.searchQuery.toLowerCase();
    
    // 1. Filtering
    let results = this.bills.filter((bill) => {
      const matchesSearch = bill.name.toLowerCase().includes(query);
      const matchesFilter =
        this.filter === 'all' ||
        (this.filter === 'unpaid' && !bill.paid && new Date(bill.dueDate) >= this.startOfDay(new Date())) ||
        (this.filter === 'paid' && bill.paid) ||
        (this.filter === 'overdue' && !bill.paid && new Date(bill.dueDate) < this.startOfDay(new Date()));
      return matchesSearch && matchesFilter;
    });

    // 2. Sorting
    results.sort((a, b) => {
      switch (this.sortMode) {
        case 'date_asc': // Terdekat
          return new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime();
        case 'date_desc': // Terjauh
          return new Date(b.dueDate).getTime() - new Date(a.dueDate).getTime();
        case 'amount_asc': // Terkecil
          return a.amount - b.amount;
        case 'amount_desc': // Terbesar
          return b.amount - a.amount;
        case 'name_asc': // Nama A-Z
          return a.name.localeCompare(b.name);
        default:
          return 0;
      }
    });

    this.filteredBills = results;
  }

  async openSortMenu(): Promise<void> {
    const actionSheet = await this.actionSheetController.create({
      header: 'Urutkan Berdasarkan',
      cssClass: 'premium-action-sheet',
      buttons: [
        {
          text: 'Tanggal (Terdekat)',
          icon: 'calendar-outline',
          handler: () => { this.sortMode = 'date_asc'; this.applyFilters(); }
        },
        {
          text: 'Tanggal (Terjauh)',
          icon: 'calendar-number-outline',
          handler: () => { this.sortMode = 'date_desc'; this.applyFilters(); }
        },
        {
          text: 'Nominal (Terkecil)',
          icon: 'trending-down-outline',
          handler: () => { this.sortMode = 'amount_asc'; this.applyFilters(); }
        },
        {
          text: 'Nominal (Terbesar)',
          icon: 'trending-up-outline',
          handler: () => { this.sortMode = 'amount_desc'; this.applyFilters(); }
        },
        {
          text: 'Nama (A - Z)',
          icon: 'text-outline',
          handler: () => { this.sortMode = 'name_asc'; this.applyFilters(); }
        },
        {
          text: 'Batal',
          icon: 'close',
          role: 'cancel'
        }
      ]
    });
    await actionSheet.present();
  }

  getStatus(bill: Bill): string {
    if (bill.paid) {
      return 'Lunas';
    }
    return new Date(bill.dueDate) < this.startOfDay(new Date()) ? 'Terlambat' : 'Belum Bayar';
  }

  getStatusColor(bill: Bill): string {
    if (bill.paid) {
      return 'success';
    }
    return new Date(bill.dueDate) < this.startOfDay(new Date()) ? 'danger' : 'warning';
  }

  async confirmDelete(bill: Bill): Promise<void> {
    const alert = await this.alertController.create({
      header: 'Hapus Tagihan',
      message: `Yakin ingin menghapus tagihan <strong>${bill.name}</strong>?`,
      buttons: [
        { text: 'Batal', role: 'cancel' },
        {
          text: 'Hapus',
          role: 'destructive',
          handler: () => {
            this.billService.deleteBill(bill.id);
            this.showToast('Tagihan berhasil dihapus.');
          }
        }
      ]
    });
    await alert.present();
  }

  markPaid(bill: Bill): void {
    this.billService.togglePaid(bill.id);
    this.showToast(bill.paid ? 'Status pembayaran dibatalkan.' : 'Tagihan ditandai lunas.');
  }

  goToEdit(bill: Bill): void {
    this.router.navigate(['/add'], { queryParams: { id: bill.id } });
  }

  goToAdd(): void {
    this.router.navigate(['/add']);
  }

  exportPdf(): void {
    this.billService.exportToPdf();
  }

  private startOfDay(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }

  private async showToast(message: string): Promise<void> {
    const toast = await this.toastController.create({
      message,
      duration: 2000,
      color: 'medium',
      position: 'bottom'
    });
    await toast.present();
  }
}
