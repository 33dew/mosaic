# Mosaic — plan

Deklaratywny backend i panel dla Laravela. Model opisujesz raz, w jednej klasie PHP (`Resource` z polami, filtrami i akcjami), a Mosaic generuje z niej REST API, walidację, autoryzację, schemat, OpenAPI 3.1, typy TypeScript, klienta z hookami TanStack Query i opcjonalny panel w React na bibliotece [Tessera](../tessera).

## Założenia

- **Jedna definicja, wszystkie warstwy.** `Resource` jest jedynym źródłem prawdy dla tras, reguł walidacji, widoczności pól, formatu odpowiedzi, schematu, OpenAPI, typów TS i ekranów panelu. Nic nie jest opisywane dwa razy.
- **Headless najpierw.** Po Etapie 1 Mosaic jest użyteczny bez panelu. Panel jest klientem tego samego API, bez prywatnych endpointów.
- **Laravel zamiast własnych abstrakcji.** Eloquent, Form Requests i reguły walidacji, Policies, Gate, Sanctum, paginatory, API Resources i `ValidationException` (422) działają tak, jak zna je każdy programista Laravela.
- **Bezpieczne domyślne.** Wszystko, czego nie zadeklarowano w zasobie, jest niedostępne: pola, filtry, sorty, `include`, akcje.
- **Przewidywalny kontrakt.** Własny, prosty format `data` / `meta` / `links` w stylu Laravel API Resources, bez JSON:API.
- **Projekt do CV.** Jakość kodu, API, testów i dokumentacji jest priorytetem; każdy publiczny element ma test.

## Stack i wersje

| Obszar | Wybór |
| --- | --- |
| PHP | 8.5 (minimum) |
| Laravel | 13.x (aktualny stabilny: 13.45) |
| Testy PHP | Pest 5 + Orchestra Testbench 11 (pakiet), Pest + `RefreshDatabase` (demo) |
| Jakość PHP | Larastan 3 na poziomie `max`, Pint (preset `laravel`) |
| Node / pnpm | Node 24, pnpm 12, `minimumReleaseAge: 1440` |
| TypeScript | 7.x, `strict`, `noUncheckedIndexedAccess`, `isolatedDeclarations` |
| Jakość JS | Biome 2 (lint + format), Vitest 5, tsdown (build ESM + d.ts) |
| Panel | React 19, Tessera (`@tesseraui/react`), TanStack Query, Inertia 3 (tryb osadzony) |
| Auth | Sanctum (tokeny i SPA), Fortify 1.44 w aplikacji (logowanie, reset hasła, 2FA); pakiet od Fortify nie zależy |
| CI | GitHub Actions: PHP 8.5 + Node 24; wydania przez Changesets (`release.yml`), dokumentacja na GitHub Pages (`docs.yml`) |

## Paczki i nazwy

| Ścieżka | Paczka | Zawartość |
| --- | --- | --- |
| `packages/laravel` | `mosaickit/laravel` (Composer) | zasoby, pola, endpointy, schemat, OpenAPI, komendy artisan |
| `packages/client` | `@mosaickit/client` (npm) | typowany klient API, generator typów, hooki TanStack Query |
| `packages/react` | `@mosaickit/react` (npm) | panel renderowany ze schematu na Tessera |
| `apps/demo` | prywatna | aplikacja Laravela „sklep” do e2e i dema |
| `apps/docs` | prywatna | dokumentacja (Astro Starlight, GitHub Pages) |
| `apps/starter` | prywatna | starter kit: Laravel + Mosaic + panel, punkt wyjścia dla nowych aplikacji |

Nazwy sprawdzone 7.12.2026, niczego nie rezerwowano:

- Packagist: vendor `mosaic` jest zajęty (`mosaic/generator`), `mosaicphp` też (`mosaicphp/common`, `http`, `routing`). Vendor `mosaickit` jest wolny.
- npm: organizacja `@mosaic` istnieje, `@mosaickit` nie istnieje. Paczka `mosaic` (bez scope) jest zajęta.
- Wspólny człon `mosaickit` na obu rejestrach daje spójną markę; namespace PHP to krótkie `Mosaic\`.

## Architektura

### Pakiet `mosaickit/laravel`

```
src/
  MosaicServiceProvider.php   konfiguracja, singletony, rejestracja tras po starcie aplikacji
  Mosaic.php                  Mosaic::resources([...]), Mosaic::resourcesIn($dir, $namespace)
  ResourceRegistry.php        rejestr zasobów po uriKey, autodiscovery katalogu
  Resource.php                klasa bazowa zasobu: model, pola, scope query(), etykiety, domyślny sort
  Context.php                 index / detail / creation / update
  Fields/                     Field i typy pól: Id, Text, Textarea, Markdown, Email, Password, Number,
                              Boolean, Enum, Date, DateTime, BelongsTo, HasMany, BelongsToMany,
                              MorphTo, MorphMany, File, Image
  Query/                      QueryParser (walidacja parametrów), QueryParameters, Filter, Sort,
                              FilterOperator, TrashedFilter, ResourceQuery (filtry, search, sort, eager loading), Like
  Authorization/Authorizer    Policies z odmową przy braku Policy
  Http/Controllers/           ResourceController (CRUD, restore, force delete), RelationController
                              (relacje zagnieżdżone, attach / detach / sync), ActionController,
                              ExportController (CSV), Schema, Health
  Http/Serializer             rekord → tablica (widoczność pól, include, wybór pól, pivot)
  Http/RecordWriter           walidacja i zapis pól w transakcji (JSON i multipart z plikami)
  Http/ListResponder          paginacja stronicowa i kursorowa dla list i relacji
  Routing/RouteRegistrar      trasy dla zarejestrowanych zasobów (kompatybilne z route:cache)
  Exceptions/                 InvalidQueryException (400), InvalidFilterValue
  Console/                    make:mosaic-resource, mosaic:schema, mosaic:openapi
  Actions/                    Action (generyczna po modelu) i ActionResponse
  Schema/                     SchemaBuilder (definicje zasobów, pól i akcji), RuleDescriber,
                              OpenApiGenerator (OpenAPI 3.1 z tych samych definicji)
config/mosaic.php             prefiks, middleware, zasoby, autodiscovery, autoryzacja, paginacja, search
stubs/resource.stub           szablon make:mosaic-resource (publikowalny tagiem mosaic-stubs)
```

Rejestracja zasobów, w dowolnej kombinacji:

- lista klas w `config('mosaic.resources')`,
- autodiscovery katalogu z `config('mosaic.discover')` (domyślnie `app/Mosaic`, namespace `App\Mosaic`, `null` wyłącza),
- `Mosaic::resources([...])` albo `Mosaic::resourcesIn(...)` w `register()` lub `boot()` providera aplikacji.

Trasy są rejestrowane w callbacku `booted`, więc widzą zasoby dodane w `boot()` dowolnego providera. Każdy zasób dostaje trasy z nazwami `mosaic.{uriKey}.{index|store|show|update|destroy|export|actions.bulk|actions.single|relations.index|relations.attach|relations.detach|relations.sync}`, a zasoby z soft deletes także `restore` i `force-destroy`. `uriKey` `mosaic` jest zarezerwowany, a dwa zasoby z tym samym kluczem to błąd.

### Przepływ żądania

```
HTTP  →  middleware z configu (api, auth:sanctum)
      →  route model: {resource} rozwiązany przez ResourceRegistry (404 dla nieznanych)
      →  Policy: viewAny / view / create / update / delete / restore / forceDelete / akcja
      →  parser zapytania: filter, sort, search, include, fields, page
           każdy parametr porównany z whitelistą z definicji zasobu (400/422 dla niedozwolonych)
      →  Query builder: scope'y, eager loading z include (bez N+1), limit page[size]
      →  zapis: Form Request z reguł pól (create/update), fill tylko zadeklarowanych pól
      →  serializacja: pola widoczne dla usera i kontekstu (index/detail), relacje z include
      →  odpowiedź JSON: data / meta / links albo 422 Laravela
```

### Schemat i kontrakt

`GET /api/mosaic/schema` zwraca opis zasobów widocznych dla zalogowanego użytkownika: pola z typami i regułami, filtry, sorty, include, akcje, uprawnienia. Z tego samego modelu powstaje OpenAPI 3.1 (`php artisan mosaic:openapi`) i typy TS (`php artisan mosaic:schema --output=schema.json`, potem `mosaic generate -i schema.json -o src/mosaic.ts` z `@mosaickit/client`), więc panel i klient nigdy się nie rozjeżdżają z backendem. Test kontraktu na `apps/demo` pilnuje, że prawdziwe odpowiedzi zgadzają się z OpenAPI i z wygenerowanymi typami.

### Panel

- **Inertia (domyślnie):** panel osadzony w aplikacji Laravela pod `/admin`, sesja webowa, jak Filament. Inertia podaje stronę i schemat, dane idą przez te same endpointy API (Sanctum SPA, cookie).
- **SPA:** osobna aplikacja (np. Vite) używająca `@mosaickit/react` i `@mosaickit/client`, uwierzytelniona przez Sanctum (cookie dla tej samej domeny nadrzędnej albo token).
- Oba tryby renderują te same komponenty ze schematu; różnią się tylko routerem i źródłem sesji.

### Tessera w `packages/react`

`@mosaickit/react` zależy od `@tesseraui/react` z rejestru npm (`^1.0.1`). Tessera jest już opublikowana, więc wersje są powtarzalne w CI i u użytkowników, a lockfile nie zawiera ścieżek z dysku autora. `@tesseraui/*` jest wyłączone z `minimumReleaseAge`, bo to nasza własna biblioteka i nowe wersje chcemy brać od razu po wydaniu.

Do równoległej pracy nad niewydaną zmianą w Tessera używamy lokalnie, bez commitowania, nadpisania w `pnpm-workspace.yaml`:

```yaml
overrides:
  "@tesseraui/react": link:../tessera/packages/react
```

`link:` (a nie `file:`) daje symlink do źródeł Tessery, której `exports` w repo wskazują na `src/*.ts`, więc zmiany są widoczne bez budowania. Workspace obejmujący oba repozytoria odrzuciliśmy, bo wiązałby dwa niezależne projekty z osobnymi cyklami wydań.

## Decyzje Etapu 1

| Temat | Decyzja |
| --- | --- |
| Uwierzytelnianie | domyślnie `['api', 'auth:sanctum']` dla zasobów i schematu; health na samym `api` (`health_middleware`) |
| Brak Policy | odmowa 403; `mosaic.authorization.require_policy = false` wyłącza wymóg jawnie |
| Brak metody w Policy | odmowa (zachowanie Gate) |
| Kolejność | najpierw 404 (rekord poza scope), potem 403, dopiero potem walidacja parametrów (400), żeby nie zdradzać schematu |
| Niedozwolone parametry | 400 `{ message, errors }` z listą dozwolonych wartości, klucze `sort`, `filter.{pole}`, `include`, `fields.{zasób}`, `search`, `page.size`, `page.number`, `page.cursor` |
| Nieznane klucze w body | ignorowane: zapis bierze tylko pola z reguł walidacji (Laravel `validated()`) |
| Paginacja | stronicowa domyślnie; obecność `page[cursor]` (także pustego) włącza kursorową |
| Kursor | nie można sortować po polu `nullable()` (ograniczenie Laravela, 400); kursor niepasujący do sortu → 400 |
| Stabilny porządek | do każdego sortu dochodzi klucz główny jako tie-breaker |
| Klucze w JSON | nazwy atrybutów modelu (snake_case), `id` zawsze obecne |
| Daty | `Date` → `Y-m-d`, `DateTime` → ISO 8601 w UTC z `Z`; wejście w dowolnej strefie, zapis w strefie aplikacji |
| `BelongsTo` | w odpowiedzi klucz obcy pod nazwą relacji (`"category": 3`), z `include=category` obiekt rekordu; zapis i filtr też po nazwie relacji |
| Filtry | `filter[pole]=a` (eq), `filter[pole]=a,b` (in, gdy typ wspiera), `filter[pole][op]=…`; wartości walidowane per typ |
| Wyszukiwanie | `LIKE ... ESCAPE '!'` (Postgres: `ILIKE`), `%` i `_` w frazie dosłownie; przez relacje `BelongsTo` po polach `searchable` zasobu docelowego z jego scope |
| Widoczność pól | `canSee()` ukrywa pole w odpowiedzi, filtrach, sortach, wyszukiwaniu, `fields` i zapisie; `readonly()` (bool albo closure) tylko blokuje zapis |
| Walidacja | create: `required` / `nullable` / `sometimes`; update (PATCH): każde pole `sometimes`, wymagane dalej nie może być puste; `unique()` ignoruje bieżący rekord |
| Etykiety w błędach | standardowe komunikaty Laravela; własna etykieta pola (`Text::make('sku', 'SKU')`) trafia do komunikatu |

## Decyzje Etapu 2

| Temat | Decyzja |
| --- | --- |
| Pola to-many | `HasMany`, `BelongsToMany`, `MorphMany` nie trafiają do payloadu rekordu ani do `include`; dane przez `/{id}/{relacja}`. Można po nich filtrować (`eq`, `in`, `nin`, `null` przez `whereHas` ze scope zasobu docelowego) |
| Relacja zagnieżdżona | `GET /{id}/{relacja}`: `view` rodzica i `viewAny` zasobu docelowego; scope, filtry, sorty, search, `include`, `fields` i paginacja zasobu docelowego; przy `BelongsToMany` każdy rekord ma klucz `pivot` z polami pivota |
| Attach / detach / sync | `POST` / `DELETE` / `PUT` na `/{id}/{relacja}` (tylko `BelongsToMany`), body `{ ids, pivot }`, odpowiedź `{ data: { attached, detached, updated } }`; `ids` walidowane przez query zasobu docelowego, limit `mosaic.relations.max_ids` |
| Uprawnienia pivota | metoda Policy `attach{Relacja}` / `detach{Relacja}` (np. `attachTags`), gdy jej brak: `update` rodzica; sync wymaga obu |
| Sync a scope | sync nie odpina rekordów niewidocznych przez scope zasobu docelowego (np. innego tenanta) |
| `MorphTo` | odczyt `{ type: uriKey \| null, id }`, zapis `{ type, id }`; typy tylko z `types([...])`, rekord musi istnieć w query zasobu docelowego; bez `include` |
| Zarezerwowane nazwy relacji | `actions`, `restore`, `force` (kolidują z trasami); pole to-many z taką nazwą rzuca `InvalidArgumentException` |
| Akcje | masowa: `POST /actions/{akcja}` z `{ ids, fields }`; pojedyncza: `POST /{id}/actions/{akcja}` z `{ fields }`. Domyślnie akcja jest pojedyncza, `bulk()` dodaje tryb masowy, `onlyBulk()` wyłącza pojedynczy; tryb niedostępny lub ukryta akcja (`canSee`) → 404 |
| Autoryzacja akcji | dla każdego rekordu `canRun(fn (Request, Model))`, a bez niego `update` z Policy; jeden rekord bez zgody → 403 i nic się nie wykonuje |
| Pola akcji | zwykłe pola Mosaic, walidacja jak przy tworzeniu, błędy 422 pod kluczami `fields.{pole}`; `handle(Fluent $fields, Collection $models)` wołane przez kontener (DI w dodatkowych parametrach) |
| Wynik akcji | `{ data: { type: message \| danger \| redirect \| download, ... } }`; `null` z `handle` → domyślny komunikat |
| Soft deletes | wykrywane z traitu modelu; `filter[trashed]=with\|only\|without`, `show` widzi rekordy w koszu, trasy `restore` i `force` tylko dla takich zasobów (Policy `restore` / `forceDelete`) |
| Pliki | `File` / `Image`: odczyt `{ path, url }` (z `temporaryUrl()` podpisany URL), zapis tylko przez upload (multipart; dla PATCH `_method=PATCH`) albo `null`; dysk z pola lub `mosaic.files.disk`; stary plik usuwany po udanym zapisie, nowy po nieudanym; pliki znikają przy trwałym usunięciu rekordu, przy soft delete zostają |
| Eksport CSV | `GET /export.csv`: te same filtry, sort, search, `fields` i `include` co lista, bez paginacji; nagłówki to etykiety pól, `BelongsTo` z `include` eksportowany jako `$title` rekordu; `lazy(500)` i limit `mosaic.export.max_records`; Policy `export`, a bez tej metody `viewAny` |
| CSV injection | wartości zaczynające się od `=`, `+`, `-`, `@`, tabulatora lub CR dostają prefiks `'`, z wyjątkiem liczb |
| spatie/laravel-medialibrary | poza rdzeniem: wymagałoby zależności runtime; pola plików działają na zwykłych kolumnach i dyskach Laravela, integracja jako osobny pakiet po 1.0 |

## Decyzje Etapu 3

| Temat | Decyzja |
| --- | --- |
| Jedno źródło | `SchemaBuilder` zamienia zasoby na niemutowalne `ResourceDefinition` / `FieldDefinition` / `ActionDefinition`; z nich powstaje JSON schematu i OpenAPI, a generator TS czyta ten sam JSON |
| Dwa tryby schematu | `GET /api/mosaic/schema` dla bieżącego użytkownika (pola i akcje po `canSee`, zasoby po `viewAny`, `abilities`); `mosaic:schema` i OpenAPI to pełna definicja bez kontekstu użytkownika (`abilities: null`) |
| Pola warunkowe | pole z `canSee` ma `conditional: true`; w typach TS i OpenAPI jest opcjonalne w odpowiedzi |
| Reguły w schemacie | reguły jako napisy Laravela (`required`, `max:200`, `mimes:pdf`); obiekty `Unique` / `Exists` / `Enum` tylko z nazwą (`unique`), bez tabel i kolumn; closure i własne obiekty reguł pomijane |
| `readonly` z closure | w schemacie użytkownika wyliczane dla niego; w pełnej definicji pole traktowane jako zapisywalne (opcjonalne w typach wejścia) |
| Uprawnienia | na poziomie zasobu: `view_any`, `create`, `export`; uprawnienia per rekord doszły w Etapie 4 (`abilities=1`, patrz Decyzje Etapu 4) |
| Enum | `options: [{ value, label }]`, etykieta z metody `label()` enuma, inaczej `Str::headline` nazwy przypadku |
| Nazwy typów | `type_name` = `Str::studly(Str::singular(uriKey))` (`order-items` → `OrderItem`), wspólne dla OpenAPI (`OrderItem`, `OrderItemCreate`, `OrderItemUpdate`) i TS |
| Rekord w OpenAPI / TS | właściwości to pola widoczne na liście lub w szczegółach; wymagane tylko pola widoczne w obu i bez `canSee`; `BelongsTo` to klucz albo rekord (`oneOf`), w TS klucz, a z `include` rekord (`WithIncludes`) |
| Wejście | `Create`: wymagane pola z `required` bez wartości domyślnej; `Update`: wszystko opcjonalne; pliki jako `binary` (multipart, PATCH przez `_method`), w TS `Blob`; `min` / `max` / `size` mapowane na `minLength` / `maxLength` / `minimum` / `maximum` |
| OpenAPI | 3.1, ścieżki per relacja i per akcja (dokładne body i `operationId`, np. `syncPostTags`, `runOrderCancelOrder`); `filter`, `page`, `fields` jako `deepObject`; bezpieczeństwo `bearerAuth` (token Sanctum) i `sessionCookie`; endpoint `/api/mosaic/openapi.json` za tym samym middleware co API, wyłączalny `mosaic.openapi.enabled` |
| Klient TS | `createClient<MosaicResources>()`, `client.resource("products")` z `list` (stronicowo), `cursor`, `get`, `create`, `update`, `delete`, `restore`, `forceDelete`, `exportUrl`, `relation(name)` i `action(key)`; plik w body → `FormData` automatycznie; błędy: `MosaicValidationError<Input>` (422, `errors` per pole), `MosaicQueryError` (400), `MosaicError` |
| Hooki | `@mosaickit/client/react-query`: `createMosaicHooks(client)` daje `useList`, `useCursorList` (infinite query), `useRecord`, `useRelationList` i mutacje; klucze `["mosaic", zasób, ...]`, mutacja unieważnia cały zasób |
| Zależności hooków | `@tanstack/react-query ^5` i `react ^19` jako opcjonalne `peerDependencies` (subpath `react-query`); sam klient nie ma zależności runtime |
| Test kontraktu | `pnpm contract` (część `pnpm check` i osobny job CI): eksport schematu i OpenAPI z demo, walidacja dokumentu (`@seriousme/openapi-schema-validator`), generowanie typów, nagranie odpowiedzi każdego zasobu (lista, kursor, rekord, relacje, akcja) testem Pest, walidacja odpowiedzi względem OpenAPI (`ajv`, JSON Schema 2020-12) i `tsc` na plikach `odpowiedź satisfies Typ`; narzędzia tylko jako `devDependencies` demo |


## Decyzje Etapu 4

| Temat | Decyzja |
| --- | --- |
| Uprawnienia per rekord | opt-in parametrem `abilities=1` (lista, kursor, rekord, zapis, restore, relacje): każdy rekord dostaje `_abilities: { view, update, delete, restore, force_delete }` z Policy; rekord w koszu ma `restore` zamiast `update` / `delete`, zasób bez soft deletes zawsze `restore: false` i `force_delete: false`; rekordy z `include` bez `_abilities`; inna wartość parametru → 400. Prefiks `_` (jak `_links` w HAL) nie koliduje z atrybutami modeli; w OpenAPI schemat `RecordAbilities`, w TS `MosaicRecordAbilities` (opcjonalne `_abilities` w każdym rekordzie) |
| Panel bez prywatnych endpointów | `@mosaickit/react` używa wyłącznie `@mosaickit/client` i hooków TanStack Query; schemat z propsów (Inertia) albo z `GET /mosaic/schema` (SPA) |
| Router | interfejs `MosaicRouter { useUrl(), navigate() }`; w paczce `createBrowserRouter()` (History API), `createMemoryRouter()` (testy) i `inertiaRouter` w subpath `@mosaickit/react/inertia` (`router.visit` z `preserveState`, więc stan list i cache przetrwają nawigację). Trasy panelu: `/`, `/{zasób}`, `/{zasób}/new`, `/{zasób}/{id}`, `/{zasób}/{id}/edit` pod `basePath` |
| Lista | `DataGrid` w trybie serwerowym (`manualSorting`, `manualFiltering`, `manualPagination`, `rowCount` z `meta.total`); sort → `sort`, globalne wyszukiwanie → `search` (tylko zasoby `searchable`), filtry kolumn → `filter[pole][op]` (tekst → `like` / `eq`, zakres liczb i dat → `gte` / `lte`, zbiór enum / boolean → `in` / `nin` / `eq`); kolumna filtrowalna tylko, gdy API wspiera potrzebny operator; `BelongsTo` z `include`, jeśli zasób docelowy jest w schemacie; stan listy zapamiętany per zasób w obrębie panelu |
| Akcje masowe | na zaznaczonych wierszach bieżącej strony (`selectedIds`); „zaznacz wszystko” nie wysyła filtrów, bo API akcji przyjmuje tylko `ids` z limitem `mosaic.actions.max_records` |
| Formularze | pola z `visibility.creation` / `update`, bez `readonly` i to-many; tworzenie wysyła ustawione wartości (domyślne z schematu, boolean `false`), edycja tylko zmienione (PATCH); puste pole `nullable` → `null`, puste hasło przy edycji pominięte; błędy 422 przypięte do pól (klucze zagnieżdżone `pole.x` do pola, w akcjach prefiks `fields.`, w pivocie `pivot.`) |
| Pola | Text / Email / Password / Textarea / Markdown, Number (`integer` z krokiem 1), Boolean (Switch), Enum (Select), Date (DatePicker, `Y-m-d`), DateTime (DateTimePicker w strefie przeglądarki, zapis ISO w UTC), BelongsTo i MorphTo (Combobox z `loadOptions` po API, `search` gdy zasób docelowy jest `searchable`), File / Image (FileDrop z `accept` z `mimes:` i limitem z `max:`) |
| Relacje | sekcja na stronie rekordu dla każdego pola to-many, którego zasób docelowy jest w schemacie: lista zagnieżdżona w trybie serwerowym z kolumnami pivota; przy `BelongsToMany` i `_abilities.update` attach (Combobox wielokrotny + pola pivota) i detach zaznaczonych |
| Akcje | bez pól i bez potwierdzenia uruchamiane od razu; z potwierdzeniem `AlertDialog`, z polami `Modal` z formularzem; wynik `message` / `danger` → toast, `redirect` → przejście, `download` → pobranie |
| Etykiety | angielskie domyślne `defaultLabels`, nadpisywane propem `labels` (pełne i18n w Etapie 5) |
| Style | `@mosaickit/react/styles.css` tylko z układem stron na tokenach Tessery; komponenty stylowane przez `@tesseraui/react/styles.css` |
| Tryb Inertia w demo | `/admin/{path?}` za `auth` (sesja web), `Inertia::render('panel', ['schema' => ...])` ze schematem bieżącego użytkownika, API przez Sanctum SPA (`statefulApi()`, cookie, nagłówek `X-XSRF-TOKEN` z `xsrfHeaders()`); logowanie przez Fortify (Etap 5) |
| Tryb SPA w demo | `/spa/{path?}` serwuje pusty dokument z Vite, panel z `createBrowserRouter()` pobiera schemat z API; ta sama sesja Sanctum (token przez `headers` klienta działa tak samo) |
| Testy | Vitest + Testing Library (jsdom) dla czystych mapowań i całego panelu na fałszywym `fetch`; Playwright na demo (`pnpm e2e`: build Vite, świeża baza SQLite, `php artisan serve`) dla obu trybów; osobny job CI z raportem przy błędzie |

## Decyzje Etapu 5

| Temat | Decyzja |
| --- | --- |
| Metryki | deklarowane w `Resource::metrics()`: `Value` (agregat z porównaniem do poprzedniego okresu tej samej długości), `Trend` (seria dzienna wypełniona zerami, `date()` / `to_char` / `cast` zależnie od sterownika) i `Partition` (grupowanie po kolumnie, etykiety z `Enum` albo `labels()`, limit grup); agregaty `count` / `sum` / `average` / `min` / `max`, zakresy w dniach (`dateColumn()`, `ranges()`, pierwszy jest domyślny), `query()` zawęża zapytanie, `divideBy()` przelicza jednostki (np. grosze → złotówki), `format()` / `prefix()` / `suffix()` to wskazówki dla klientów, `onDashboard()` pokazuje metrykę na stronie głównej panelu |
| Endpoint metryki | `GET /{zasób}/metrics/{metryka}?range=` za `viewAny` zasobu i `canSee` metryki; zapytanie bazowe to `query()` zasobu, więc scope (np. tenant) działa tak samo jak na liście; zakres spoza `ranges` → 400; odpowiedź `{ data: { type, range, ... } }`, w OpenAPI `MetricValue` / `MetricTrend` / `MetricPartition`, w TS `MetricResult<typ>` wybierany po kluczu metryki |
| Format metryk | `number` (domyślny, do 2 miejsc), `integer`, `percent` (ułamek 0–1), `currency:<ISO 4217>`; formatowanie przez `Intl.NumberFormat` w panelu |
| Globalne wyszukiwanie | `GET /mosaic/search?search=` przeszukuje zasoby z `$globallySearchable = true` (domyślnie), które mają widoczne pola `searchable` i na które użytkownik ma `viewAny`; te same reguły wyszukiwania co `search` listy, `mosaic.search.global_limit` wyników na zasób, tytuł z pola `$title` tylko gdy jest widoczne (inaczej `#id`); odpowiedź `{ data: [{ resource, id, title }] }` |
| Panel | metryki z `onDashboard()` na stronie głównej, wszystkie metryki zasobu nad jego listą (`Stat`, `Sparkline`, lista udziałów dla `Partition`, wybór zakresu w `Select`); `CommandPalette` Tessery pod ⌘K / Ctrl K i przyciskiem w Topbar: skróty do zasobów filtrowane lokalnie, rekordy z `/mosaic/search` z opóźnieniem 250 ms, grupowane po zasobie |
| Uwierzytelnianie | Fortify jest zależnością aplikacji, nie pakietu; `@mosaickit/client` ma `createFortifyClient()` (JSON-owe endpointy Fortify: login, wyzwanie 2FA, reset hasła, potwierdzenie hasła, zmiana hasła, włączanie / potwierdzanie / wyłączanie 2FA, kody odzyskiwania, `user()` z `/api/user`), a `@mosaickit/react` ekrany `LoginPage`, `TwoFactorChallenge`, `ForgotPasswordPage`, `ResetPasswordPage`, `ConfirmPasswordPage` działające tak samo w Inertii i SPA (formularze wysyłają JSON, błędy 422 przy polach, 429 jako komunikat); po zalogowaniu przejście na `url.intended` przekazany z serwera |
| Konto w panelu | prop `auth={{ client: fortify }}` w `MosaicPanel` włącza stronę `/-/account` (segment `-` nie koliduje z kluczami zasobów), link z nazwą użytkownika i „Sign out” w Topbar; strona ma profil, zmianę hasła i 2FA (QR jako `<img>` z `data:` URL, bez wstrzykiwania SVG do DOM, klucz, potwierdzenie kodem, kody odzyskiwania); odpowiedź 423 (`password.confirm`) otwiera modal potwierdzenia hasła i ponawia operację. Rejestracja i passkeys poza zakresem |
| Multi-tenancy | wyłączone domyślnie (`mosaic.tenancy.enabled`); tenant ustala `Mosaic::resolveTenantUsing(fn (Request) => ?Model)` albo domyślnie parametr trasy `mosaic.tenancy.route_parameter` (np. `team` → `/api/{team}/posts`, model z `mosaic.tenancy.model` przez `resolveRouteBinding`); middleware `ResolveTenant` na trasach Mosaic: brak tenanta → 404, dostęp przez `view` Policy modelu tenanta → 403, `URL::defaults` dla parametru; `Mosaic::tenant()` zwraca bieżącego |
| Zasięg tenanta | `Resource::applyScopes()` = `query()` + `scopeTenant()` i jest używane wszędzie, gdzie wcześniej `query()`: lista, rekord, zapis, akcje, eksport, metryki, wyszukiwanie, relacje, `include`, filtry relacji, attach / sync; domyślnie `where(tenant_column = klucz)` (`mosaic.tenancy.column`, nadpisywalne `tenantColumn()`), relacyjnie przez nadpisanie `scopeTenant()` (np. komentarze przez `whereHas('post')`); nowe rekordy dostają tenanta w `assignTenant()` poza polami, więc klient nie może go ustawić; zasoby globalne `$tenantScoped = false` |
| Walidacja kluczy obcych | `BelongsTo` waliduje regułą `ExistsInResource`, czyli zapytaniem zasobu docelowego ze wszystkimi scope'ami (także `query()`), a nie gołym `exists` na tabeli; w schemacie dalej opisana jako `exists` |
| OpenAPI z tenantem | `servers[0].url` z `{parametr}` i zmienną (domyślnie bieżący tenant), `/mosaic/health` z własnym `servers` bez tenanta; klient TS i panel dostają tenanta w `baseUrl` / `basePath` |
| i18n backendu | komunikaty pakietu w `lang/{en,pl}/messages.php` (`mosaic::messages.*`, `:placeholder`); etykiety ze schematu (zasoby, pola, opcje enumów, akcje, potwierdzenia, metryki, etykiety partycji) przechodzą przez `__()`, więc aplikacja tłumaczy je w `lang/{locale}.json` bez zmian w zasobach |
| Język żądania API | middleware `SetLocale` na trasach Mosaic ustawia locale z `Accept-Language`, ale tylko spośród `mosaic.locales` (domyślnie `[]` = wyłączone, aplikacja decyduje sama); klient TS ma opcję `locale` (string lub funkcja), która wysyła ten nagłówek |
| i18n panelu | `MosaicPanel` i strony logowania mają prop `locale` (BCP 47); zestawy etykiet `en` i `pl` wybierane po języku (`pl-PL` → `pl`), `labels` nadpisuje pojedyncze teksty; `PanelLabels.tessera` niesie etykiety komponentów Tessery (DataGrid, CommandPalette, Stat, Combobox, DatePicker, DateTimePicker, walidacja dat), bo Tessera nie ma globalnego providera języka; `locale` trafia też do formatowania liczb, dat i metryk; polska odmiana przez `Intl.PluralRules` |
| Ograniczenie Tessery | DataGrid nie przekazuje etykiet do wewnętrznej paginacji (`Rows per page`, `Previous page` zostają po angielsku); do poprawienia w Tessera, nie obchodzimy tego w Mosaic |
| Motywy | prop `theme` w `MosaicPanel` (`accent` jeden albo osobny dla jasnego i ciemnego, `gray`, `radius`, `fontUi`, `fontMono`, `density`) to te same ustawienia co edytor motywów Tessery; panel generuje z nich arkusz przez `generateTheme` + `createThemeStylesheet` z `@tesseraui/tokens` (warstwa `tessera.theme`). CSS wyeksportowany z edytora działa też bez propa, wystarczy go zaimportować po stylach Tessery. `ThemeStyle` i `themeStylesheet` są eksportowane dla stron poza panelem (logowanie) |
| Jasny / ciemny | przełącznik `system` / `light` / `dark` w topbarze (`appearanceSwitcher`, domyślnie włączony), wybór w `localStorage` (`mosaic-appearance`) i `data-theme` na `<html>`; startowa wartość z propa `appearance` |

### Zależności Etapu 4

| Paczka | Gdzie | Uzasadnienie |
| --- | --- | --- |
| `@tesseraui/tokens ^1` | `dependencies` `@mosaickit/react` | generator motywów (`generateTheme`, `createThemeStylesheet`); paczka już była zależnością `@tesseraui/react`, więc nic nie dochodzi do drzewa zależności, a import wymaga jawnej deklaracji |
| `@tanstack/react-query ^5` | `peerDependencies` `@mosaickit/react` | cache, invalidacja i stany ładowania z hooków klienta; peer, bo aplikacja dzieli `QueryClient` z panelem |
| `@inertiajs/react ^3` | opcjonalny peer `@mosaickit/react` | tylko adapter `@mosaickit/react/inertia`; tryb SPA go nie potrzebuje |
| `inertiajs/inertia-laravel ^3.8` | `require` demo | tryb Inertia panelu w aplikacji demo; pakiet `mosaickit/laravel` nie zależy od Inertii |
| `laravel/fortify ^1.44` | `require` demo | logowanie, reset hasła i 2FA w aplikacji demo (Etap 5); pakiet `mosaickit/laravel` nie zależy od Fortify |
| `vite`, `@vitejs/plugin-react`, `laravel-vite-plugin`, `react`, `react-dom`, `@inertiajs/react`, `@tesseraui/react`, `@playwright/test` | `devDependencies` demo | build frontu demo i testy e2e; nic z tego nie trafia do paczek |

## Decyzje Etapu 6

| Temat | Decyzja |
| --- | --- |
| Dokumentacja | `apps/docs` na Astro Starlight, po angielsku (jak README), motyw zmapowany na tokeny Tessery (`--sl-color-accent*`); sekcje: start, zasoby, API, klient, panel, zaawansowane (i18n, multi-tenancy, bezpieczeństwo), przepisy; wdrożenie przez `.github/workflows/docs.yml` na GitHub Pages (`base: /mosaic`) |
| Starter kit | `apps/starter`: Laravel 13 z Fortify, Sanctum, Inertią i panelem pod `/admin`, jeden zasób `UserResource` z Policy (bez usuwania samego siebie), przełącznik języka `en` / `pl`, testy Pest i Playwright; w monorepo podpięty jak demo (repozytorium Composera `path`, `workspace:^`), więc `pnpm check` i `pnpm e2e` sprawdzają go razem z pakietami |
| Wersjonowanie | Changesets z jedną wersją dla `mosaickit/laravel`, `@mosaickit/client` i `@mosaickit/react` (grupa `fixed`); paczka Composera ma prywatny `packages/laravel/package.json` (`@mosaickit/laravel`, `private: true`) tylko po to, żeby Changesets podbijał jej wersję i pisał `CHANGELOG.md`; aplikacje (`demo`, `starter`, `docs`) są w `ignore`; pierwszy changeset (`major`) daje 1.0.0 |
| Publikacja | `.github/workflows/release.yml` (tylko w `33dew/mosaic`): `changesets/action` otwiera PR „version packages”, a po jego scaleniu `pnpm release` buduje paczki i wykonuje `changeset publish` (npm przez Trusted Publishing: OIDC z `id-token: write`, bez tokena i z provenance; zaufany wydawca ustawiony w każdej paczce na npmjs.com na `33dew/mosaic` i `release.yml`) i tagi; gdy nie ma oczekujących changesetów (`hasChangesets == 'false'`, bo wyjście `published` akcji nie rozpoznaje formatu Changesets 3), workflow wypycha tagi, a `git subtree split` wypycha `packages/laravel` do repozytorium tylko do odczytu `33dew/mosaic-laravel` (gałąź `main` i tag `v<wersja>`, klucz `MOSAIC_LARAVEL_DEPLOY_KEY`), które jest zarejestrowane w Packagist; `.gitattributes` wyklucza testy i konfigurację narzędzi z archiwum Composera |
| Eksport startera | źródło zostaje w `apps/starter`; `node apps/starter/export/export.ts <katalog>` kopiuje pliki śledzone przez gita (bez `export/` i `composer.lock`), usuwa repozytorium `path`, ustawia `mosaickit/laravel: ^<major>.<minor>` i `@mosaickit/*: ^<wersja>` z bieżącej wersji paczek, spłaszcza `tsconfig` bez `tsconfig.base.json`; w repozytorium gita usuwa tylko śledzone pliki, a poza gitem wymaga pustego katalogu. Workflow wydania synchronizuje wynik do szablonu `33dew/mosaic-starter` (commit `chore/sync`), gdy nie ma oczekujących changesetów i jest sekret `MOSAIC_STARTER_DEPLOY_KEY`; szablon ma własne README i CI (Pint, Larastan, Pest, `tsc`, Playwright). Zmiany startera, które wymagają niewydanych funkcji pakietu, idą razem z changesetem |

### Zależności Etapu 6

| Paczka | Gdzie | Uzasadnienie |
| --- | --- | --- |
| `astro`, `@astrojs/starlight` | `dependencies` `mosaic-docs` (prywatna) | generator statycznej dokumentacji z wyszukiwaniem, nawigacją i trybem ciemnym; nic nie trafia do publikowanych paczek |
| `@changesets/cli ^3` | `devDependencies` roota | wersjonowanie, changelogi i publikacja paczek z monorepo; standard dla pnpm workspaces, brak własnych skryptów do podbijania wersji |
| zależności `apps/starter` | `require` / `devDependencies` startera | te same wersje co w demo (Fortify, Inertia, Vite, Playwright); prywatna aplikacja, nie paczka |

## Decyzje wersji 1.1

| Temat | Decyzja |
| --- | --- |
| Pole `Money` | `Money::make('price')->currency('EUR')` (ISO 4217, domyślnie `USD`) i `->decimals(0..4)` (domyślnie 2); kolumna i JSON to liczba całkowita w jednostkach podrzędnych (grosze), więc bez błędów zaokrągleń i bez zmiany formatu odpowiedzi; walidacja `integer` plus `min()` / `max()` w jednostkach podrzędnych, filtry porównujące; typ `money` w schemacie z `meta: { currency, decimals }`, w OpenAPI `integer` z opisem waluty, w TS `number`; eksport CSV w jednostkach głównych (`19.99`); panel wyświetla i edytuje kwotę w walucie i locale użytkownika (`NumberField` z `formatOptions`), wysyła jednostki podrzędne, filtry zakresu przelicza tak samo |
| Pasek górny na wąskich ekranach | w trybie `drawer` sidebara Tessery (`useSidebarState().mode`) zawartość `topbarEnd`, przełącznik motywu i linki konta trafiają do stopki szuflady nawigacji, a w pasku zostają przycisk menu, okruszki i wyszukiwarka |
| Polska etykieta tworzenia | `Dodaj` zamiast `Dodaj: produkt`, bo odmiana zależy od rodzaju rzeczownika (`Dodaj produkt`, `Dodaj kategorię`), a schemat nie niesie form fleksyjnych; kontekst daje nagłówek listy i okruszki |


Zasób `PostResource` ma `uriKey` `posts`. Trasy pod prefiksem z configu (`api` domyślnie):

| Metoda | Ścieżka | Akcja | Policy |
| --- | --- | --- | --- |
| GET | `/api/posts` | lista | `viewAny` |
| POST | `/api/posts` | utworzenie | `create` |
| GET | `/api/posts/{id}` | szczegóły | `view` |
| PATCH | `/api/posts/{id}` | aktualizacja (częściowa) | `update` |
| DELETE | `/api/posts/{id}` | usunięcie | `delete` |
| POST | `/api/posts/{id}/restore` | przywrócenie (soft deletes) | `restore` |
| DELETE | `/api/posts/{id}/force` | trwałe usunięcie | `forceDelete` |
| GET | `/api/posts/{id}/tags` | relacja zagnieżdżona | `view` + `viewAny` celu |
| POST / DELETE / PUT | `/api/posts/{id}/tags` | attach / detach / sync | `attachTags` / `detachTags`, bez nich `update` |
| POST | `/api/posts/actions/{akcja}` | akcja masowa (`ids` i `fields` w body) | `canRun` akcji albo `update` per rekord |
| POST | `/api/posts/{id}/actions/{akcja}` | akcja na rekordzie (`fields` w body) | `canRun` akcji albo `update` |
| GET | `/api/posts/export.csv` | eksport CSV (te same filtry co lista) | `export`, bez tej metody `viewAny` |
| GET | `/api/posts/metrics/{metryka}` | wynik metryki (`range` w dniach) | `viewAny` + `canSee` metryki |
| GET | `/api/mosaic/search` | globalne wyszukiwanie po zasobach | `viewAny` per zasób |
| GET | `/api/mosaic/schema` | schemat zasobów | per zasób |
| GET | `/api/mosaic/openapi.json` | specyfikacja OpenAPI 3.1 | uwierzytelniony użytkownik |
| GET | `/api/mosaic/health` | health check | publiczny |

### Parametry listy

```
GET /api/posts
  ?filter[status]=draft                 równość
  &filter[status]=draft,review          IN
  &filter[published_at][gte]=2026-01-01 operatory: eq, neq, gt, gte, lt, lte, in, nin, null, like
  &filter[author]=12                    relacja BelongsTo po kluczu
  &search=laravel                       pola searchable, także przez relacje
  &sort=-published_at,title             minus = malejąco
  &include=author,tags                  relacje z whitelisty, eager loading
  &fields[posts]=id,title,status        wybór pól (sparse fieldsets)
  &abilities=1                          _abilities w każdym rekordzie (uprawnienia użytkownika)
  &page[number]=2&page[size]=25         paginacja stronicowa
  &page[cursor]=eyJpZCI6MTB9&page[size]=25   paginacja kursorowa
```

Nieznany filtr, sort, include albo pole kończy się 400 z listą dozwolonych wartości, a nie cichym zignorowaniem.

### Odpowiedzi

Lista:

```json
{
  "data": [
    {
      "id": 1,
      "title": "Hello",
      "status": "draft",
      "published_at": "2026-12-01T10:00:00Z",
      "author": { "id": 12, "name": "Ada" }
    }
  ],
  "meta": { "current_page": 1, "per_page": 25, "total": 134, "last_page": 6 },
  "links": { "first": "…?page[number]=1", "prev": null, "next": "…?page[number]=2", "last": "…?page[number]=6" }
}
```

Kursorowa: `meta` zawiera `per_page`, `next_cursor`, `prev_cursor`, bez `total`.

Pojedynczy rekord: `{ "data": { … } }`. Utworzenie: 201 z `data`. Usunięcie: 204.

Błędy:

| Status | Kiedy | Treść |
| --- | --- | --- |
| 400 | niedozwolony filtr / sort / include / pole | `{ "message": "...", "errors": { "sort": ["..."] } }` |
| 401 | brak uwierzytelnienia | standard Laravela |
| 403 | Policy odmówiła | standard Laravela |
| 404 | nieznany zasób lub rekord | standard Laravela |
| 422 | walidacja | standard Laravela: `message` + `errors` per pole |
| 429 | rate limit | standard Laravela |

## Porównanie

| | Mosaic | Filament | Laravel Nova | Orion | spatie/laravel-query-builder |
| --- | --- | --- | --- | --- | --- |
| Model opisany raz | tak | tak (panel) | tak (panel) | częściowo (kontroler) | nie |
| REST API do własnego frontu | tak | nie | nie (prywatne API panelu) | tak | tylko warstwa zapytań |
| OpenAPI | 3.1 z definicji | nie | nie | tak | nie |
| Typy TS i klient | tak, z hookami TanStack Query | nie | nie | nie | nie |
| Panel | React (Tessera), Inertia lub SPA | Livewire | Vue (Inertia) | nie | nie |
| Licencja | MIT | MIT | płatna | MIT | MIT |

Wyróżnik: jedna definicja daje jednocześnie publiczne API, kontrakt (OpenAPI i typy) oraz panel. Filament i Nova to panele bez publicznego API, Orion i spatie/query-builder to API bez panelu i bez typów dla frontu. W Mosaic panel jest zwykłym klientem API, więc wszystko, co umie panel, umie też aplikacja mobilna albo własny frontend.

## Bezpieczeństwo

- **Mass assignment tylko przez pola.** Zapis bierze wyłącznie zwalidowane wartości zadeklarowanych, widocznych i nie-`readonly` pól, każde pole ustawia swój atrybut (`setAttribute`, relacja przez `associate`). `$fillable` modelu nie ma wpływu na API, a pola spoza definicji (np. `id`, `created_at`, surowe `author_id`) są ignorowane.
- **Whitelisty.** Filtry, sorty, `include`, `fields` i akcje istnieją tylko, jeśli są zadeklarowane w zasobie. Nieznane wartości dają 400.
- **Limity.** `page[size]` ograniczony przez `mosaic.pagination.max_size` (domyślnie 100), limit głębokości `include`, limit długości `search`, limit rekordów w akcji masowej i eksporcie (eksport strumieniowany, `lazy()`).
- **Autoryzacja na każdym endpoincie.** Każda akcja kontrolera woła Policy; brak Policy dla modelu oznacza odmowę (konfigurowalne tylko jawnie). Akcje masowe sprawdzają uprawnienie dla każdego rekordu.
- **Autoryzacja per pole.** `canSee` / `canUpdate` na polach; ukryte pole nie trafia do odpowiedzi, schematu, filtrów, sortów ani zapisu.
- **Relacje.** `include` i relacje zagnieżdżone sprawdzają `viewAny` zasobu docelowego i stosują jego scope'y.
- **N+1.** Eager loading wyliczany z `include` i pól listy; testy z `Model::preventLazyLoading()` i asercją liczby zapytań.
- **Search i filtry** wyłącznie przez query builder z bindowaniem, nazwy kolumn tylko z definicji pól.
- **Eksport CSV** z ochroną przed CSV injection (prefiks `'` dla `=`, `+`, `-`, `@`, tabulatora i CR, poza liczbami).
- **Pliki.** Zapis tylko z uploadu (ścieżka podana jako tekst → 422), nazwy plików generowane przez Laravela, typy przez `acceptedTypes()` (rozszerzenie i MIME) i `maxSize()`; prywatne dyski przez podpisane `temporaryUrl()`.
- **Multi-tenancy.** Tenant ustalany przed kontrolerem i autoryzowany przez `view` Policy modelu tenanta; każde zapytanie zasobu (także w walidacji kluczy obcych, relacjach i wyszukiwaniu) przechodzi przez `applyScopes()`; tenant nowych rekordów ustawiany po stronie serwera; rekord innego tenanta daje 404.
- **Uwierzytelnianie.** Logowanie i 2FA przez Fortify z limitami `login` / `two-factor`; operacje 2FA wymagają świeżego potwierdzenia hasła (423 → modal w panelu); kody QR renderowane jako obraz, bez wstrzykiwania SVG do DOM.
- **Sanctum.** Tryb SPA wymaga `statefulApi()`, CSRF i poprawnych `SANCTUM_STATEFUL_DOMAINS`; tokeny z abilities mapowanymi na akcje zasobów.

## Ryzyka

| Ryzyko | Ograniczenie |
| --- | --- |
| Zakres porównywalny z Filament/Nova | twarde etapy, headless po Etapie 1, panel dopiero po kontrakcie |
| Rozjazd PHP ↔ TS | typy i klient zawsze generowane ze schematu, test kontraktu w CI na `apps/demo` (OpenAPI i typy TS sprawdzane na prawdziwych odpowiedziach) |
| OpenAPI pokazuje wszystkie pola (także z `canSee`) każdemu zalogowanemu | dokument opisuje kontrakt, nie dane; endpoint można wyłączyć (`mosaic.openapi.enabled`) i generować plik w CI przez `mosaic:openapi` |
| Wydajność list i eksportu | eager loading z definicji, paginacja kursorowa, strumieniowanie CSV, testy liczby zapytań |
| Złożoność autoryzacji pól | jedna ścieżka filtrowania pól używana przez serializację, schemat, zapis i query |
| Zasób bez kolumny tenanta przy włączonym multi-tenancy | zasoby są zawężane domyślnie (`$tenantScoped = true`), więc brak kolumny kończy się błędem SQL zamiast wyciekiem danych; zasoby globalne ustawiają `$tenantScoped = false` świadomie |
| Akcja masowa na wielu rekordach w jednym żądaniu | limit `mosaic.actions.max_records`; długie akcje mają kolejkować joby w `handle` (kolejkowane akcje po 1.0) |
| Zależność od Tessery | własna biblioteka, wersje z npm, lokalny `link:` tylko do pracy równoległej |
| Szybkie wydania Laravela | wsparcie aktualnej wersji major, CI na najnowszym 13.x |
| Dwa tryby panelu | wspólne komponenty, różnią się tylko adapter routera i sesji; e2e Playwright pokrywa oba |
| Koszt `_abilities` na długich listach | opt-in parametrem, 4–5 sprawdzeń Policy na rekord bez zapytań w typowych Policy; panel pyta tylko o bieżącą stronę |
| Akcja masowa „zaznacz wszystko” | panel działa na zaznaczonych wierszach strony; akcje po filtrach wymagałyby zmiany API (po 1.0) |

## Etapy

### Etap 0 — fundament

- [x] Monorepo: pnpm workspace (JS), Composer (`packages/laravel`, `apps/demo`), `.editorconfig`, `.gitignore`, MIT
- [x] `PLAN.md`, `CLAUDE.md`, `AGENTS.md`, `README.md`
- [x] Narzędzia jakości: Biome, TypeScript strict, Vitest, Pint, Larastan `max`, Pest
- [x] Szkielet `mosaickit/laravel`: provider, config, trasy pod prefiksem, `Resource`, `Field`, rejestr, health i schemat z testami
- [x] Szkielety `@mosaickit/client` i `@mosaickit/react` (build, typy, testy), Tessera z npm
- [x] `apps/demo`: sklep (kategorie, tagi, produkty, klienci, zamówienia, pozycje), migracje, fabryki, seeder, Sanctum
- [x] `pnpm check`, `pnpm dev`, GitHub Actions CI

### Etap 1 — rdzeń API (headless)

- [x] `Resource`: model, `uriKey`, etykiety, `query()` jako scope, `$title`, `$defaultSort`, `$perPage`, autodiscovery i rejestracja (`Mosaic::resources`, `Mosaic::resourcesIn`)
- [x] Pola: `Id`, `Text`, `Textarea`, `Number` (z `integer()`), `Boolean`, `Enum`, `Date`, `DateTime`, `Markdown`, `Email`, `Password`, `BelongsTo` (zapis po kluczu)
- [x] Widoczność pól: index / detail / creation / update, `canSee`, `readonly` (bool lub closure), wartości domyślne (wartość lub closure)
- [x] Walidacja z pól, osobno create i update (`required` → `sometimes|required` przy PATCH), `unique` z ignorowaniem bieżącego rekordu, własne `rules` / `creationRules` / `updateRules`
- [x] CRUD: index, show, store (201 + `Location`), update, destroy (204)
- [x] Policies na każdym endpoincie, odmowa przy braku Policy, autoryzacja `include` przez `viewAny` zasobu docelowego
- [x] Paginacja stronicowa i kursorowa, limity rozmiaru strony
- [x] Sortowanie, filtry z operatorami, wyszukiwanie (także przez relacje), `include`, `fields`
- [x] Spójne błędy 400 / 422, testy liczby zapytań (N+1)
- [x] Zasoby i Policies demo dla sklepu, `make:mosaic-resource`
- [x] Testy Pest dla każdego endpointu i każdego typu pola

### Etap 2 — relacje i akcje

- [x] `HasMany`, `BelongsToMany`, `MorphTo`, `MorphMany`; relacje zagnieżdżone `/{id}/{relation}`
- [x] Attach / detach / sync z polami pivota
- [x] Akcje pojedyncze i masowe z polami formularza, potwierdzeniem i wynikiem (komunikat, przekierowanie, plik)
- [x] Soft deletes: filtr `trashed`, restore, force delete
- [x] Pliki i obrazy: dysk / S3, podpisane URL-e
- [ ] Integracja ze spatie/laravel-medialibrary (opcjonalna, odłożona po 1.0, patrz Decyzje Etapu 2)
- [x] Eksport CSV strumieniowany, te same filtry i uprawnienia co lista

### Etap 3 — kontrakt

- [x] Endpoint schematu z polami, regułami, filtrami, sortami, include, akcjami i uprawnieniami użytkownika
- [x] OpenAPI 3.1 (`mosaic:openapi`, endpoint `/api/mosaic/openapi.json`), walidacja specyfikacji w CI
- [x] Generator typów TS ze schematu (CLI w `@mosaickit/client`)
- [x] Klient: CRUD, filtry, paginacja, akcje, błędy 422 typowane per pole
- [x] Hooki TanStack Query: listy, rekord, mutacje z invalidacją, infinite query dla kursora
- [x] Test kontraktu: wygenerowane typy z `apps/demo` kompilują się i zgadzają z odpowiedziami

### Etap 4 — panel React

- [x] Layout i nawigacja z zasobów (Tessera: AppShell, Sidebar, Breadcrumbs)
- [x] Listy na DataGrid w trybie serwerowym: sort, filtry, wyszukiwanie, paginacja, wybór kolumn, akcje masowe
- [x] Formularze z pól z walidacją 422 przypiętą do pól
- [x] Relacje: Combobox z wyszukiwaniem po API, listy zagnieżdżone, attach/detach
- [x] Akcje z modalem potwierdzenia i polami
- [x] Uprawnienia per rekord (`abilities=1`, `_abilities` w rekordach) dla przycisków edycji, usuwania i przywracania
- [x] Tryb Inertia (osadzony w Laravelu) i tryb SPA (Sanctum)
- [x] Testy komponentów (Vitest) i e2e na `apps/demo` (Playwright)

### Etap 5 — dashboardy i reszta

- [x] Widżety i metryki (wartość, trend, wykres) deklarowane w PHP
- [x] Globalne wyszukiwanie (CommandPalette) po zasobach
- [x] Logowanie, reset hasła i 2FA przez Fortify
- [x] Multi-tenancy (scope tenanta w zasobach i trasach)
- [x] i18n PL / EN (backend i panel)
- [x] Motywy z edytora Tessery

### Etap 6 — wydanie 1.0

- [x] Dokumentacja w `apps/docs` (instalacja, zasoby, pola, API, panel, bezpieczeństwo, przepisy)
- [x] Starter kit (Laravel + Mosaic + panel)
- [ ] Demo na aiodeploy
- [x] Changesets, CHANGELOG i workflow wydania
- [x] Publikacja `mosaickit/laravel` na Packagist i `@mosaickit/*` na npm (1.0.0, 7.12.2026)
