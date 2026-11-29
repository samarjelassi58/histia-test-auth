import { t, type Dictionary } from "intlayer";

const content = {
  key: "login",
  content: {
    loginTitle: t({ fr: "Ravi de vous revoir sur Stolos !", en: "Welcome back to Stolos!" }),
    loginSubtitle: t({ fr: "Connectez-vous à votre compte", en: "Sign in to your account" }),
    signupTitle: t({ fr: "Bienvenue sur Stolos !", en: "Welcome to Stolos!" }),
    signupSubtitle: t({ fr: "Créez votre compte", en: "Create your account" }),
    login: t({ fr: "Connexion", en: "Sign in" }),
    signup: t({ fr: "Inscription", en: "Sign up" }),
    loginAction: t({ fr: "Se connecter", en: "Sign in" }),
    signupAction: t({ fr: "S'inscrire", en: "Sign up" }),
    email: t({ fr: "Adresse courriel", en: "Email address" }),
    password: t({ fr: "Mot de passe", en: "Password" }),
    confirmation: t({ fr: "Confirmer le mot de passe", en: "Confirm password" }),
    forgot: t({ fr: "Mot de passe oublié ?", en: "Forgot password?" }),
    forgotUnavailable: t({ fr: "Réinitialisation bientôt disponible", en: "Password reset coming soon" }),
    terms: t({ fr: "Conditions d’utilisation", en: "Terms of use" }),
    privacy: t({ fr: "Politique de confidentialité", en: "Privacy policy" }),
    showPassword: t({ fr: "Afficher le mot de passe", en: "Show password" }),
    hidePassword: t({ fr: "Masquer le mot de passe", en: "Hide password" }),
    invalidEmail: t({ fr: "Saisissez une adresse courriel valide.", en: "Enter a valid email address." }),
    requiredPassword: t({ fr: "Saisissez votre mot de passe.", en: "Enter your password." }),
    shortPassword: t({ fr: "Le mot de passe doit contenir au moins 8 caractères.", en: "The password must contain at least 8 characters." }),
    passwordsMismatch: t({ fr: "Les mots de passe ne correspondent pas.", en: "The passwords do not match." }),
    invalidCredentials: t({ fr: "Adresse courriel ou mot de passe incorrect.", en: "Incorrect email address or password." }),
    emailTaken: t({ fr: "Cette adresse courriel est déjà utilisée.", en: "This email address is already in use." }),
    rateLimited: t({ fr: "Trop de tentatives. Réessayez dans {seconds} secondes.", en: "Too many attempts. Try again in {seconds} seconds." }),
    rateLimitedGeneric: t({ fr: "Trop de tentatives. Réessayez plus tard.", en: "Too many attempts. Try again later." }),
    genericError: t({ fr: "Une erreur est survenue. Réessayez.", en: "Something went wrong. Please try again." }),
    mfaUnavailable: t({ fr: "La vérification en deux étapes n’est pas encore disponible.", en: "Two-step verification is not available yet." }),
    connected: t({ fr: "Vous êtes connecté.", en: "You are signed in." }),
    signOut: t({ fr: "Se déconnecter", en: "Sign out" }),
    signOutError: t({ fr: "Impossible de se déconnecter. Réessayez.", en: "Unable to sign out. Please try again." }),
  },
} satisfies Dictionary;

export default content;
