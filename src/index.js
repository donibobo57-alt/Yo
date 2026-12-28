require('dotenv').config();
const fs = require('node:fs');
const path = require('node:path');
const {
  Client, GatewayIntentBits, Partials, Events, EmbedBuilder,
  ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits
} = require('discord.js');

const { DISCORD_TOKEN, OWNER_ID } = process.env;
if (!DISCORD_TOKEN || !OWNER_ID) {
  console.error('Variables manquantes : ajoute DISCORD_TOKEN et OWNER_ID dans les variables d’environnement du panel d’hébergement. Ne publie jamais ton token.');
  process.exit(1);
}

const configPath = path.join(__dirname, '..', 'config.json');
function readConfig() {
  try { return JSON.parse(fs.readFileSync(configPath, 'utf8')); }
  catch { return { prefix: '.' }; }
}
function saveConfig(config) {
  fs.writeFileSync(configPath, JSON.stringify(config, null, 2));
}
let config = readConfig();

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.DirectMessages, GatewayIntentBits.MessageContent],
  partials: [Partials.Channel, Partials.Message]
});

const privateHelp = new EmbedBuilder()
  .setColor(0x5865F2)
  .setTitle('NOVA • Commandes privées')
  .setDescription('Ces commandes sont réservées à l’identifiant propriétaire configuré.')
  .addFields(
    { name: '`.help`', value: 'Affiche cette aide.' },
    { name: '`.panel`', value: 'Ouvre le panneau privé avec ses boutons.' },
    { name: '`.say ID_SALON message`', value: 'Envoie volontairement un message visible dans le salon choisi.' },
    { name: '`.prefix nouveau`', value: 'Change le préfixe privé (ex. `!` ou `.`).' },
    { name: '`.status texte`', value: 'Change le statut affiché par le bot.' }
  )
  .setFooter({ text: 'Les commandes privées ne sont pas des commandes slash.' });

async function sendOwner(author, payload) {
  try {
    if (typeof payload === 'string') await author.send({ content: payload });
    else if (payload instanceof EmbedBuilder) await author.send({ embeds: [payload] });
    else await author.send(payload);
  } catch (error) {
    console.error('Impossible d’envoyer un DM au propriétaire :', error.message);
  }
}

client.once(Events.ClientReady, readyClient => {
  console.log(`Connecté : ${readyClient.user.tag}`);
  readyClient.user.setPresence({ activities: [{ name: 'gestion du serveur', type: 3 }], status: 'online' });
});

client.on(Events.MessageCreate, async message => {
  if (message.author.bot || message.author.id !== OWNER_ID) return;
  if (!message.content.startsWith(config.prefix)) return;

  const body = message.content.slice(config.prefix.length).trim();
  if (!body) return;
  const [name, ...args] = body.split(/\s+/);
  const command = name.toLowerCase();

  // Toutes les réponses de contrôle partent en DM, même si la commande est saisie dans un salon.
  if (command === 'help') return sendOwner(message.author, privateHelp);

  if (command === 'panel') {
    const embed = new EmbedBuilder()
      .setColor(0x5865F2)
      .setTitle('NOVA CONTROL')
      .setDescription('Panneau privé de contrôle. Seul le compte propriétaire peut utiliser ces boutons.')
      .addFields(
        { name: 'Préfixe actuel', value: `\`${config.prefix}\``, inline: true },
        { name: 'État', value: 'En ligne', inline: true }
      );
    const row = new ActionRowBuilder().addComponents(
      new ButtonBuilder().setCustomId('owner:status').setLabel('État du bot').setStyle(ButtonStyle.Primary),
      new ButtonBuilder().setCustomId('owner:prefix').setLabel('Préfixe actuel').setStyle(ButtonStyle.Secondary)
    );
    return sendOwner(message.author, { embeds: [embed], components: [row] });
  }

  if (command === 'prefix') {
    const next = args[0];
    if (!next || next.length > 3 || /\s/.test(next)) {
      return sendOwner(message.author, 'Utilisation : `' + config.prefix + 'prefix !` (1 à 3 caractères, sans espace).');
    }
    config.prefix = next;
    saveConfig(config);
    return sendOwner(message.author, 'Préfixe privé mis à jour : `' + config.prefix + '`');
  }

  if (command === 'status') {
    const text = args.join(' ').slice(0, 100);
    if (!text) return sendOwner(message.author, 'Utilisation : `' + config.prefix + 'status Mon statut`');
    client.user.setPresence({ activities: [{ name: text, type: 3 }], status: 'online' });
    return sendOwner(message.author, 'Statut du bot mis à jour.');
  }

  if (command === 'say') {
    const channelId = args.shift();
    const text = args.join(' ');
    if (!channelId || !text) return sendOwner(message.author, 'Utilisation : `' + config.prefix + 'say ID_SALON Ton message`');
    const channel = await client.channels.fetch(channelId).catch(() => null);
    if (!channel || !channel.isTextBased() || !channel.send) return sendOwner(message.author, 'Salon introuvable ou non accessible.');
    await channel.send({ content: text.slice(0, 1900), allowedMentions: { parse: [] } });
    return sendOwner(message.author, 'Message envoyé. Il est visible par les personnes autorisées à lire ce salon.');
  }
});

client.on(Events.InteractionCreate, async interaction => {
  try {
    if (interaction.isButton()) {
      if (interaction.user.id !== OWNER_ID || !interaction.customId.startsWith('owner:')) {
        return interaction.reply({ content: 'Action non autorisée.', ...(interaction.inGuild() ? { ephemeral: true } : {}) });
      }
      if (interaction.customId === 'owner:status') {
        return interaction.reply({ content: `Bot en ligne : ${client.user.tag}`, ...(interaction.inGuild() ? { ephemeral: true } : {}) });
      }
      if (interaction.customId === 'owner:prefix') {
        return interaction.reply({ content: `Préfixe privé actuel : ${config.prefix}`, ...(interaction.inGuild() ? { ephemeral: true } : {}) });
      }
    }

    if (!interaction.isChatInputCommand()) return;
    const { commandName } = interaction;

    if (commandName === 'help') {
      return interaction.reply({
        ephemeral: true,
        embeds: [new EmbedBuilder().setColor(0x5865F2).setTitle('Commandes publiques')
          .setDescription('`/ping` • Latence\n`/ban` • Bannir un membre\n`/kick` • Expulser un membre\n`/timeout` • Timeout temporaire')]
      });
    }

    if (commandName === 'ping') {
      return interaction.reply({ content: `Pong ! Latence API : ${Math.round(client.ws.ping)} ms.`, ephemeral: true });
    }
    if (!['ban', 'kick', 'timeout'].includes(commandName)) return;

    if (!interaction.inGuild()) {
      return interaction.reply({ content: 'Cette commande doit être utilisée dans un serveur.', ephemeral: true });
    }

    const target = interaction.options.getMember('membre');
    const reason = interaction.options.getString('raison') || 'Aucune raison précisée.';
    if (!target || !target.manageable) {
      return interaction.reply({ content: 'Ce membre ne peut pas être modéré par le bot (hiérarchie des rôles ou permissions).', ephemeral: true });
    }

    const botMember = interaction.guild.members.me;
    if (commandName === 'ban') {
      if (!interaction.memberPermissions?.has(PermissionFlagsBits.BanMembers) ||
          !botMember?.permissions.has(PermissionFlagsBits.BanMembers)) {
        return interaction.reply({ content: 'Permissions insuffisantes.', ephemeral: true });
      }
      await target.ban({ reason: `${reason} • Par ${interaction.user.tag}` });
      return interaction.reply({ content: `${target.user.tag} a été banni. Raison : ${reason}`, ephemeral: true });
    }

    if (commandName === 'kick') {
      if (!interaction.memberPermissions?.has(PermissionFlagsBits.KickMembers) ||
          !botMember?.permissions.has(PermissionFlagsBits.KickMembers)) {
        return interaction.reply({ content: 'Permissions insuffisantes.', ephemeral: true });
      }
      await target.kick(`${reason} • Par ${interaction.user.tag}`);
      return interaction.reply({ content: `${target.user.tag} a été expulsé. Raison : ${reason}`, ephemeral: true });
    }

    if (commandName === 'timeout') {
      if (!interaction.memberPermissions?.has(PermissionFlagsBits.ModerateMembers) ||
          !botMember?.permissions.has(PermissionFlagsBits.ModerateMembers)) {
        return interaction.reply({ content: 'Permissions insuffisantes.', ephemeral: true });
      }
      const minutes = interaction.options.getInteger('minutes', true);
      await target.timeout(minutes * 60 * 1000, `${reason} • Par ${interaction.user.tag}`);
      return interaction.reply({ content: `${target.user.tag} a reçu un timeout de ${minutes} minute(s). Raison : ${reason}`, ephemeral: true });
    }
  } catch (error) {
    console.error(error);
    const payload = { content: 'Une erreur est survenue. Vérifie les permissions du bot et la hiérarchie des rôles.', ephemeral: true };
    if (interaction.isRepliable() && !interaction.replied && !interaction.deferred) await interaction.reply(payload).catch(() => {});
    else if (interaction.isRepliable()) await interaction.followUp(payload).catch(() => {});
  }
});

require('./private-panel')(client, OWNER_ID);

client.login(DISCORD_TOKEN);