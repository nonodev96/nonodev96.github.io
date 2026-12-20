import { ChangeDetectionStrategy, Component } from "@angular/core";

@Component({
  selector: "nn-clipboard-button",
  templateUrl: "./clipboard-button.component.html",
  styleUrl: "./clipboard-button.component.scss",
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [],
})
export class ClipboardButtonComponent {
  onCopyToClipboard() {
    console.log("copy");
  }
}
