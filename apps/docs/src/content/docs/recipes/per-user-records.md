---
title: Records per user
description: Show users only their own records and assign the owner on create.
sidebar:
  order: 3
---

Combine the resource's query scope, which hides other records everywhere, with a model event that sets the owner:

```php
class NoteResource extends Resource
{
    public static string $model = Note::class;

    public function query(Builder $query, Request $request): Builder
    {
        return $query->whereBelongsTo($request->user());
    }

    public function fields(): array
    {
        return [
            Id::make(),
            Text::make('title')->required()->searchable()->sortable(),
            Markdown::make('body')->nullable(),
        ];
    }
}
```

```php
class Note extends Model
{
    protected static function booted(): void
    {
        static::creating(fn (Note $note) => $note->user()->associate(auth()->user()));
    }
}
```

There is no `user` field, so clients cannot set or change the owner, and a record of another user is a 404 on every endpoint, including relations pointing at notes. Keep the Policy as a second line of defense.
