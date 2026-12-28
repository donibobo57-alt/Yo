const { SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

const commands = [
  new SlashCommandBuilder().setName('help').setDescription('Affiche les commandes publiques.'),
  new SlashCommandBuilder().setName('help-mod').setDescription('Affiche les commandes publiques de modération.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
  new SlashCommandBuilder().setName('help-admin').setDescription('Affiche les commandes publiques d’administration.')
    .setDefaultMemberPermissions(PermissionFlagsBits.Administrator),
  new SlashCommandBuilder().setName('ping').setDescription('Vérifie la latence du bot.'),
  new SlashCommandBuilder().setName('ban').setDescription('Bannit un membre.')
    .setDefaultMemberPermissions(PermissionFlagsBits.BanMembers)
    .addUserOption(o => o.setName('membre').setDescription('Membre').setRequired(true))
    .addStringOption(o => o.setName('raison').setDescription('Raison').setMaxLength(400)),
  new SlashCommandBuilder().setName('kick').setDescription('Expulse un membre.')
    .setDefaultMemberPermissions(PermissionFlagsBits.KickMembers)
    .addUserOption(o => o.setName('membre').setDescription('Membre').setRequired(true))
    .addStringOption(o => o.setName('raison').setDescription('Raison').setMaxLength(400)),
  new SlashCommandBuilder().setName('timeout').setDescription('Applique un timeout.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers)
    .addUserOption(o => o.setName('membre').setDescription('Membre').setRequired(true))
    .addIntegerOption(o => o.setName('minutes').setDescription('Durée en minutes').setRequired(true).setMinValue(1).setMaxValue(40320))
    .addStringOption(o => o.setName('raison').setDescription('Raison').setMaxLength(400)),
  new SlashCommandBuilder().setName('lock').setDescription('Verrouille le salon actuel.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  new SlashCommandBuilder().setName('unlock').setDescription('Déverrouille le salon actuel.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageChannels),
  new SlashCommandBuilder().setName('mute').setDescription('Coupe le micro d’un membre en vocal.')
    .setDefaultMemberPermissions(PermissionFlagsBits.MuteMembers)
    .addUserOption(o => o.setName('membre').setDescription('Membre en vocal').setRequired(true)),
  new SlashCommandBuilder().setName('unmute').setDescription('Rétablit le micro d’un membre.')
    .setDefaultMemberPermissions(PermissionFlagsBits.MuteMembers)
    .addUserOption(o => o.setName('membre').setDescription('Membre en vocal').setRequired(true)),
  new SlashCommandBuilder().setName('rename').setDescription('Modifie le pseudonyme d’un membre.')
    .setDefaultMemberPermissions(PermissionFlagsBits.ManageNicknames)
    .addUserOption(o => o.setName('membre').setDescription('Membre').setRequired(true))
    .addStringOption(o => o.setName('nom').setDescription('Nouveau pseudonyme').setRequired(true).setMaxLength(32))
];

module.exports = commands;