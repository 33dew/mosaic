import type { MosaicFile, MosaicMorphReference, MosaicRecordAbilities } from "../../src/index.ts";

export interface Post {
  id: number;
  title: string;
  body?: string | null;
  status: "draft" | "published";
  views: number;
  price: number | null;
  internal_note?: string | null;
  author: number;
  editor: number | null;
  cover: MosaicFile | null;
  published_at: string | null;
  _abilities?: MosaicRecordAbilities;
}

export interface PostCreate {
  title: string;
  body?: string | null;
  status?: "draft" | "published";
  views?: number;
  price?: number | null;
  internal_note?: string | null;
  author: number;
  editor?: number | null;
  cover?: Blob | null;
  published_at?: string | null;
}

export interface PostUpdate {
  title?: string;
  body?: string | null;
  status?: "draft" | "published";
  views?: number;
  price?: number | null;
  internal_note?: string | null;
  author?: number;
  editor?: number | null;
  cover?: Blob | null;
  published_at?: string | null;
}

export interface User {
  id: number;
  name: string;
  _abilities?: MosaicRecordAbilities;
}

export interface UserCreate {
  name: string;
  password?: string;
}

export interface UserUpdate {
  name?: string;
  password?: string;
}

export interface Tag {
  id: string;
  name: string;
  _abilities?: MosaicRecordAbilities;
}

export interface TagCreate {
  name: string;
}

export interface TagUpdate {
  name?: string;
}

export interface Comment {
  id: number;
  body: string;
  commentable: MosaicMorphReference<"posts" | "comments"> | null;
  _abilities?: MosaicRecordAbilities;
}

export interface CommentCreate {
  body: string;
  commentable?: { type: "posts" | "comments"; id: string | number };
}

export interface CommentUpdate {
  body?: string;
  commentable?: { type: "posts" | "comments"; id: string | number };
}

export type MosaicResources = {
  posts: {
    key: number;
    record: Post;
    create: PostCreate;
    update: PostUpdate;
    includes: {
      author: { resource: "users"; nullable: false };
      editor: { resource: "users"; nullable: true };
    };
    filters: {
      id: "eq" | "in";
      title: "eq" | "like";
      status: "eq" | "in";
      views: "gte" | "lte";
      price: "gte" | "lte";
      author: "eq";
      tags: "eq" | "in";
    };
    sorts: "id" | "title" | "views" | "published_at";
    relations: {
      tags: {
        resource: "tags";
        type: "belongsToMany";
        pivot: { position: number | null; featured: boolean };
        pivotInput: { position?: number | null; featured: boolean };
      };
      comments: {
        resource: "comments";
        type: "hasMany";
        pivot: null;
        pivotInput: Record<never, never>;
      };
    };
    actions: {
      "publish-posts": {
        fields: Record<never, never>;
        bulk: true;
        single: true;
      };
      "feature-post": {
        fields: {
          note: string;
          boost?: number;
        };
        bulk: false;
        single: true;
      };
    };
    metrics: {
      "total-posts": "value";
      "posts-per-day": "trend";
      "posts-by-status": "partition";
    };
    softDeletes: true;
  };
  users: {
    key: number;
    record: User;
    create: UserCreate;
    update: UserUpdate;
    includes: Record<never, never>;
    filters: {
      id: "eq" | "in";
    };
    sorts: "id";
    relations: Record<never, never>;
    actions: Record<never, never>;
    metrics: Record<never, never>;
    softDeletes: false;
  };
  tags: {
    key: string;
    record: Tag;
    create: TagCreate;
    update: TagUpdate;
    includes: Record<never, never>;
    filters: {
      id: "eq" | "in";
    };
    sorts: "id";
    relations: Record<never, never>;
    actions: Record<never, never>;
    metrics: Record<never, never>;
    softDeletes: false;
  };
  comments: {
    key: number;
    record: Comment;
    create: CommentCreate;
    update: CommentUpdate;
    includes: Record<never, never>;
    filters: {
      id: "eq" | "in";
    };
    sorts: "id";
    relations: Record<never, never>;
    actions: Record<never, never>;
    metrics: Record<never, never>;
    softDeletes: false;
  };
};

export const mosaicResourceKeys = ["posts", "users", "tags", "comments"] as const;
