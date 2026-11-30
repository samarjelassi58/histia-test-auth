import { t, type Dictionary } from "intlayer";

const content = {
  key: "password-reset",
  content: {
    forgotTitle: t({ fr: "Mot de passe oublié ?", en: "Forgot your password?" }),
    forgotHelp: t({ fr: "Saisissez l’adresse courriel de votre compte. Nous vous enverrons un lien pour réinitialiser votre mot de passe.", en: "Enter your account email address. We will send you a link to reset your password." }),
    sentTitle: t({ fr: "Vérifiez votre boîte courriel", en: "Check your inbox" }),
    sentHelp: t({ fr: "Si un compte est associé à cette adresse, vous recevrez un lien pour réinitialiser votre mot de passe. Pensez à vérifier vos courriers indésirables.", en: "If an account is associated with this address, you will receive a password reset link. Check your spam folder too." }),
    email: t({ fr: "Adresse courriel", en: "Email address" }),
    send: t({ fr: "Envoyer le lien", en: "Send link" }),
    resend: t({ fr: "Renvoyer le lien", en: "Resend link" }),
    resendWait: t({ fr: "Renvoyer le lien dans {seconds} s", en: "Resend link in {seconds}s" }),
    back: t({ fr: "Retour à la connexion", en: "Back to sign in" }),
    invalidEmail: t({ fr: "Saisissez une adresse courriel valide.", en: "Enter a valid email address." }),
    rateLimited: t({ fr: "Trop de demandes. Réessayez dans {seconds} secondes.", en: "Too many requests. Try again in {seconds} seconds." }),
    rateLimitedGeneric: t({ fr: "Trop de demandes. Réessayez plus tard.", en: "Too many requests. Please try again later." }),
    genericError: t({ fr: "Une erreur est survenue. Réessayez.", en: "Something went wrong. Please try again." }),
    newTitle: t({ fr: "Créez un nouveau mot de passe", en: "Create a new password" }),
    newHelp: t({ fr: "Choisissez un nouveau mot de passe pour votre compte.", en: "Choose a new password for your account." }),
    password: t({ fr: "Nouveau mot de passe", en: "New password" }),
    confirmation: t({ fr: "Confirmer le mot de passe", en: "Confirm password" }),
    save: t({ fr: "Enregistrer le mot de passe", en: "Save password" }),
    shortPassword: t({ fr: "Le mot de passe doit contenir au moins 8 caractères.", en: "The password must contain at least 8 characters." }),
    mismatch: t({ fr: "Les mots de passe ne correspondent pas.", en: "The passwords do not match." }),
    invalidToken: t({ fr: "Ce lien est invalide ou expiré. Demandez un nouveau lien.", en: "This link is invalid or has expired. Request a new link." }),
    requestNew: t({ fr: "Demander un nouveau lien", en: "Request a new link" }),
    successTitle: t({ fr: "Mot de passe modifié", en: "Password changed" }),
    successHelp: t({ fr: "Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.", en: "You can now sign in with your new password." }),
    showPassword: t({ fr: "Afficher le mot de passe", en: "Show password" }),
    hidePassword: t({ fr: "Masquer le mot de passe", en: "Hide password" }),
  },
} satisfies Dictionary;

export default content;
