import { Component, ChangeDetectionStrategy } from "@angular/core";

@Component({
  selector: "nn-footer",
  imports: [],
  templateUrl: "./footer.component.html",
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: "./footer.component.scss",
})
export class FooterComponent {
  year: number = new Date().getFullYear();
}
