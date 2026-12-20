import { Injectable, inject } from '@angular/core';
import {
  Firestore,
  collection,
  collectionData,
  doc,
  getDoc
} from '@angular/fire/firestore';
import type { Observable } from 'rxjs';

import type { Post_t } from '@app/models/Posts';

/**
 * Posts guardados en Firestore. Solo los usa la sección antigua /article, que
 * es la que configura Firebase; así Firebase no entra en el bundle inicial.
 */
@Injectable()
export class FirestorePostsService {
  private firestore = inject(Firestore);

  getAllPosts(): Observable<Post_t[]> {
    const postsRef = collection(this.firestore, 'posts');
    return collectionData(postsRef, { idField: 'refId' }) as Observable<
      Post_t[]
    >;
  }

  async getPostsByRefId(refId: string): Promise<Post_t> {
    const postsRef = doc(this.firestore, 'posts', refId);
    const docSnap = await getDoc(postsRef);
    return docSnap.data() as Post_t;
  }
}
