import type { ColumnFilterValue, DataGridOption, ValidationMessage } from "@tesseraui/react";
import type { AuthLabels, PanelLabels } from "../labels.ts";

const rules = new Intl.PluralRules("pl");

function plural(count: number, one: string, few: string, many: string): string {
  const category = rules.select(count);
  return category === "one" ? one : category === "few" ? few : many;
}

function rows(count: string): string {
  return plural(Number(count.replace(/\D/g, "")), "wiersz", "wiersze", "wierszy");
}

function formatBound(value: unknown): string {
  return value instanceof Date ? value.toLocaleDateString("pl-PL") : String(value);
}

function filterValue(filter: ColumnFilterValue, options?: readonly DataGridOption[]): string {
  switch (filter.type) {
    case "text":
      return `${filter.operator === "notContains" ? "nie " : ""}„${filter.value}”`;
    case "range":
      if (filter.min !== undefined && filter.max !== undefined) {
        return `${formatBound(filter.min)} – ${formatBound(filter.max)}`;
      }
      return filter.min !== undefined
        ? `≥ ${formatBound(filter.min)}`
        : `≤ ${formatBound(filter.max)}`;
    case "set": {
      const label = (value: unknown): string =>
        options?.find((option) => Object.is(option.value, value))?.label ?? String(value);
      const shown = filter.values.slice(0, 2).map(label).join(", ");
      const more = filter.values.length > 2 ? ` +${filter.values.length - 2}` : "";
      return `${filter.exclude === true ? "nie " : ""}${shown}${more}`;
    }
    default:
      return String((filter as { value?: unknown }).value);
  }
}

const dateValidation: ValidationMessage = (error, details) => {
  switch (error) {
    case "badInput":
      return "Wpisz poprawną datę.";
    case "incomplete":
      return "Uzupełnij wszystkie części daty.";
    case "rangeUnderflow":
      return `Wybierz ${details.min ?? ""} lub później.`;
    case "rangeOverflow":
      return `Wybierz ${details.max ?? ""} lub wcześniej.`;
    case "unavailable":
      return "Ta data jest niedostępna.";
  }
};

const calendar = {
  previousMonth: "Poprzedni miesiąc",
  nextMonth: "Następny miesiąc",
  previousYear: "Poprzedni rok",
  nextYear: "Następny rok",
  previousYears: "Poprzednie 12 lat",
  nextYears: "Następne 12 lat",
  chooseMonth: "Wybierz miesiąc i rok",
  chooseYear: "Wybierz rok",
  today: "Dziś",
  week: "Tydzień",
  weekShort: "Tydz.",
  unavailable: "niedostępne",
  selectEndDate: "Wybierz datę końcową",
  months: (year: string) => `Miesiące roku ${year}`,
  years: "Lata",
  empty: "Puste",
};

export const plLabels: PanelLabels = {
  navigation: "Menu główne",
  resources: "Zasoby",
  home: "Pulpit",
  homeDescription: "Wybierz zasób do zarządzania.",
  noResources: "Brak dostępnych zasobów",
  notFound: "Nie znaleziono strony",
  notFoundDescription: "Ta strona nie istnieje albo nie masz do niej dostępu.",
  loadError: "Nie udało się wczytać danych.",
  retry: "Spróbuj ponownie",
  create: (singular) => `Dodaj: ${singular.toLocaleLowerCase("pl")}`,
  edit: "Edytuj",
  delete: "Usuń",
  restore: "Przywróć",
  forceDelete: "Usuń trwale",
  save: "Zapisz",
  cancel: "Anuluj",
  confirm: "Potwierdź",
  run: "Uruchom",
  export: "Eksportuj CSV",
  yes: "Tak",
  no: "Nie",
  empty: "—",
  trashed: "Usunięte rekordy",
  trashedOptions: { without: "Ukryj usunięte", with: "Pokaż usunięte", only: "Tylko usunięte" },
  deleteTitle: (title) => `Usunąć „${title}”?`,
  deleteDescription: "Rekord zostanie usunięty.",
  forceDeleteDescription: "Rekord zostanie usunięty na zawsze. Tej operacji nie można cofnąć.",
  created: (singular) => `Dodano: ${singular.toLocaleLowerCase("pl")}`,
  saved: () => "Zapisano zmiany",
  deleted: (singular) => `Usunięto: ${singular.toLocaleLowerCase("pl")}`,
  restored: (singular) => `Przywrócono: ${singular.toLocaleLowerCase("pl")}`,
  validationFailed: "Popraw zaznaczone pola.",
  requestFailed: "Coś poszło nie tak. Spróbuj ponownie.",
  forbidden: "Nie masz uprawnień do tej operacji.",
  attach: "Dołącz",
  attachTitle: (label) => `Dołącz: ${label.toLocaleLowerCase("pl")}`,
  detach: "Odłącz",
  detachTitle: (count) => `Odłączyć ${count} ${plural(count, "rekord", "rekordy", "rekordów")}?`,
  attached: (count) => `Dołączono: ${count}`,
  detached: (count) => `Odłączono: ${count}`,
  records: "Rekordy",
  search: "Szukaj",
  dropFile: "Upuść plik tutaj albo",
  browseFiles: "wybierz z dysku",
  removeFile: "Usuń plik",
  currentFile: "Obecny plik",
  morphType: "Typ",
  passwordHint: "Zostaw puste, aby zachować obecne hasło.",
  actions: "Akcje",
  selectedOnPage: "Akcje dotyczą zaznaczonych wierszy na tej stronie.",
  metrics: "Wskaźniki",
  metricRange: "Okres",
  lastDays: (days) =>
    days === 1 ? "Ostatni dzień" : `Ostatnie ${days} ${plural(days, "dzień", "dni", "dni")}`,
  allTime: "Cały okres",
  previousPeriod: "względem poprzedniego okresu",
  noData: "Brak danych",
  openSearch: "Szukaj",
  searchPlaceholder: "Szukaj rekordów albo przejdź do zasobu…",
  searchTitle: "Wyszukiwanie",
  searchLoading: "Szukam…",
  noSearchResults: (search) => `Nic nie znaleziono dla „${search}”`,
  account: "Konto",
  signOut: "Wyloguj",
  profile: "Profil",
  name: "Imię i nazwisko",
  email: "E-mail",
  changePassword: "Zmiana hasła",
  currentPassword: "Obecne hasło",
  newPassword: "Nowe hasło",
  passwordConfirmation: "Powtórz nowe hasło",
  passwordUpdated: "Hasło zostało zmienione",
  confirmPasswordTitle: "Potwierdź hasło",
  confirmPasswordDescription: "Potwierdź hasło przed zmianą ustawień bezpieczeństwa.",
  twoFactor: "Weryfikacja dwuetapowa",
  twoFactorDescription:
    "Przy logowaniu proś o kod z aplikacji uwierzytelniającej, np. 1Password albo Google Authenticator.",
  twoFactorOn: "Włączona",
  twoFactorOff: "Wyłączona",
  twoFactorEnabled: "Weryfikacja dwuetapowa jest włączona",
  twoFactorScan: "Zeskanuj kod QR w aplikacji uwierzytelniającej i wpisz 6-cyfrowy kod.",
  twoFactorQrCode: "Kod QR dla aplikacji uwierzytelniającej",
  twoFactorSetupKey: "Klucz konfiguracji",
  twoFactorCode: "Kod uwierzytelniający",
  enableTwoFactor: "Włącz",
  disableTwoFactor: "Wyłącz",
  recoveryCodes: "Kody odzyskiwania",
  recoveryCodesHint:
    "Zapisz kody odzyskiwania w bezpiecznym miejscu. Każdy z nich pozwala raz się zalogować, jeśli stracisz urządzenie.",
  showRecoveryCodes: "Pokaż kody odzyskiwania",
  regenerateRecoveryCodes: "Wygeneruj nowe kody",
  showPassword: "Pokaż hasło",
  breadcrumbs: "Ścieżka nawigacji",
  close: "Zamknij",
  notifications: "Powiadomienia",
  dismissNotification: "Zamknij powiadomienie",
  undo: "Cofnij",
  increase: "Zwiększ",
  decrease: "Zmniejsz",
  sidebar: { collapse: "Zwiń menu", expand: "Rozwiń menu", open: "Otwórz menu" },
  appearance: "Motyw",
  appearances: { system: "Systemowy", light: "Jasny", dark: "Ciemny" },
  tessera: {
    dataGrid: {
      search: "Szukaj",
      searchPlaceholder: "Szukaj",
      selected: (count) => `Zaznaczono: ${count}`,
      selectAll: (count) => `Zaznacz wszystkie (${count})`,
      clearSelection: "Wyczyść zaznaczenie (Esc)",
      filteredBy: "Filtry",
      removeFilter: (column, value) => `Usuń filtr ${column} ${value}`,
      clearAll: "Wyczyść wszystko",
      rowCount: (shown, total, filtered) =>
        filtered ? `${shown} z ${total} ${rows(total)}` : `${shown} ${rows(shown)}`,
      visibleRange: (first, last) => `wiersze ${first}–${last}`,
      filterValue,
      groupedBy: "Grupowanie",
      removeGrouping: (column) => `Przestań grupować po ${column}`,
      exportCsv: "Eksportuj",
      exportScopes: {
        view: (count) => `Bieżący widok (${count})`,
        all: (count) => `Wszystkie wiersze (${count})`,
        selected: (count) => `Zaznaczone wiersze (${count})`,
        page: (count) => `Ta strona (${count})`,
      },
      columns: "Kolumny",
      shownColumns: (shown, total) => `${shown}/${total}`,
      showAllColumns: "Pokaż wszystkie",
      resetColumns: "Przywróć kolumny",
      selectPage: "Zaznacz wszystkie wiersze na tej stronie",
      selectAllRows: "Zaznacz wszystkie wiersze",
      selectRow: (label) => `Zaznacz ${label}`,
      loading: "Wczytywanie…",
      cancelLoading: "Anuluj",
      empty: "Brak rekordów",
      emptyFiltered: "Żaden rekord nie pasuje do filtrów",
      emptyFilteredDescription: "Zmień wyszukiwanie albo usuń filtr.",
      clearFilters: "Wyczyść filtry",
      sortLevel: (level) => `poziom sortowania ${level}`,
      ascending: "rosnąco",
      descending: "malejąco",
      sortedBy: (parts) => `Sortowanie: ${parts}`,
      thenBy: "następnie",
      unsorted: "Bez sortowania",
      filtered: "przefiltrowano",
      editFilter: (column) => `Edytuj filtr kolumny ${column}`,
      resizeColumn: (column) => `Zmień szerokość kolumny ${column}`,
      movedColumn: (column, position, total) =>
        `Przeniesiono ${column}. Pozycja ${position} z ${total}.`,
      expandGroup: (group) => `Rozwiń grupę ${group}`,
      collapseGroup: (group) => `Zwiń grupę ${group}`,
      groupCount: (count) => `${count} ${rows(count)}`,
      summary: "Wszystkie wiersze",
      editCell: (column, row) => `${column} dla ${row}`,
      invalidNumber: "Wpisz liczbę.",
      readOnly: "tylko do odczytu",
      saving: "Zapisywanie…",
      error: "Nie udało się wczytać wierszy",
      errorDescription: "Sprawdź połączenie i spróbuj ponownie.",
      errorRefreshing: "Nie udało się odświeżyć. Widzisz ostatnio wczytane wiersze.",
      retry: "Spróbuj ponownie",
      columnMenu: (column) => `Menu kolumny ${column}`,
      sortAscending: "Sortuj rosnąco",
      sortDescending: "Sortuj malejąco",
      clearSort: "Wyłącz sortowanie",
      filter: "Filtruj…",
      pinStart: "Przypnij z lewej",
      pinEnd: "Przypnij z prawej",
      unpin: "Odepnij",
      groupBy: (column) => `Grupuj po ${column}`,
      ungroupBy: (column) => `Przestań grupować po ${column}`,
      autosize: "Dopasuj szerokość",
      hideColumn: "Ukryj kolumnę",
      filterTitle: (column) => `Filtr: ${column}`,
      filterTypes: {
        text: "tekst",
        number: "liczba",
        date: "zakres dat",
        set: "wielokrotny wybór",
      },
      operator: "Operator",
      operators: {
        contains: "zawiera",
        notContains: "nie zawiera",
        equals: "jest równe",
        startsWith: "zaczyna się od",
        endsWith: "kończy się na",
      },
      filterInput: (column, operator) => `${column} ${operator}`,
      min: "Od",
      max: "Do",
      dateRange: "Zakres dat",
      findValue: "Znajdź wartość",
      selectAllValues: "Zaznacz wszystkie",
      selectedOf: (selected, total) => `${selected} z ${total}`,
      emptyValue: "(puste)",
      noValues: "Brak pasujących wartości",
      matchCount: (count) => `Pasujące wiersze: ${count}`,
      histogram: (column) => `Rozkład wartości ${column}`,
      apply: "Zastosuj",
      clear: "Wyczyść",
    },
    commandPalette: {
      title: "Paleta poleceń",
      placeholder: "Szukaj poleceń, stron i rekordów…",
      results: "Wyniki",
      defaultGroup: "Polecenia",
      recent: "Ostatnie",
      loading: "Wczytywanie wyników…",
      noResults: (search) => `Brak wyników dla „${search}”`,
      noResultsHint: "Spróbuj innego słowa albo sprawdź pisownię.",
      navigate: "nawigacja",
      open: "otwórz",
      filterByGroup: "filtruj po grupie",
      closeKey: "esc",
      resultCount: (count) => `${count} ${plural(count, "wynik", "wyniki", "wyników")}`,
      scopedTo: (group) => `Tylko ${group}`,
    },
    stat: {
      direction: { up: "Wzrost", down: "Spadek", flat: "Bez zmian" },
      sentiment: { positive: "dobrze", negative: "źle", warning: "wymaga uwagi", neutral: "" },
      loading: "Wczytywanie",
    },
    combobox: {
      noResults: (query) => (query === "" ? "Brak opcji" : `Brak wyników dla „${query}”`),
      results: (count) => `${count} ${plural(count, "wynik", "wyniki", "wyników")}`,
      loading: "Szukam…",
      error: "Nie udało się wczytać opcji.",
      retry: "Spróbuj ponownie",
      create: (query) => `Dodaj „${query}”`,
      clear: "Wyczyść",
      showOptions: "Pokaż opcje",
      removeTag: (label) => `Usuń ${label}`,
      moreTags: (hidden) => `Pokaż ${hidden.length} więcej: ${hidden.join(", ")}`,
    },
    datePicker: {
      ...calendar,
      openCalendar: "Otwórz kalendarz",
      closeCalendar: "Zamknij kalendarz",
      dialog: "Wybierz datę",
    },
    dateTimePicker: {
      ...calendar,
      openCalendar: "Otwórz wybór daty i godziny",
      closeCalendar: "Zamknij wybór daty i godziny",
      dialog: "Wybierz datę i godzinę",
      time: "Godzina",
      apply: "Zastosuj",
      cancel: "Anuluj",
    },
    dateValidation,
  },
};

export const plAuthLabels: AuthLabels = {
  signInTitle: "Logowanie",
  email: "E-mail",
  password: "Hasło",
  remember: "Zapamiętaj mnie",
  signIn: "Zaloguj się",
  forgotPassword: "Nie pamiętasz hasła?",
  twoFactorTitle: "Weryfikacja dwuetapowa",
  twoFactorDescription: "Wpisz 6-cyfrowy kod z aplikacji uwierzytelniającej.",
  recoveryDescription: "Wpisz jeden z kodów odzyskiwania.",
  code: "Kod uwierzytelniający",
  recoveryCode: "Kod odzyskiwania",
  useRecoveryCode: "Użyj kodu odzyskiwania",
  useAuthenticatorCode: "Użyj kodu z aplikacji",
  verify: "Zweryfikuj",
  forgotTitle: "Reset hasła",
  forgotDescription: "Podaj e-mail, a wyślemy link do ustawienia nowego hasła.",
  sendResetLink: "Wyślij link",
  backToSignIn: "Wróć do logowania",
  resetTitle: "Ustaw nowe hasło",
  newPassword: "Nowe hasło",
  passwordConfirmation: "Powtórz hasło",
  resetPassword: "Zmień hasło",
  passwordReset: "Hasło zostało zmienione.",
  confirmTitle: "Potwierdź hasło",
  confirmDescription: "To chroniona część aplikacji. Potwierdź hasło, aby kontynuować.",
  confirm: "Potwierdź",
  requestFailed: "Coś poszło nie tak. Spróbuj ponownie.",
  showPassword: "Pokaż hasło",
};
