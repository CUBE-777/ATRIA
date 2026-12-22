import type { AdminTranslations } from './en'

export const adminFr: AdminTranslations = {
  title: 'Administration',
  checking: 'Vérification de votre accès…',
  unconfigured: {
    title: 'L’administration n’est pas disponible',
    body: 'Cette version du site n’est pas reliée à sa base de données ; la connexion est donc impossible.',
  },
  login: {
    title: 'Connexion administrateur',
    intro: 'Connectez-vous avec le compte administrateur. L’inscription n’est pas disponible.',
    email: 'E-mail',
    password: 'Mot de passe',
    submit: 'Se connecter',
    submitting: 'Connexion…',
    backToSite: 'Retour au site',
    errors: {
      emailRequired: 'Saisissez votre adresse e-mail.',
      emailInvalid: 'Saisissez une adresse e-mail valide.',
      passwordRequired: 'Saisissez votre mot de passe.',
      invalid: 'E-mail ou mot de passe incorrect.',
      rateLimited: 'Trop de tentatives. Patientez quelques minutes puis réessayez.',
      network: 'Le serveur est injoignable. Vérifiez votre connexion et réessayez.',
      server: 'Un problème est survenu. Veuillez réessayer.',
    },
    notices: {
      forbidden: 'Ce compte n’est pas autorisé à accéder à l’administration. Vous avez été déconnecté.',
      expired: 'Votre session a expiré. Veuillez vous reconnecter.',
      signedOut: 'Vous avez été déconnecté.',
    },
  },
  verifyError: {
    title: 'Votre accès n’a pas pu être vérifié',
    body: 'Le serveur est injoignable, l’accès n’a donc pas été accordé. Réessayez ou déconnectez-vous.',
  },
  nav: {
    label: 'Navigation de l’administration',
    dashboard: 'Tableau de bord',
    portfolio: 'Portfolio',
    content: 'Contenu du site',
    soon: 'Pas encore disponible',
  },
  header: {
    signedInAs: 'Connecté en tant que',
    logout: 'Se déconnecter',
    loggingOut: 'Déconnexion…',
    viewSite: 'Voir le site',
    account: 'Compte',
  },
  dashboard: {
    title: 'Tableau de bord',
    intro:
      'Bienvenue dans l’espace d’administration d’ATRIA. Les outils de gestion seront ajoutés dans des phases ultérieures ; il n’y a encore rien à gérer ici.',
    sectionsTitle: 'Sections prévues',
    portfolioBody: 'Créer, modifier et publier des projets.',
    contentBody: 'Modifier les services et les paramètres du site.',
    status: 'Pas encore disponible',
  },
  comingSoon: {
    body: 'Cette section n’est pas encore disponible. Elle est prévue pour une phase ultérieure.',
  },
  notFound: {
    title: 'Page introuvable',
    body: 'Cette page d’administration n’existe pas.',
    back: 'Retour au tableau de bord',
  },
}
