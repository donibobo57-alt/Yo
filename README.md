# Yo — bot Discord (JavaScript)

Démarrage local avec Node.js 20.11+.

## Installation
1. Installe Node.js.
2. Télécharge/clône ce dépôt.
3. Lance `npm install`.
4. Copie `.env.example` vers `.env`.
5. Renseigne `DISCORD_TOKEN`, `CLIENT_ID`, éventuellement `GUILD_ID`. Ne partage jamais le token.
6. Dans le portail développeur Discord, active l'intent **Message Content** pour les commandes privées par préfixe.
7. Publie les slash commands avec `npm run register`.
8. Lance le bot avec `npm start`.

## Commandes slash incluses
- `/help`, `/ping`
- `/ban membre raison`
- `/kick membre raison`
- `/timeout membre minutes raison`

Les commandes de modération sont limitées par les permissions Discord, les permissions du bot et la hiérarchie des rôles. Les réponses de modération sont éphémères.

## Commandes privées
Seul l'identifiant `OWNER_ID` peut déclencher le gestionnaire privé :
- `.help`
- `.panel`
- `.say ID_SALON message`
- `.prefix nouveau`
- `.status texte`

Les réponses de contrôle sont envoyées en DM. `.say` est une action explicitement publique dans le salon choisi. Les boutons du panel vérifient également l'identifiant du propriétaire.

## Hébergement
Sans Render, le bot tourne sur la machine où tu exécutes `npm start`. Il sera hors ligne lorsque cette machine ou le processus Node.js s'arrête. Un dépôt GitHub ne fait pas tourner le bot à lui seul.

## Sécurité
- Le token reste dans `.env` et n'est jamais commité.
- Ne donne pas le token à quelqu'un.
- L'identifiant propriétaire est une configuration, pas un secret d'authentification à lui seul : protège aussi ton compte Discord et ton environnement.
