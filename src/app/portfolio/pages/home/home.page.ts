import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { Title } from '@angular/platform-browser';
import { RouterLink } from '@angular/router';

import { ProjectCardComponent } from '@app/portfolio/components/project-card/project-card.component';
import { WorkshopCardComponent } from '@app/portfolio/components/workshop-card/workshop-card.component';
import { type BlogEntry_t, injectBlogEntries } from '@app/portfolio/blog-posts';
import { I18nService } from '@app/portfolio/i18n/i18n.service';

@Component({
  selector: 'nn-portfolio-home',
  imports: [RouterLink, ProjectCardComponent, WorkshopCardComponent],
  templateUrl: './home.page.html',
  styleUrl: './home.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortfolioHomePage implements OnInit {
  private readonly title = inject(Title);
  private readonly loadPosts = injectBlogEntries();
  readonly i18n = inject(I18nService);

  readonly data = this.i18n.data;
  readonly featured = computed(() =>
    this.data().PROJECTS.filter((p) => p.featured)
  );
  readonly awards = computed(() => this.data().AWARDS.slice(0, 4));
  readonly posts = signal<BlogEntry_t[]>([]);

  ngOnInit(): void {
    const { PROFILE } = this.data();
    this.title.setTitle(`${PROFILE.name} | ${PROFILE.title}`);
    this.loadPosts().then((posts) => this.posts.set(posts.slice(0, 3)));
  }
}
