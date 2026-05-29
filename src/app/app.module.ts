import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { RouteReuseStrategy } from '@angular/router';

import { IonicModule, IonicRouteStrategy, createAnimation } from '@ionic/angular';

import { AppComponent } from './app.component';
import { AppRoutingModule } from './app-routing.module';

const customTransition = (baseEl: HTMLElement, opts?: any) => {
  const animRoot = createAnimation('custom-transition')
    .duration(350)
    .easing('cubic-bezier(0.3, 1, 0.4, 1)');

  const enteringApp = createAnimation('entering-app')
    .addElement(opts.enteringEl)
    .fromTo('opacity', '0.01', '1')
    .fromTo('transform', 'scale(0.98)', 'scale(1)');

  const leavingApp = createAnimation('leaving-app')
    .addElement(opts.leavingEl)
    .fromTo('opacity', '1', '0');

  return animRoot.addAnimation([enteringApp, leavingApp]);
};

@NgModule({
  declarations: [AppComponent],
  imports: [
    BrowserModule, 
    IonicModule.forRoot({
      navAnimation: customTransition,
      mode: 'md' // Consistent experience across Android/iOS
    }), 
    AppRoutingModule
  ],
  providers: [{ provide: RouteReuseStrategy, useClass: IonicRouteStrategy }],
  bootstrap: [AppComponent],
})
export class AppModule {}
