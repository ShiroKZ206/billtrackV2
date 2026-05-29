import { Injectable } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { Bill } from '../models/bill.model';
import { jsPDF } from 'jspdf';
import autoTable from 'jspdf-autotable';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Platform } from '@ionic/angular';
import { Filesystem, Directory } from '@capacitor/filesystem';
import { FileOpener } from '@capacitor-community/file-opener';

const STORAGE_KEY = 'billtrack_bills';

@Injectable({
  providedIn: 'root'
})
export class BillService {
  private billsSubject = new BehaviorSubject<Bill[]>([]);
  bills$ = this.billsSubject.asObservable();

  constructor(private platform: Platform) {
    this.loadFromStorage();
    this.initNotifications();
  }

  private async initNotifications() {
    try {
      const permission = await LocalNotifications.checkPermissions();
      if (permission.display !== 'granted') {
        await LocalNotifications.requestPermissions();
      }
    } catch (e) {
      console.warn('Local notifications color not supported', e);
    }
  }

  private loadFromStorage(): void {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      const bills: Bill[] = stored ? JSON.parse(stored) : [];
      this.billsSubject.next(bills);
    } catch {
      this.billsSubject.next([]);
    }
  }

  private saveToStorage(bills: Bill[]): void {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bills));
    this.billsSubject.next(bills);
  }

  get bills(): Bill[] {
    return this.billsSubject.value;
  }

  getById(id: string): Bill | undefined {
    return this.bills.find((bill) => bill.id === id);
  }

  createBill(data: Partial<Bill>): void {
    const next: Bill = {
      id: crypto.randomUUID?.() ?? Math.random().toString(36).substring(2, 10),
      name: data.name?.trim() ?? 'Tagihan Baru',
      amount: Number(data.amount) || 0,
      dueDate: data.dueDate ?? new Date().toISOString(),
      category: data.category || 'Lainnya',
      recurring: data.recurring ?? false,
      note: data.note || '',
      paid: data.paid ?? false,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    const bills = [...this.bills, next];
    this.saveToStorage(bills);
    this.updateNotificationSchedule(next);
  }

  updateBill(updated: Bill): void {
    const bills = this.bills.map((bill) => (bill.id === updated.id ? { ...updated, updatedAt: new Date().toISOString() } : bill));
    this.saveToStorage(bills);
    this.updateNotificationSchedule(updated);
  }

  deleteBill(id: string): void {
    const bills = this.bills.filter((bill) => bill.id !== id);
    this.saveToStorage(bills);
    this.cancelNotification(id);
  }

  togglePaid(id: string): void {
    const bills = this.bills.map((bill) => {
      if (bill.id === id) {
        const updated = { ...bill, paid: !bill.paid, updatedAt: new Date().toISOString() };
        this.updateNotificationSchedule(updated);
        return updated;
      }
      return bill;
    });
    this.saveToStorage(bills);
  }

  private async updateNotificationSchedule(bill: Bill) {
    // Cancel any existing notification first
    await this.cancelNotification(bill.id);

    if (bill.paid) return;

    const dueDate = new Date(bill.dueDate);
    if (isNaN(dueDate.getTime())) return;

    // Schedule for 08:00 AM on the due date
    const scheduleDate = new Date(dueDate.getFullYear(), dueDate.getMonth(), dueDate.getDate(), 8, 0, 0);
    
    let timeToSchedule = scheduleDate.getTime();
    const now = Date.now();

    // If due date 8 AM is already passed...
    if (timeToSchedule <= now) {
      if (
        dueDate.getFullYear() === new Date().getFullYear() &&
        dueDate.getMonth() === new Date().getMonth() &&
        dueDate.getDate() === new Date().getDate()
      ) {
        // Due today, but past 8 AM. Schedule it 5 seconds from now so user can see it!
        timeToSchedule = now + 5000;
      } else {
        // Due date is in the past entirely
        return;
      }
    }

    try {
      await LocalNotifications.schedule({
        notifications: [
          {
            title: 'Pengingat Tagihan',
            body: `Tagihan ${bill.name} sebesar Rp ${new Intl.NumberFormat('id-ID').format(bill.amount)} jatuh tempo hari ini!`,
            id: this.stringToId(bill.id),
            schedule: { at: new Date(timeToSchedule) },
            sound: 'default',
            actionTypeId: '',
            extra: { billId: bill.id }
          }
        ]
      });
    } catch (e) {
      console.error('Failed to schedule notification', e);
    }
  }

  private async cancelNotification(id: string) {
    try {
      await LocalNotifications.cancel({
        notifications: [{ id: this.stringToId(id) }]
      });
    } catch (e) {}
  }

  private stringToId(str: string): number {
    let hash = 0;
    for (let i = 0; i < str.length; i++) {
      hash = str.charCodeAt(i) + ((hash << 5) - hash);
    }
    return Math.abs(hash);
  }

  getStats() {
    const unpaid = this.bills.filter((bill) => !bill.paid).length;
    const paid = this.bills.filter((bill) => bill.paid).length;
    const overdue = this.bills.filter((bill) => !bill.paid && new Date(bill.dueDate) < this.startOfDay(new Date())).length;
    return { unpaid, paid, overdue };
  }

  getTotalActiveAmount(): number {
    return this.bills.filter((bill) => !bill.paid).reduce((sum, bill) => sum + bill.amount, 0);
  }

  getProgress(): number {
    const total = this.bills.length;
    if (!total) {
      return 0;
    }
    return Math.round((this.bills.filter((bill) => bill.paid).length / total) * 100);
  }

  getUrgentBills(bills: Bill[] = this.bills): Bill[] {
    const now = this.startOfDay(new Date());
    return bills
      .filter((bill) => !bill.paid)
      .filter((bill) => {
        const dueDate = new Date(bill.dueDate);
        if (isNaN(dueDate.getTime())) return false;
        const due = this.startOfDay(dueDate);
        const diff = Math.round((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        return diff <= 3; // strictly 3 days as requested
      })
      .sort((a, b) => new Date(a.dueDate).getTime() - new Date(b.dueDate).getTime());
  }

  getRecentBills(bills: Bill[] = this.bills): Bill[] {
    return [...bills]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 5);
  }

  getNotifications(bills: Bill[] = this.bills) {
    const now = this.startOfDay(new Date());
    const items = bills
      .filter((bill) => !bill.paid)
      .map((bill) => {
        const dueDate = new Date(bill.dueDate);
        if (isNaN(dueDate.getTime())) return null;
        const due = this.startOfDay(dueDate);
        const diff = Math.round((due.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
        
        // Strictly only Today or 3 days ahead as requested
        if (diff < 0) return { title: 'Tagihan Terlambat!', bill };
        if (diff === 0) return { title: 'Bayar Hari Ini', bill };
        if (diff <= 3) return { title: `Jatuh Tempo ${diff} Hari Lagi`, bill };
        
        return null;
      })
      .filter(Boolean) as Array<{ title: string; bill: Bill }>;

    return items.sort((a, b) => new Date(a.bill.dueDate).getTime() - new Date(b.bill.dueDate).getTime());
  }

  async exportToPdf(): Promise<void> {
    const doc = new jsPDF({ unit: 'pt', format: 'a4' });
    
    // Header Logic
    const title = 'BillTrack - Laporan Tagihan';
    doc.setFontSize(22);
    doc.setTextColor(252, 163, 17); // Theme Orange
    doc.text(title, 40, 60);
    
    doc.setFontSize(10);
    doc.setTextColor(120, 120, 120);
    const dateFormatted = new Intl.DateTimeFormat('id-ID', { dateStyle: 'long', timeStyle: 'short' } as any).format(new Date());
    doc.text(`Dicetak pada: ${dateFormatted}`, 40, 80);

    const tableColumn = ['Nama Tagihan', 'Kategori', 'Jumlah', 'Jatuh Tempo', 'Status'];
    const tableRows = this.bills.map((bill) => {
      const status = bill.paid ? 'Lunas' : new Date(bill.dueDate) < this.startOfDay(new Date()) ? 'Terlambat' : 'Belum Bayar';
      return [
        bill.name,
        bill.category,
        new Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 }).format(bill.amount),
        new Intl.DateTimeFormat('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }).format(new Date(bill.dueDate)),
        status
      ];
    });

    autoTable(doc, {
      head: [tableColumn],
      body: tableRows,
      startY: 110,
      theme: 'grid',
      headStyles: {
        fillColor: [252, 163, 17], // Theme Orange
        textColor: 255,
        fontSize: 11,
        fontStyle: 'bold',
        halign: 'center'
      },
      columnStyles: {
        2: { halign: 'right' }, // Amount
        3: { halign: 'center' }, // Due Date
        4: { halign: 'center' }  // Status
      },
      alternateRowStyles: {
        fillColor: [250, 250, 250]
      },
      styles: {
        font: 'helvetica',
        fontSize: 10,
        cellPadding: 8
      },
      didParseCell: (data) => {
        if (data.section === 'body' && data.column.index === 4) {
          const val = data.cell.raw;
          if (val === 'Terlambat') data.cell.styles.textColor = [220, 53, 69];
          if (val === 'Lunas') data.cell.styles.textColor = [40, 167, 69];
          if (val === 'Belum Bayar') data.cell.styles.textColor = [252, 163, 17];
        }
      }
    });

    const fileName = `BillTrack_Laporan_${new Date().getTime()}.pdf`;

    if (this.platform.is('android')) {
      try {
        const pdfBase64 = doc.output('datauristring').split(',')[1];
        const savedFile = await Filesystem.writeFile({
          path: fileName,
          data: pdfBase64,
          directory: Directory.Cache
        });

        await FileOpener.open({
          filePath: savedFile.uri,
          contentType: 'application/pdf'
        });
      } catch (e) {
        console.error('Failed to export/open PDF on Android', e);
      }
    } else {
      doc.save(fileName);
    }
  }

  private startOfDay(date: Date): Date {
    return new Date(date.getFullYear(), date.getMonth(), date.getDate());
  }
}
