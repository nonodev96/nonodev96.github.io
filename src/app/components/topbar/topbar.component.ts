import { Component, ChangeDetectionStrategy } from "@angular/core";

import { ButtonModule } from "@openng/optimus-ui/button";
import { BreadcrumbComponent } from "@app/components/breadcrumb/breadcrumb.component";
import { MenuComponent } from "@app/components/menu/menu.component";
import { SidebarComponent } from "@app/components/sidebar/sidebar.component";

@Component({
  selector: "nn-topbar",
  imports: [ButtonModule, BreadcrumbComponent, MenuComponent, SidebarComponent],
  templateUrl: "./topbar.component.html",
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: "./topbar.component.scss",
})
export class TopbarComponent {}
