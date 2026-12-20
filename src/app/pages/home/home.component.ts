import { Component, ChangeDetectionStrategy } from "@angular/core";

import { RouterModule } from "@angular/router";

@Component({
  selector: "nn-home",
  imports: [RouterModule],
  templateUrl: "./home.component.html",
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: "./home.component.scss",
})
export class HomeComponent {}
