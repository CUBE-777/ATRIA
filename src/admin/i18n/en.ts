/** Admin-area strings. Kept out of src/i18n/locales so the public main bundle does not carry them. */
export const adminEn = {
  title: 'Administration',
  checking: 'Checking your access…',
  unconfigured: {
    title: 'Administration is not available',
    body: 'This version of the site is not connected to its database, so signing in is not possible.',
  },
  login: {
    title: 'Administrator sign-in',
    intro: 'Sign in with the administrator account. Registration is not available.',
    email: 'Email',
    password: 'Password',
    submit: 'Sign in',
    submitting: 'Signing in…',
    backToSite: 'Back to the website',
    errors: {
      emailRequired: 'Enter your email address.',
      emailInvalid: 'Enter a valid email address.',
      passwordRequired: 'Enter your password.',
      invalid: 'Incorrect email or password.',
      rateLimited: 'Too many attempts. Please wait a few minutes and try again.',
      network: 'The server could not be reached. Check your connection and try again.',
      server: 'Something went wrong. Please try again.',
    },
    notices: {
      forbidden: 'This account is not authorized to use the administration area. You have been signed out.',
      expired: 'Your session has expired. Please sign in again.',
      signedOut: 'You have been signed out.',
    },
  },
  verifyError: {
    title: 'Your access could not be verified',
    body: 'The server could not be reached, so access has not been granted. Try again, or sign out.',
  },
  nav: {
    label: 'Administration navigation',
    dashboard: 'Dashboard',
    portfolio: 'Portfolio',
    content: 'Site content',
    soon: 'Not available yet',
  },
  header: {
    signedInAs: 'Signed in as',
    logout: 'Sign out',
    loggingOut: 'Signing out…',
    viewSite: 'View website',
    account: 'Account',
  },
  dashboard: {
    title: 'Dashboard',
    intro:
      'Welcome to the ATRIA administration area. Management tools will be added in later phases; there is nothing to manage here yet.',
    sectionsTitle: 'Planned sections',
    portfolioBody: 'Create, edit and publish projects.',
    contentBody: 'Edit services and site settings.',
    status: 'Not available yet',
  },
  comingSoon: {
    body: 'This section is not available yet. It is planned for a later phase.',
  },
  notFound: {
    title: 'Page not found',
    body: 'This administration page does not exist.',
    back: 'Back to the dashboard',
  },
}

export type AdminTranslations = typeof adminEn
