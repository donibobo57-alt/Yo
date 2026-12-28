require('dotenv').config();
const { REST, Routes } = require('discord.js');
const commands = require('./commands');

const { DISCORD_TOKEN, CLIENT_ID, GUILD_ID } = process.env;
if (!DISCORD_TOKEN || !CLIENT_ID) {
  console.error('Il manque DISCORD_TOKEN ou CLIENT_ID dans le fichier .env.');
  process.exit(1);
}

const rest = new REST({ version: '10' }).setToken(DISCORD_TOKEN);
(async () => {
  try {
    const route = GUILD_ID
      ? Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID)
      : Routes.applicationCommands(CLIENT_ID);
    await rest.put(route, { body: commands.map(command => command.toJSON()) });
    console.log(GUILD_ID ? 'Commandes publiées sur le serveur de test.' : 'Commandes globales publiées.');
  } catch (error) {
    console.error('Échec de publication des commandes :', error);
    process.exitCode = 1;
  }
})();