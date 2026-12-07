# Mosaic

Deklaratywny backend i panel dla Laravela (MIT): model opisany raz w klasie `Resource` daje REST API (CRUD, paginacja, filtry, sort, search, include, akcje, eksport CSV), walidację, autoryzację przez Policies, schemat, OpenAPI 3.1, typy TS z klientem i hookami TanStack Query oraz opcjonalny panel w React na Tessera. Projekt do CV, więc jakość kodu, API i testów jest priorytetem.

## Architektura

Szczegóły: `PLAN.md` (założenia, architektura, przepływ żądania, konwencje API, bezpieczeństwo, etapy). Przed pracą przeczytaj go i sekcję swojego etapu.

- `packages/laravel` (`mosaickit/laravel`, namespace `Mosaic\`): zasoby, pola, endpointy, schemat, OpenAPI, komendy artisan. Testy: Pest + Orchestra Testbench.
- `packages/client` (`@mosaickit/client`): typowany klient API, generator typów i hooki TanStack Query ze schematu.
- `packages/react` (`@mosaickit/react`): panel renderowany ze schematu na `@tesseraui/react` (z npm; lokalny `link:` opisany w `PLAN.md`).
- `apps/demo`: Laravel 13 „sklep” (kategorie, tagi, produkty, klienci, zamówienia), SQLite, Sanctum, pakiet podpięty przez repozytorium Composera `path`. Zasoby w `app/Mosaic` (autodiscovery), Policies w `app/Policies`. Cel dla e2e i dema.
- `apps/docs`: dokumentacja (Etap 6).
- Panel jest zwykłym klientem API: bez prywatnych endpointów, tryb Inertia (domyślny) i SPA korzystają z tych samych tras i schematu.

## Zasady

- Bez komentarzy w kodzie. Wyjątek: adnotacje dla narzędzi (PHPDoc `@var`, `@param`, `@return`, `@template`, `@use`, `@extends`, `@phpstan-*`, `@ts-expect-error`, dyrektywy lintera, `biome-ignore` z uzasadnieniem).
- Po każdym skończonym zadaniu: `pnpm check` (Biome, tsc, Vitest, Pint `--test`, Larastan, Pest w pakiecie i demo, test kontraktu) musi przejść (przy zmianach panelu lub demo także `pnpm e2e`), potem code review zmian.
- PHP 8.5, Larastan na poziomie `max` bez baseline i bez `@phpstan-ignore` bez uzasadnienia. Pint bez zmian.
- TypeScript strict, Biome bez błędów i ostrzeżeń.
- Każdy nowy endpoint = test Pest (sukces, walidacja, autoryzacja, niedozwolone parametry). Każdy typ pola = testy zapisu, odczytu i walidacji.
- Bezpieczeństwo według `PLAN.md`: zapis tylko przez zadeklarowane pola, whitelisty filtrów / sortów / include / pól, limity rozmiaru strony, Policy na każdym endpoincie i polu, brak N+1 (testy liczby zapytań).
- Format odpowiedzi: `data` / `meta` / `links`, błędy walidacji to standardowe 422 Laravela. Zmiana formatu tylko przez `PLAN.md`.
- Bez nowych zależności runtime (Composer i npm) bez uzasadnienia w `PLAN.md`.
- pnpm respektuje `minimumReleaseAge` (1 dzień); wyjątki tylko dla własnych paczek (`@tesseraui/*`).
- Wątki nie commitują i nie pushują; commity robi użytkownik po weryfikacji.
- Commity: tylko dane użytkownika z git config, bez `Co-Authored-By` i bez żadnych podpisów AI. Format: `feat/<zakres>: <krótki opis>`.

## Komendy

`pnpm dev` (demo na `php artisan serve`, Vite demo i watch paczek JS; panel pod `/admin` i `/spa`, konto `admin@example.com` / `password`), `pnpm build`, `pnpm lint`, `pnpm fix` (Biome + Pint), `pnpm typecheck`, `pnpm test`, `pnpm check` (`check:js` + `check:php` + `contract`), `pnpm contract` (OpenAPI, typy TS i odpowiedzi demo), `pnpm e2e` (Playwright na demo: build Vite, świeża baza SQLite, panel Inertia i SPA), `pnpm demo:fresh` (migracje i seeder demo).

PHP osobno: `composer --working-dir=packages/laravel check` i `composer --working-dir=apps/demo check` (skrypty `lint`, `fix`, `analyse`, `test`).
