import { Component, inject, ChangeDetectionStrategy } from "@angular/core";

import { filter, tap } from "rxjs";
import { ButtonModule } from "@openng/optimus-ui/button";
import { SelectModule } from "@openng/optimus-ui/select";
import { DrawerModule } from "@openng/optimus-ui/drawer";
import type { SelectFilterOptions } from "@openng/optimus-ui/types/select";
import { NavigationError, Router, RouterLink } from "@angular/router";
import { MessageService } from "@openng/optimus-ui/api";
import { InputGroupModule } from "@openng/optimus-ui/inputgroup";
import { InputGroupAddonModule } from "@openng/optimus-ui/inputgroupaddon";

import {
  ConfigService,
  DEFAULT_THEME,
  THEMES,
  type Theme_t,
} from "@app/services/config/config.service";
import { MenuComponent } from "@app/components/menu/menu.component";
import { FormsModule } from "@angular/forms";
@Component({
  selector: "nn-config",
  imports: [
    ButtonModule,
    MenuComponent,
    DrawerModule,
    RouterLink,
    FormsModule,
    SelectModule,
    InputGroupModule,
    InputGroupAddonModule,
  ],
  templateUrl: "./config.component.html",
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: "./config.component.scss",
})
export class ConfigComponent {
  private router = inject(Router);
  private messageService = inject(MessageService);
  public configService = inject(ConfigService);

  themes: Theme_t[] = THEMES;
  filterValue = "";
  selectedTheme: Theme_t | null = this.configService.theme;

  constructor() {
    this.router.events.pipe(
      filter((event) => event instanceof NavigationError),
      tap((_event) => {
        console.log("error", { _event });
      }),
    );
  }

  goTo(link: string | string[]) {
    // biome-ignore lint/suspicious/noExplicitAny: <explanation>
    this.router
      .navigate(link as any[])
      .then(() => {
        this.configService.sidebarConfigVisible = false;
      })
      .catch(() => {
        if (link)
          this.messageService.add({
            severity: "error",
            summary: "Page not found",
            detail: `Error, page ${link} not found`,
          });
        this.router.navigate(["/error404"]);
      })
      .finally(() => {});
  }

  close() {
    this.configService.sidebarConfigVisible = false;
  }

  resetFunction(options: SelectFilterOptions) {
    if (options.reset) {
      options.reset();
    }
    this.filterValue = "";
  }

  customFilterFunction(event: KeyboardEvent, options: SelectFilterOptions) {
    if (options.filter) {
      options.filter(event);
    }
  }

  onChangeSelectedTheme(theme: Theme_t | null) {
    this.configService.setTheme(theme ?? DEFAULT_THEME);
  }
}
