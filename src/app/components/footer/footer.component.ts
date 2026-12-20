import { Component } from "@angular/core";

@Component({
  selector: "nn-footer",
  imports: [],
  templateUrl: "./footer.component.html",
  styleUrl: "./footer.component.scss",
})
export class FooterComponent {
  year: number = new Date().getFullYear();
}
