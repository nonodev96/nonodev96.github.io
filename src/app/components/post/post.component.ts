import { Component, Input, ChangeDetectionStrategy } from "@angular/core";

import { ButtonModule } from "@openng/optimus-ui/button";
import { ChipModule } from "@openng/optimus-ui/chip";
import { AvatarGroupModule } from "@openng/optimus-ui/avatargroup";
import { AvatarModule } from "@openng/optimus-ui/avatar";
import { TooltipModule } from "@openng/optimus-ui/tooltip";
import { TagModule } from "@openng/optimus-ui/tag";
import { MarkdownComponent } from "ngx-markdown";
import type {
  PostAuthor_t,
  PostAuthors_t,
  PostChips_t,
} from "@app/models/Posts";

@Component({
  selector: "nn-post",
  imports: [
    MarkdownComponent,
    ButtonModule,
    ChipModule,
    AvatarGroupModule,
    AvatarModule,
    TooltipModule,
    TagModule,
  ],
  templateUrl: "./post.component.html",
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrl: "./post.component.scss",
})
export class PostComponent {
  date = new Date().toLocaleString();

  @Input({ required: true })
  title = "How To Get Started Tutorial";

  @Input({ required: true })
  cover = "assets/development/cover.png";

  @Input({ required: true })
  chips: PostChips_t = [
    { id: 0, label: "2023-12-04", icon: "pi pi-calendar" },
    { id: 1, label: "15 min", icon: "pi pi-clock" },
  ];

  @Input({ required: true })
  authors: PostAuthors_t = [
    {
      id: 0,
      name: "nonodev96",
      image: "/assets/development/avatar.png",
    },
  ];

  @Input({ required: true })
  keywords: string[] = [];

  @Input({ required: true })
  categories: string[] = [];

  @Input({ required: true })
  summary = "Sodales massa, morbi convallis";

  @Input({ required: true })
  content = "";

  components = {
    custom: class CustomComponent {},
  };

  @Input({ required: false })
  katexOptions: MarkdownComponent["katexOptions"] = {
    displayMode: true,
    strict: "warn",
    throwOnError: false,
    nonStandard: true,
  };

  onCopyToClipboard() {}

  openTwitter(author: PostAuthor_t) {
    window.open(`https://twitter.com/${author.name}`, "_blank");
  }
}
