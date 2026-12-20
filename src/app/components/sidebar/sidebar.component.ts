import { Component, ChangeDetectionStrategy } from "@angular/core";

import { MenuComponent } from "@app/components/menu/menu.component";
import { SidebarModule } from "primeng/sidebar";
import { ButtonModule } from "primeng/button";

@Component({
  selector: "nn-sidebar",
  imports: [MenuComponent, SidebarModule, ButtonModule],
  templateUrl: "./sidebar.component.html",
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: "./sidebar.component.scss",
})
export class SidebarComponent {
  sidebarVisible = false;
}
