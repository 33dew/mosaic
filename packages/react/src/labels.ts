import type {
  ComboboxLabels,
  CommandPaletteLabels,
  DataGridChromeLabels,
  DataGridLabels,
  DatePickerLabels,
  DateTimePickerLabels,
  StatLabels,
  ValidationMessage,
} from "@tesseraui/react";

export interface TesseraLabels {
  dataGrid: Partial<DataGridLabels & DataGridChromeLabels>;
  commandPalette: Partial<CommandPaletteLabels>;
  stat: Partial<StatLabels>;
  combobox: Partial<ComboboxLabels>;
  datePicker: Partial<DatePickerLabels>;
  dateTimePicker: Partial<DateTimePickerLabels>;
  dateValidation: ValidationMessage | null;
}

export interface PanelLabels {
  navigation: string;
  resources: string;
  home: string;
  homeDescription: string;
  noResources: string;
  notFound: string;
  notFoundDescription: string;
  loadError: string;
  retry: string;
  create: (singular: string) => string;
  edit: string;
  delete: string;
  restore: string;
  forceDelete: string;
  save: string;
  cancel: string;
  confirm: string;
  run: string;
  export: string;
  yes: string;
  no: string;
  empty: string;
  trashed: string;
  trashedOptions: { without: string; with: string; only: string };
  deleteTitle: (title: string) => string;
  deleteDescription: string;
  forceDeleteDescription: string;
  created: (singular: string) => string;
  saved: (singular: string) => string;
  deleted: (singular: string) => string;
  restored: (singular: string) => string;
  validationFailed: string;
  requestFailed: string;
  forbidden: string;
  attach: string;
  attachTitle: (label: string) => string;
  detach: string;
  detachTitle: (count: number) => string;
  attached: (count: number) => string;
  detached: (count: number) => string;
  records: string;
  search: string;
  dropFile: string;
  browseFiles: string;
  removeFile: string;
  currentFile: string;
  morphType: string;
  passwordHint: string;
  actions: string;
  selectedOnPage: string;
  metrics: string;
  metricRange: string;
  lastDays: (days: number) => string;
  allTime: string;
  previousPeriod: string;
  noData: string;
  openSearch: string;
  searchPlaceholder: string;
  searchTitle: string;
  searchLoading: string;
  noSearchResults: (search: string) => string;
  account: string;
  signOut: string;
  profile: string;
  name: string;
  email: string;
  changePassword: string;
  currentPassword: string;
  newPassword: string;
  passwordConfirmation: string;
  passwordUpdated: string;
  confirmPasswordTitle: string;
  confirmPasswordDescription: string;
  twoFactor: string;
  twoFactorDescription: string;
  twoFactorOn: string;
  twoFactorOff: string;
  twoFactorEnabled: string;
  twoFactorScan: string;
  twoFactorQrCode: string;
  twoFactorSetupKey: string;
  twoFactorCode: string;
  enableTwoFactor: string;
  disableTwoFactor: string;
  recoveryCodes: string;
  recoveryCodesHint: string;
  showRecoveryCodes: string;
  regenerateRecoveryCodes: string;
  showPassword: string;
  breadcrumbs: string;
  close: string;
  notifications: string;
  dismissNotification: string;
  undo: string;
  increase: string;
  decrease: string;
  sidebar: { collapse: string; expand: string; open: string };
  appearance: string;
  appearances: { system: string; light: string; dark: string };
  tessera: TesseraLabels;
}

export const defaultLabels: PanelLabels = {
  navigation: "Main",
  resources: "Resources",
  home: "Dashboard",
  homeDescription: "Pick a resource to manage.",
  noResources: "No resources available",
  notFound: "Page not found",
  notFoundDescription: "This page does not exist or you cannot open it.",
  loadError: "Could not load the data.",
  retry: "Retry",
  create: (singular) => `New ${singular.toLowerCase()}`,
  edit: "Edit",
  delete: "Delete",
  restore: "Restore",
  forceDelete: "Delete permanently",
  save: "Save",
  cancel: "Cancel",
  confirm: "Confirm",
  run: "Run",
  export: "Export CSV",
  yes: "Yes",
  no: "No",
  empty: "—",
  trashed: "Deleted records",
  trashedOptions: { without: "Hide deleted", with: "Include deleted", only: "Only deleted" },
  deleteTitle: (title) => `Delete ${title}?`,
  deleteDescription: "The record will be deleted.",
  forceDeleteDescription: "The record will be removed for good. This cannot be undone.",
  created: (singular) => `${singular} created`,
  saved: (singular) => `${singular} saved`,
  deleted: (singular) => `${singular} deleted`,
  restored: (singular) => `${singular} restored`,
  validationFailed: "Check the highlighted fields.",
  requestFailed: "Something went wrong. Try again.",
  forbidden: "You are not allowed to do this.",
  attach: "Attach",
  attachTitle: (label) => `Attach ${label.toLowerCase()}`,
  detach: "Detach",
  detachTitle: (count) => `Detach ${count} ${count === 1 ? "record" : "records"}?`,
  attached: (count) => `${count} attached`,
  detached: (count) => `${count} detached`,
  records: "Records",
  search: "Search",
  dropFile: "Drop a file here or",
  browseFiles: "browse files",
  removeFile: "Remove file",
  currentFile: "Current file",
  morphType: "Type",
  passwordHint: "Leave blank to keep the current password.",
  actions: "Actions",
  selectedOnPage: "Actions apply to the selected rows on this page.",
  metrics: "Metrics",
  metricRange: "Period",
  lastDays: (days) => (days === 1 ? "Last day" : `Last ${days} days`),
  allTime: "All time",
  previousPeriod: "vs previous period",
  noData: "No data",
  openSearch: "Search",
  searchPlaceholder: "Search records or go to a resource…",
  searchTitle: "Search",
  searchLoading: "Searching…",
  noSearchResults: (search) => `Nothing found for “${search}”`,
  account: "Account",
  signOut: "Sign out",
  profile: "Profile",
  name: "Name",
  email: "Email",
  changePassword: "Change password",
  currentPassword: "Current password",
  newPassword: "New password",
  passwordConfirmation: "Confirm new password",
  passwordUpdated: "Password updated",
  confirmPasswordTitle: "Confirm your password",
  confirmPasswordDescription: "Confirm your password before changing security settings.",
  twoFactor: "Two-factor authentication",
  twoFactorDescription:
    "Ask for a code from an authenticator app, such as 1Password or Google Authenticator, when signing in.",
  twoFactorOn: "On",
  twoFactorOff: "Off",
  twoFactorEnabled: "Two-factor authentication is on",
  twoFactorScan: "Scan this QR code with your authenticator app, then enter the 6-digit code.",
  twoFactorQrCode: "QR code for the authenticator app",
  twoFactorSetupKey: "Setup key",
  twoFactorCode: "Authentication code",
  enableTwoFactor: "Turn on",
  disableTwoFactor: "Turn off",
  recoveryCodes: "Recovery codes",
  recoveryCodesHint:
    "Store these recovery codes somewhere safe. Each one signs you in once if you lose your device.",
  showRecoveryCodes: "Show recovery codes",
  regenerateRecoveryCodes: "Regenerate recovery codes",
  showPassword: "Show password",
  breadcrumbs: "Breadcrumb",
  close: "Close",
  notifications: "Notifications",
  dismissNotification: "Dismiss notification",
  undo: "Undo",
  increase: "Increase",
  decrease: "Decrease",
  sidebar: { collapse: "Collapse sidebar", expand: "Expand sidebar", open: "Open navigation" },
  appearance: "Theme",
  appearances: { system: "System", light: "Light", dark: "Dark" },
  tessera: {
    dataGrid: {},
    commandPalette: {},
    stat: {},
    combobox: {},
    datePicker: {},
    dateTimePicker: {},
    dateValidation: null,
  },
};

export interface AuthLabels {
  signInTitle: string;
  email: string;
  password: string;
  remember: string;
  signIn: string;
  forgotPassword: string;
  twoFactorTitle: string;
  twoFactorDescription: string;
  recoveryDescription: string;
  code: string;
  recoveryCode: string;
  useRecoveryCode: string;
  useAuthenticatorCode: string;
  verify: string;
  forgotTitle: string;
  forgotDescription: string;
  sendResetLink: string;
  backToSignIn: string;
  resetTitle: string;
  newPassword: string;
  passwordConfirmation: string;
  resetPassword: string;
  passwordReset: string;
  confirmTitle: string;
  confirmDescription: string;
  confirm: string;
  requestFailed: string;
  showPassword: string;
}

export const defaultAuthLabels: AuthLabels = {
  signInTitle: "Sign in",
  email: "Email",
  password: "Password",
  remember: "Remember me",
  signIn: "Sign in",
  forgotPassword: "Forgot your password?",
  twoFactorTitle: "Two-factor authentication",
  twoFactorDescription: "Enter the 6-digit code from your authenticator app.",
  recoveryDescription: "Enter one of your emergency recovery codes.",
  code: "Authentication code",
  recoveryCode: "Recovery code",
  useRecoveryCode: "Use a recovery code",
  useAuthenticatorCode: "Use an authentication code",
  verify: "Verify",
  forgotTitle: "Reset your password",
  forgotDescription: "Enter your email and we will send you a link to choose a new password.",
  sendResetLink: "Send reset link",
  backToSignIn: "Back to sign in",
  resetTitle: "Choose a new password",
  newPassword: "New password",
  passwordConfirmation: "Confirm password",
  resetPassword: "Reset password",
  passwordReset: "Your password has been reset.",
  confirmTitle: "Confirm your password",
  confirmDescription: "This is a secure area. Confirm your password to continue.",
  confirm: "Confirm",
  requestFailed: "Something went wrong. Try again.",
  showPassword: "Show password",
};
