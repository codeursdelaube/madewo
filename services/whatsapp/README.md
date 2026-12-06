# Service WhatsApp de Madéwo (Baileys)

Petit serveur qui garde un numéro WhatsApp connecté (comme un « appareil lié ») et envoie
les invitations et rappels automatiques des mariages **Premium**. L'app Madéwo (Vercel)
l'appelle par HTTP ; il doit tourner sur une machine **toujours allumée** (VPS, Railway,
Render, Fly.io…), car Vercel coupe les fonctions après chaque requête.

> **Numéro dédié obligatoire.** Baileys utilise le protocole de WhatsApp Web, non officiel.
> WhatsApp peut bloquer un numéro qui envoie beaucoup de messages : utilisez un numéro
> réservé à Madéwo, jamais votre numéro personnel. Le service espace les envois (4 à 6 s).

## Déployer (Docker)

```bash
docker build -t madewo-whatsapp services/whatsapp
docker run -d --name madewo-whatsapp --restart unless-stopped \
  -p 8080:8080 -v madewo-wa:/data \
  -e WHATSAPP_SERVICE_TOKEN='<long jeton aléatoire, 24 caractères ou plus>' \
  madewo-whatsapp
```

- Le volume `/data` garde la session : sans lui, il faut relier le numéro à chaque redémarrage.
- Mettez le service derrière HTTPS (Caddy, Nginx, ou le HTTPS de l'hébergeur).
- Le dossier de session vaut une clé privée : ne le partagez pas, ne le versionnez pas.

## Relier le numéro

Avec le jeton (`TOKEN`) et l'adresse du service (`URL`) :

- **Par code** : `curl -X POST $URL/pair -H "Authorization: Bearer $TOKEN" -H 'content-type: application/json' -d '{"phone":"22890123456"}'`
  puis, sur le téléphone du numéro dédié : WhatsApp → Appareils connectés → Connecter un
  appareil → « Connecter avec un numéro de téléphone » → saisir le code.
- **Par QR code** : ouvrir `$URL/qr` avec l'en-tête d'autorisation (ex. `curl … -o qr.png`)
  et le scanner depuis Appareils connectés.
- Vérifier : `curl $URL/status -H "Authorization: Bearer $TOKEN"` → `"state":"open"`.

## Brancher Madéwo

Dans Vercel (Production) : `WHATSAPP_SERVICE_URL=https://…` et `WHATSAPP_SERVICE_TOKEN=<le même jeton>`,
plus `CRON_SECRET=<autre jeton aléatoire>` pour les rappels quotidiens (6 h UTC). Redéployer.

## API

| Méthode | Chemin | Rôle |
| --- | --- | --- |
| GET | `/health` | Vivant (sans jeton) |
| GET | `/status` | `{ state: open | connecting | close, me }` |
| POST | `/pair` `{phone}` | Code d'appairage |
| GET | `/qr` | QR code de connexion (PNG) |
| POST | `/send` `{phone, text}` | Envoi d'un texte (file d'attente, envois espacés) |

Toutes les routes sauf `/health` exigent `Authorization: Bearer <WHATSAPP_SERVICE_TOKEN>`.
