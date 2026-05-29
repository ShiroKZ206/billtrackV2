import { Component } from '@angular/core';
import { Platform, ToastController, NavController } from '@ionic/angular';
import { App } from '@capacitor/app';
import { Router } from '@angular/router';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
})
export class AppComponent {
  private lastTimeBackPress = 0;
  private timePeriodToExit = 2000;

  constructor(
    private platform: Platform,
    private toastController: ToastController,
    private router: Router,
    private navCtrl: NavController
  ) {
    this.initializeApp();
  }

  initializeApp() {
    this.platform.ready().then(() => {
      this.setupBackButtonBehavior();
    });
  }

  private setupBackButtonBehavior() {
    // Priority 10 agar dieksekusi lebih dulu
    this.platform.backButton.subscribeWithPriority(10, (processNextHandler) => {
      const currentUrl = this.router.url;

      // Pisahkan query parameter agar pengecekan path lebih akurat
      const basePath = currentUrl.split('?')[0];

      // Cek apakah user berada di halaman utama (home / dashboard)
      const isHome = basePath === '/home' || basePath === '/dashboard' || basePath === '/';

      if (isHome) {
        const currentTime = new Date().getTime();

        if (currentTime - this.lastTimeBackPress < this.timePeriodToExit) {
          // Jika ditekan dua kali dalam 2 detik, keluar dari aplikasi
          App.exitApp();
        } else {
          // Update waktu dan tampilkan toast
          this.lastTimeBackPress = currentTime;
          this.showExitToast();
        }
      } else {
        // Jika bukan di halaman utama, ikuti handler bawaan dari router Ionic (navigation back)
        if (processNextHandler) {
          processNextHandler();
        } else {
          this.navCtrl.back();
        }
      }
    });
  }

  private async showExitToast() {
    const toast = await this.toastController.create({
      message: 'Tekan sekali lagi untuk keluar',
      duration: 2000,
      position: 'bottom',
      color: 'dark'
    });
    await toast.present();
  }
}
