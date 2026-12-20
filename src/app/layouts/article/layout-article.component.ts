import { Component, ChangeDetectionStrategy } from "@angular/core";

import { RouterOutlet } from "@angular/router";
import { ToastModule } from "@openng/optimus-ui/toast";
import { ConfigComponent } from "@app/components/config/config.component";
import { FooterComponent } from "@app/components/footer/footer.component";
import { TopbarComponent } from "@app/components/topbar/topbar.component";
import { BreadcrumbComponent } from "@app/components/breadcrumb/breadcrumb.component";
import { HeaderComponent } from "@app/components/header/header.component";

@Component({
  selector: "nn-article",
  imports: [
    RouterOutlet,
    BreadcrumbComponent,
    ToastModule,
    ConfigComponent,
    FooterComponent,
    TopbarComponent,
    HeaderComponent,
  ],
  templateUrl: "./layout-article.component.html",
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: "./layout-article.component.scss",
})
export class LayoutArticleComponent {}
