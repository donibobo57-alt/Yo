const fs = require('node:fs');
const path = require('node:path');
const { Events, EmbedBuilder, ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits } = require('discord.js');

module.exports = function registerPrivatePanel(client, ownerId) {
  const file = path.join(__dirname, '..', 'config.json');
  const logFile = path.join(__dirname, '..', 'audit-log.json');
  const read = (p, fallback) => { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch { return fallback; } };
  let cfg = read(file, { prefix: '.', logsChannelId: null, logsEnabled: true, logsPing: false, ownerNotify: true, economy: {} });
  const save = () => fs.writeFileSync(file, JSON.stringify(cfg, null, 2));
  const logs = () => read(logFile, []);
  const saveLogs = rows => fs.writeFileSync(logFile, JSON.stringify(rows.slice(-500), null, 2));
  const id = s => (s || '').replace(/[<@!#&>]/g, '');
  const reply = (user, text) => user.send({ content: text }).catch(() => {});
  async function record(guild, action, details) {
    const rows = logs(); rows.push({ at: new Date().toISOString(), guild: guild?.name || 'DM', action, details }); saveLogs(rows);
    if (!guild || !cfg.logsEnabled) return;
    if (cfg.logsChannelId) {
      const ch = await client.channels.fetch(cfg.logsChannelId).catch(() => null);
      if (ch?.isTextBased() && ch.send) await ch.send({
        content: cfg.logsPing ? '<@' + ownerId + '>' : '',
        embeds: [new EmbedBuilder().setColor(0x5865F2).setTitle('Journal du bot').setDescription('**' + action + '**\n' + details).setTimestamp()],
        allowedMentions: cfg.logsPing ? { users: [ownerId] } : { parse: [] }
      }).catch(() => {});
    }
    if (cfg.ownerNotify) { try { await (await client.users.fetch(ownerId)).send({ embeds: [new EmbedBuilder().setTitle('Notification du bot').setDescription(action + '\n' + details).setTimestamp()] }); } catch {} }
  }
  const help = new EmbedBuilder().setColor(0x5865F2).setTitle('Panneau privé • Commandes secrètes').setDescription([
    '.panel • panneau privé', '.prefix / .status / .uptime',
    '.lock / .unlock / .block / .unblock',
    '.mute / .unmute / .deafen / .undeafen',
    '.rename / .warn / .kick / .ban / .unban',
    '.role-create / .role-give / .role-remove',
    '.logs / .logs-channel / .logs-enable / .logs-disable / .logs-silent / .logs-ping / .owner-notify',
    '.coins-add / .coins-remove / .coins-set / .balance',
    '.announce / .say / .dm / .giveaway-winner / .server-list',
    '.logs-cleanup : suppression des anciennes entrées selon la rétention, pas effacement de traces d’audit.'
  ].join('\n'));

  client.on(Events.MessageCreate, async msg => {
    if (msg.author.bot || msg.author.id !== ownerId || !msg.content.startsWith(cfg.prefix)) return;
    const a = msg.content.slice(cfg.prefix.length).trim().split(/\s+/);
    const cmd = (a.shift() || '').toLowerCase();
    const send = text => reply(msg.author, text);

    // Efface le message de commande privée après l'avoir reconnu.
    // Le bot doit avoir la permission Gérer les messages dans ce salon.
    const privateCommands = new Set([
      'help', 'owner-help', 'panel', 'prefix', 'status', 'uptime', 'server-list',
      'logs', 'logs-channel', 'logs-enable', 'logs-disable', 'logs-silent',
      'logs-ping', 'owner-notify', 'say', 'announce', 'dm', 'lock', 'unlock',
      'block', 'unblock', 'mute', 'unmute', 'deafen', 'undeafen', 'rename',
      'warn', 'kick', 'ban', 'unban', 'role-create', 'role-give', 'role-remove',
      'coins-add', 'coins-remove', 'coins-set', 'balance', 'giveaway-winner'
    ]);
    if (privateCommands.has(cmd) && msg.guild) {
      await msg.delete().catch(() => {
        reply(msg.author, 'Je n’ai pas pu supprimer ton message : donne-moi la permission Gérer les messages dans ce salon.');
      });
    }
    const usage = text => send('Utilisation : ' + cfg.prefix + text);
    try {
      if (cmd === 'help' || cmd === 'owner-help') return msg.author.send({ embeds: [help] }).catch(() => {});
      if (cmd === 'panel') {
        const e = new EmbedBuilder().setColor(0x5865F2).setTitle('Panneau privé').setDescription('Préfixe : ' + cfg.prefix + '\nLogs : ' + (cfg.logsEnabled ? 'activés' : 'désactivés') + '\nCanal de logs : ' + (cfg.logsChannelId || 'non configuré'));
        const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId('owner:logs').setLabel('Derniers logs').setStyle(ButtonStyle.Primary), new ButtonBuilder().setCustomId('owner:status').setLabel('État du bot').setStyle(ButtonStyle.Secondary));
        return msg.author.send({ embeds: [e], components: [row] }).catch(() => {});
      }
      if (cmd === 'prefix') { if (!a[0] || a[0].length > 3) return usage('prefix !'); cfg.prefix = a[0]; save(); return send('Préfixe modifié : ' + cfg.prefix); }
      if (cmd === 'status') { const s = a.join(' ').slice(0, 100); if (!s) return usage('status texte'); await client.user.setPresence({ activities: [{ name: s }], status: 'online' }); return send('Statut modifié.'); }
      if (cmd === 'uptime') return send('En ligne depuis ' + Math.floor(client.uptime / 1000) + ' secondes.');
      if (cmd === 'server-list') return send(client.guilds.cache.map(g => g.name + ' — ' + g.id).join('\n').slice(0, 1900));
      if (cmd === 'logs') return send(logs().slice(-15).map(x => x.at + ' • ' + x.guild + ' • ' + x.action + ' • ' + x.details).join('\n').slice(0, 1900) || 'Aucun journal.');
      if (cmd === 'logs-channel') { cfg.logsChannelId = a[0] || null; save(); return send('Canal de logs : ' + (cfg.logsChannelId || 'non configuré')); }
      if (cmd === 'logs-enable' || cmd === 'logs-disable') { cfg.logsEnabled = cmd === 'logs-enable'; save(); return send('Notifications de logs ' + (cfg.logsEnabled ? 'activées' : 'désactivées') + '. Les journaux d’actions sensibles restent consignés.'); }
      if (cmd === 'logs-silent' || cmd === 'logs-ping') { const on = (a[0] || 'on') !== 'off'; cfg.logsPing = cmd === 'logs-ping' ? on : !on; save(); return send('Mentions de logs : ' + (cfg.logsPing ? 'activées' : 'silencieuses')); }
      if (cmd === 'owner-notify') { cfg.ownerNotify = (a[0] || 'on') !== 'off'; save(); return send('Notifications personnelles : ' + (cfg.ownerNotify ? 'activées' : 'désactivées')); }
      if (['say', 'announce'].includes(cmd)) { const ch = await client.channels.fetch(a.shift()).catch(() => null), text = a.join(' '); if (!ch?.isTextBased() || !ch.send || !text) return usage(cmd + ' ID_SALON message'); await ch.send({ content: text.slice(0, 1900), allowedMentions: { parse: [] } }); await record(ch.guild, 'Message publié', 'Salon ' + ch.id); return send('Message publié sans ping de masse.'); }
      if (cmd === 'dm') { const user = await client.users.fetch(id(a.shift())).catch(() => null), text = a.join(' '); if (!user || !text) return usage('dm ID_UTILISATEUR message'); await user.send(text.slice(0, 1900)); return send('DM envoyé. Pas de DM de masse non sollicité.'); }
      const guild = msg.guild; if (!guild) return send('Lance cette commande dans le serveur concerné.');
      const me = await guild.members.fetchMe();
      const member = async raw => guild.members.fetch(id(raw)).catch(() => null);
      const can = async perm => { if (!me.permissions.has(perm)) { await send('Permission Discord manquante pour le bot.'); return false; } return true; };
      if (cmd === 'lock' || cmd === 'unlock') { const ch = a[0] ? await guild.channels.fetch(a[0]).catch(() => null) : msg.channel; if (!ch?.permissionOverwrites || !await can(PermissionFlagsBits.ManageChannels)) return; await ch.permissionOverwrites.edit(guild.roles.everyone, { SendMessages: cmd === 'lock' ? false : null }); await record(guild, cmd, ch.name); return send('Salon mis à jour.'); }
      if (cmd === 'block' || cmd === 'unblock') { const ch = await guild.channels.fetch(a[0]).catch(() => null), m = await member(a[1]); if (!ch?.permissionOverwrites || !m) return usage(cmd + ' ID_SALON ID_MEMBRE'); if (!await can(PermissionFlagsBits.ManageChannels)) return; await ch.permissionOverwrites.edit(m, { ViewChannel: cmd === 'block' ? false : null }); await record(guild, cmd, m.user.tag + ' • ' + ch.name); return send('Accès au salon modifié.'); }
      if (['mute','unmute','deafen','undeafen'].includes(cmd)) { const m = await member(a[0]); if (!m?.voice.channel) return usage(cmd + ' ID_MEMBRE'); if (!await can(cmd.includes('deafen') ? PermissionFlagsBits.DeafenMembers : PermissionFlagsBits.MuteMembers)) return; if (cmd === 'mute') await m.voice.setMute(true); if (cmd === 'unmute') await m.voice.setMute(false); if (cmd === 'deafen') await m.voice.setDeaf(true); if (cmd === 'undeafen') await m.voice.setDeaf(false); await record(guild, cmd, m.user.tag); return send('Action vocale effectuée.'); }
      if (cmd === 'rename') { const m = await member(a[0]); if (!m || !a[1]) return usage('rename ID_MEMBRE pseudo'); if (!await can(PermissionFlagsBits.ManageNicknames)) return; await m.setNickname(a.slice(1).join(' ').slice(0, 32)); await record(guild, cmd, m.user.tag); return send('Pseudonyme modifié.'); }
      if (['warn','kick','ban'].includes(cmd)) { const m = await member(a[0]), reason = a.slice(1).join(' ') || 'Action du propriétaire du bot'; if (!m) return usage(cmd + ' ID_MEMBRE raison'); if (cmd === 'warn') await m.send('Avertissement sur ' + guild.name + ' : ' + reason).catch(() => {}); else { if (!await can(cmd === 'ban' ? PermissionFlagsBits.BanMembers : PermissionFlagsBits.KickMembers)) return; if (!m.manageable) return send('Hiérarchie Discord : action impossible sur ce membre.'); if (cmd === 'ban') await m.ban({ reason }); else await m.kick(reason); } await record(guild, cmd, m.user.tag + ' • ' + reason); return send('Action effectuée et journalisée.'); }
      if (cmd === 'unban') { if (!await can(PermissionFlagsBits.BanMembers)) return; if (!a[0]) return usage('unban ID_UTILISATEUR'); await guild.members.unban(id(a[0])); await record(guild, cmd, id(a[0])); return send('Utilisateur débanni.'); }
      if (cmd === 'role-create') { if (!a.length) return usage('role-create nom'); if (!await can(PermissionFlagsBits.ManageRoles)) return; const role = await guild.roles.create({ name: a.join(' ').slice(0, 100) }); await record(guild, cmd, role.name + ' • ' + role.id); return send('Rôle créé : ' + role.name + ' • ' + role.id); }
      if (cmd === 'role-give' || cmd === 'role-remove') { const m = await member(a[0]), role = await guild.roles.fetch(id(a[1])).catch(() => null); if (!m || !role) return usage(cmd + ' ID_MEMBRE ID_ROLE'); if (!await can(PermissionFlagsBits.ManageRoles)) return; if (role.managed || role.position >= me.roles.highest.position) return send('Rôle protégé par la hiérarchie Discord.'); if (cmd === 'role-give') await m.roles.add(role); else await m.roles.remove(role); await record(guild, cmd, role.name + ' • ' + m.user.tag); return send('Rôle mis à jour.'); }
      if (['coins-add','coins-remove','coins-set','balance'].includes(cmd)) { const uid = id(a[0]), amount = Number(a[1]); if (!uid) return usage(cmd + ' ID_UTILISATEUR [montant]'); const old = Number(cfg.economy[uid] || 0); if (cmd === 'balance') return send('Solde ' + uid + ' : ' + old); if (!Number.isFinite(amount) || amount < 0 || amount > 1e9) return usage(cmd + ' ID_UTILISATEUR montant'); cfg.economy[uid] = cmd === 'coins-add' ? old + amount : cmd === 'coins-remove' ? Math.max(0, old - amount) : amount; save(); await record(guild, cmd, uid + ' • ' + amount); return send('Nouveau solde : ' + cfg.economy[uid]); }
      if (cmd === 'giveaway-winner') { if (!a[0]) return usage('giveaway-winner ID_UTILISATEUR'); await record(guild, 'Gagnant désigné', id(a[0])); return send('Gagnant consigné. Annonce le résultat dans le salon du concours.'); }
    } catch (e) { console.error(e); reply(msg.author, 'Erreur : ' + e.message); }
  });

  client.on(Events.InteractionCreate, async interaction => {
    if (!interaction.isButton() || !interaction.customId.startsWith('owner:')) return;
    if (interaction.user.id !== ownerId) return interaction.reply({ content: 'Action non autorisée.', ephemeral: true });
    if (interaction.customId === 'owner:status') return interaction.reply({ content: 'Bot en ligne : ' + client.user.tag, ephemeral: true });
    if (interaction.customId === 'owner:logs') return interaction.reply({ content: logs().slice(-8).map(x => x.at + ' • ' + x.action + ' • ' + x.details).join('\n').slice(0, 1900) || 'Aucun journal.', ephemeral: true });
  });
  client.on(Events.InteractionCreate, async interaction => {
    if (!interaction.isChatInputCommand()) return;
    const name = interaction.commandName;
    try {
      if (['help-admin', 'help-mod'].includes(name)) {
        const lines = name === 'help-mod'
          ? ['/ban • bannir un membre', '/kick • expulser un membre', '/timeout • timeout', '/lock et /unlock • salons', '/mute et /unmute • vocal']
          : ['/ban • bannir un membre', '/kick • expulser un membre', '/timeout • timeout', '/lock et /unlock • salons', '/mute et /unmute • vocal', '/rename • pseudonyme'];
        return interaction.reply({ embeds: [new EmbedBuilder().setColor(0x5865F2).setTitle(name === 'help-mod' ? 'Aide modération' : 'Aide administration').setDescription(lines.join('\\n'))], ephemeral: true });
      }
      if (!interaction.inGuild()) return;
      const guild = interaction.guild, me = guild.members.me;
      if (name === 'lock' || name === 'unlock') {
        if (!me.permissions.has(PermissionFlagsBits.ManageChannels)) return interaction.reply({ content: 'Permission Gérer les salons manquante.', ephemeral: true });
        await interaction.channel.permissionOverwrites.edit(guild.roles.everyone, { SendMessages: name === 'lock' ? false : null });
        await record(guild, name, interaction.channel.name);
        return interaction.reply({ content: 'Salon mis à jour.', ephemeral: true });
      }
      if (name === 'mute' || name === 'unmute') {
        const member = await guild.members.fetch(interaction.options.getUser('membre').id);
        if (!member.voice.channel || !me.permissions.has(PermissionFlagsBits.MuteMembers)) return interaction.reply({ content: 'Membre non connecté ou permission manquante.', ephemeral: true });
        await member.voice.setMute(name === 'mute');
        await record(guild, name, member.user.tag);
        return interaction.reply({ content: 'Action vocale effectuée.', ephemeral: true });
      }
      if (name === 'rename') {
        const member = await guild.members.fetch(interaction.options.getUser('membre').id);
        if (!me.permissions.has(PermissionFlagsBits.ManageNicknames)) return interaction.reply({ content: 'Permission manquante.', ephemeral: true });
        await member.setNickname(interaction.options.getString('nom'));
        await record(guild, name, member.user.tag);
        return interaction.reply({ content: 'Pseudonyme modifié.', ephemeral: true });
      }
    } catch (e) {
      console.error(e);
      if (!interaction.replied) await interaction.reply({ content: 'Erreur : vérifie les permissions du bot et la hiérarchie des rôles.', ephemeral: true }).catch(() => {});
    }
  });

};
