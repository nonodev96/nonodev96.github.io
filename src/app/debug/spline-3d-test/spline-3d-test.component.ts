import {
  Component,
  CUSTOM_ELEMENTS_SCHEMA,
  ChangeDetectionStrategy,
} from "@angular/core";

@Component({
  selector: "nn-spline-3d-test",
  imports: [],
  templateUrl: "./spline-3d-test.component.html",
  styleUrl: "./spline-3d-test.component.scss",
  changeDetection: ChangeDetectionStrategy.Eager,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class Spline3dTestComponent {}
