import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  inject,
  PLATFORM_ID
} from '@angular/core';
import { canCopy, loadPrism } from '@shared/prism/load-prism';
import { MarkdownComponent } from 'ngx-markdown';

/**
 * El MarkdownComponent de ngx-markdown, que en la primera carga aprovecha el HTML
 * pre-renderizado: solo le añade los botones de copiar y el color del código.
 * El original lo borra y lo genera otra vez, y con un artículo de fórmulas eso
 * bloquea un móvil más de un segundo.
 */
@Component({
  selector: 'nn-article-markdown',
  template: '<ng-content />',
  changeDetection: ChangeDetectionStrategy.OnPush
})
export class ArticleMarkdownComponent extends MarkdownComponent {
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private rendered = false;

  override async render(markdown: string, decodeHtml = false): Promise<void> {
    const element = this.element.nativeElement;
    // Los emojis no van en el HTML: los pone el navegador al generar el texto.
    const reuse =
      this.isBrowser &&
      !this.rendered &&
      !this.emoji &&
      element.childElementCount > 0;
    this.rendered = true;
    if (this.isBrowser) {
      await loadPrism();
      this.clipboard &&= canCopy();
    }
    if (!reuse) return super.render(markdown, decodeHtml);
    this.markdownService.render(
      element,
      { clipboard: this.clipboard },
      this.viewContainerRef
    );
    this.ready.emit();
  }
}
