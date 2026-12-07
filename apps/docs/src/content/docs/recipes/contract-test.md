---
title: Contract test in CI
description: Fail the build when the API, the OpenAPI document and the TypeScript types disagree.
sidebar:
  order: 1
---

Types generated from the schema only help if they are regenerated whenever a resource changes. A CI job can enforce it.

```yaml
# .github/workflows/contract.yml
name: Contract
on: [push, pull_request]
jobs:
  contract:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: shivammathur/setup-php@v2
        with:
          php-version: "8.5"
      - uses: actions/setup-node@v4
        with:
          node-version: 24
      - run: composer install --no-interaction
      - run: npm ci
      - run: php artisan mosaic:schema --output=storage/schema.json
      - run: npx mosaic generate --input storage/schema.json --output resources/js/mosaic.ts
      - run: git diff --exit-code resources/js/mosaic.ts
      - run: npx tsc --noEmit
```

`git diff --exit-code` fails when someone changed a resource without committing the regenerated types, and `tsc` fails when frontend code no longer matches them.

## Checking real responses

The Mosaic repository goes one step further in `apps/demo/contract/run.ts`: a Pest test records real responses of every resource (lists, cursor pages, records, relations, actions, metrics and search), then the script validates each response against the OpenAPI document with Ajv and type-checks it against the generated types with `satisfies`. Copy it when you add custom fields or responses and want proof that the contract holds.
