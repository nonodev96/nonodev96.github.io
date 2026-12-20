import { Component, ChangeDetectionStrategy } from "@angular/core";

import { MenuComponent } from "@app/components/menu/menu.component";
import { DrawerModule } from "@openng/optimus-ui/drawer";
import { ButtonModule } from "@openng/optimus-ui/button";

@Component({
  selector: "nn-sidebar",
  imports: [MenuComponent, DrawerModule, ButtonModule],
  templateUrl: "./sidebar.component.html",
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: "./sidebar.component.scss",
})
export class SidebarComponent {
  sidebarVisible = false;
}
