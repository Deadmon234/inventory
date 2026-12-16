# Configurer l’envoi des e-mails

L’API utilise SMTP pour envoyer les liens de récupération de mot de passe, les notifications d’incident et de maintenance, ainsi que les courriels de bienvenue des employés, stagiaires et utilisateurs. Les nouveaux messages HTML sont conçus avec le logo `Logo PeeX Inventory moderne.png` et les couleurs PEEX (vert et jaune-vert). Les messages sont d’abord conservés dans la file `EmailOutbox`; si SMTP n’est pas disponible, le worker retente l’envoi et conserve l’état d’échec.

Lorsqu’un compte utilisateur est créé, le courriel contient un lien sécurisé à usage unique, valide 30 minutes, pour définir son mot de passe. Aucun mot de passe n’est envoyé par e-mail. Pour envoyer les courriels de bienvenue aux employés et stagiaires, leur adresse e-mail est obligatoire à la création.

Le logo est chargé depuis `FRONTEND_URL/Logo%20PeeX%20Inventory%20moderne.png`; cette URL doit être accessible depuis les clients de messagerie des destinataires.

## 1. Récupérer les paramètres du fournisseur

Dans la console de votre fournisseur de messagerie, récupérez le serveur SMTP, le port, le mode de chiffrement, le nom d’utilisateur et le mot de passe d’application. Le fournisseur doit autoriser l’adresse utilisée comme expéditeur.

Valeurs courantes, à confirmer auprès du fournisseur :

- Port `465` : connexion TLS directe, généralement `SMTP_SECURE=true`.
- Port `587` : connexion avec STARTTLS, généralement `SMTP_SECURE=false`.
- L’authentification est facultative pour l’application, mais `SMTP_USER` et `SMTP_PASSWORD` doivent être renseignés ensemble.

Pour Gmail, utilisez `smtp.gmail.com`, le port `587` et `SMTP_SECURE=false`. `SMTP_USER` doit être le compte Google et `SMTP_PASSWORD` un mot de passe d’application Google (la validation en deux étapes doit être activée); le mot de passe Google habituel ne convient pas. `MAIL_FROM` doit correspondre à ce compte ou à un alias d’expédition Gmail autorisé.

## 2. Renseigner l’environnement backend

Ajouter ces paramètres à `backend/.env` en local ou aux variables d’environnement du serveur déployé. Les valeurs ci-dessous sont des exemples fictifs, à remplacer par celles du fournisseur :

```dotenv
SMTP_HOST=smtp.example.test
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=compte-smtp@example.test
SMTP_PASSWORD=mot-de-passe-d-application
MAIL_FROM="PEEX Inventory <noreply@example.test>"
MAIL_REPLY_TO=support@example.test
```

`MAIL_REPLY_TO` est facultatif. Lorsqu’il est défini, le bouton « Répondre » du client de messagerie du destinataire adresse sa réponse à cette boîte de support. Utilisez une boîte réellement surveillée et vérifiez que le fournisseur autorise l’adresse `MAIL_FROM`.

Ne placez jamais ces valeurs dans le frontend, dans un fichier versionné ou dans une capture d’écran. N’utilisez pas le mot de passe habituel d’un compte si le fournisseur propose des mots de passe d’application.

## 3. Vérifier l’envoi

1. Redémarrer le backend après avoir changé ses variables d’environnement.
2. Créer un utilisateur, un employé ou un stagiaire, ou déclencher un e-mail de récupération de mot de passe.
3. Vérifier la réception, l’adresse expéditrice et l’adresse de réponse.
4. En cas d’absence de livraison, vérifier les journaux du backend et les paramètres SMTP du fournisseur. Sans `SMTP_HOST` et `MAIL_FROM`, les messages restent en attente; le worker traite ensuite les échecs avec des tentatives espacées.

Les notifications applicatives doivent également être activées dans les paramètres de la plateforme. Les événements d’incident et de maintenance sont envoyés aux destinataires métier; la création d’un compte produit également une notification de bienvenue destinée à son nouveau titulaire.

## Limite concernant les réponses

`MAIL_REPLY_TO` permet aux utilisateurs de répondre à un message depuis leur propre client de messagerie. Le backend PEEX Inventory n’intègre pas encore ces réponses dans la plateforme : il n’y a pas de boîte entrante IMAP ni de webhook de réception/parsing configuré. Pour afficher et traiter les réponses dans l’application, il faudra ajouter une intégration entrante adaptée au fournisseur choisi.
