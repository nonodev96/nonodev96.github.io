import {
  ChangeDetectionStrategy,
  Component,
  type OnInit,
  computed,
  inject,
  signal
} from '@angular/core';
import { RouterLink } from '@angular/router';

import { ProjectCardComponent } from '@app/portfolio/components/project-card/project-card.component';
import { WorkshopCardComponent } from '@app/portfolio/components/workshop-card/workshop-card.component';
import { type BlogEntry_t, injectBlogEntries } from '@app/portfolio/blog-posts';
import { I18nService } from '@app/portfolio/i18n/i18n.service';
import { CV_SECTIONS } from '@app/portfolio/i18n/lang';
import { SeoService } from '@app/services/seo/seo.service';

@Component({
  selector: 'nn-portfolio-home',
  imports: [RouterLink, ProjectCardComponent, WorkshopCardComponent],
  templateUrl: './home.page.html',
  styleUrl: './home.page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class PortfolioHomePage implements OnInit {
  private readonly seo = inject(SeoService);
  private readonly loadPosts = injectBlogEntries();
  readonly i18n = inject(I18nService);

  readonly data = this.i18n.data;
  readonly featured = computed(() =>
    this.data().PROJECTS.filter((p) => p.featured)
  );
  readonly awards = computed(() => this.data().AWARDS.slice(0, 4));
  readonly awardsAnchor = computed(() => CV_SECTIONS[this.i18n.lang()].awards);
  readonly posts = signal<BlogEntry_t[]>([]);

  ngOnInit(): void {
    const { PROFILE } = this.data();
    this.seo.set({
      title: `${PROFILE.name} | ${PROFILE.title}`,
      description: this.i18n.t().home.description,
      path: this.i18n.path('home'),
      home: true
    });
    this.loadPosts((posts) => this.posts.set(posts.slice(0, 3)));
  }
}
