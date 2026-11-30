import { t, type Dictionary } from "intlayer";

const content = {
  key: "reset-email-preview",
  content: {
    brand: "Stolos",
    preview: t({
      fr: "Aperçu du courriel : aucun message réel n’est envoyé.",
      en: "Email preview: no actual email is sent.",
    }),
    realLink: t({
      fr: "Voir le lien de test sur la page des codes",
      en: "View the test link on the codes page",
    }),
    title: t({ fr: "Réinitialisez votre mot de passe", en: "Reset your password" }),
    action: t({ fr: "Choisir un nouveau mot de passe", en: "Choose a new password" }),
    request: t({
      fr: "Nous avons reçu une demande de réinitialisation du mot de passe de votre compte Stolos. Ce lien expire dans une heure.",
      en: "We received a request to reset the password for your Stolos account. This link expires in one hour.",
    }),
    ignore: t({
      fr: "Si vous n’êtes pas à l’origine de cette demande, vous pouvez ignorer ce message : votre mot de passe reste inchangé.",
      en: "If you did not request this, you can ignore this message: your password will remain unchanged.",
    }),
    copyLink: t({
      fr: "Ou copiez ce lien dans votre navigateur :",
      en: "Or copy this link into your browser:",
    }),
    placeholder: t({
      fr: "[lien personnel de réinitialisation]",
      en: "[personal password reset link]",
    }),
    footer: t({
      fr: "Ceci est un message automatique de Histia. Merci de ne pas y répondre.",
      en: "This is an automated message from Histia. Please do not reply.",
    }),
  },
} satisfies Dictionary;

export default content;
