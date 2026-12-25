import { Injectable, inject } from '@angular/core';
import { LocationStrategy } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';

@Injectable({ providedIn: 'root' })
export class AnchorService {
  private locationStrategy = inject(LocationStrategy);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  normalizeExternalUrl(url: string): string {
    if (this.isExternalUrl(url) || this.isFile(url)) {
      return url;
    }
    const urlTree = this.getUrlTree(url);
    const serializedUrl = this.router.serializeUrl(urlTree);
    return this.locationStrategy.prepareExternalUrl(serializedUrl);
  }

  private getUrlTree(url: string) {
    const urlPath =
      this.stripFragment(url) || this.stripFragment(this.router.url);
    const urlFragment = this.router.parseUrl(url).fragment || undefined;
    return this.router.createUrlTree([urlPath], {
      relativeTo: this.route,
      fragment: urlFragment
    });
  }

  private isExternalUrl(url: string): boolean {
    return /^(?!http(s?):\/\/).+$/.exec(url) == null;
  }

  /** Un archivo (/rss.xml, /assets/x.png) no es una página: no lleva barra final. */
  private isFile(url: string): boolean {
    return /^\/[^?#]*\.\w+(?:[?#]|$)/.test(url);
  }

  private stripFragment(url: string): string {
    const template = /[^#]*/.exec(url);
    if (template) return template[0];
    return '';
  }
}
