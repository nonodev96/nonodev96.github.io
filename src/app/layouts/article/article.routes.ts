import type { Data, Routes } from '@angular/router';
import { initializeApp, provideFirebaseApp } from '@angular/fire/app';
import { getFirestore, provideFirestore } from '@angular/fire/firestore';

import { LayoutArticleComponent } from '@app/layouts/article/layout-article.component';
import { FirestorePostsService } from '@app/services/blog/firestore-posts.service';
import { PostResolverService } from '@app/shared/resolver/post-resolver.service';

/**
 * Sección antigua de artículos (/article). Es la única que usa Firestore, así
 * que Firebase se configura aquí y no entra en el bundle inicial.
 */
export const ARTICLE_ROUTES: Routes = [
  {
    path: '',
    component: LayoutArticleComponent,
    data: { breadcrumb: 'Articles' },
    providers: [
      provideFirebaseApp(() =>
        initializeApp({
          projectId: 'nonodev96-c612b',
          appId: '1:174307120114:web:c62516012c612a127ed16b',
          databaseURL: 'https://nonodev96-c612b.firebaseio.com',
          storageBucket: 'nonodev96-c612b.appspot.com',
          apiKey: 'AIzaSyCyD3tdXxx7QF-avPSb5Hil_-BuYjCmDlY',
          authDomain: 'nonodev96-c612b.firebaseapp.com',
          messagingSenderId: '174307120114',
          measurementId: 'G-G1EKEHJB4S'
        })
      ),
      provideFirestore(() => getFirestore()),
      FirestorePostsService
    ],
    children: [
      {
        path: '',
        data: { breadcrumb: 'List' },
        loadComponent: () =>
          import('@app/pages/list-articles/list-articles.page').then(
            (m) => m.ListArticlesPage
          )
      },
      {
        path: ':slug',
        data: {
          breadcrumb: (data: Data) => {
            if (data?.['post']) return `Post | ${data['post'].title}`;
            return 'Post';
          }
        },
        resolve: { post: PostResolverService },
        loadComponent: () =>
          import('@app/pages/post/post.page').then((m) => m.PostPage)
      }
    ]
  }
];
