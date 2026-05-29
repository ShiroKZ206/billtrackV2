import { Component, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';
import { Bill } from '../models/bill.model';
import { BillService } from '../services/bill.service';
import { ToastController } from '@ionic/angular';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: false
})
export class HomePage implements OnInit, OnDestroy {
  todayLabel = '';
  stats = { unpaid: 0, paid: 0, overdue: 0 };
  totalAmount = 0;
  progress = 0;
  urgentBills: Bill[] = [];
  recentBills: Bill[] = [];
  notifications: Array<{ title: string; bill: Bill }> = [];
  showNotifications = false;
  private subscription?: Subscription;
  private notified = false;

  constructor(
    private billService: BillService, 
    private toastController: ToastController,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.todayLabel = this.formatDate(new Date());
    this.subscription = this.billService.bills$.subscribe((bills) => {
      this.stats = this.billService.getStats();
      this.totalAmount = this.billService.getTotalActiveAmount();
      this.progress = this.billService.getProgress();
      this.urgentBills = this.billService.getUrgentBills(bills);
      this.recentBills = this.billService.getRecentBills(bills);
      this.notifications = this.billService.getNotifications(bills);
      if (!this.notified && this.notifications.length > 0) {
        this.notified = true;
        this.showUrgentToast();
      }
    });
  }

  ngOnDestroy(): void {
    this.subscription?.unsubscribe();
  }

  openNotifications(): void {
    this.showNotifications = true;
  }

  closeNotifications(): void {
    this.showNotifications = false;
  }

  getNotificationLabel(bill: Bill): string {
    const item = this.notifications.find((notification) => notification.bill.id === bill.id);
    return item?.title ?? '';
  }

  goToBills(): void {
    this.router.navigate(['/bills']);
  }

  getBadgeColor(bill: Bill): string {
    if (bill.paid) {
      return 'success';
    }
    return new Date(bill.dueDate) < new Date() ? 'danger' : 'warning';
  }


  private formatDate(date: Date): string {
    return new Intl.DateTimeFormat('id-ID', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric'
    }).format(date);
  }

  private async showUrgentToast(): Promise<void> {
    const toast = await this.toastController.create({
      message: `Ada ${this.notifications.length} tagihan mendesak.`,
      duration: 2600,
      position: 'top',
      color: 'tertiary'
    });
    await toast.present();
  }
}
