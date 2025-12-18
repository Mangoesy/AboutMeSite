const { Client, GatewayIntentBits, ActivityType } = require('discord.js');
require('dotenv').config();

const client = new Client({
  intents: [
    GatewayIntentBits.Guilds,
    GatewayIntentBits.GuildPresences,
    GatewayIntentBits.GuildMembers,
    GatewayIntentBits.GuildMessages,
    GatewayIntentBits.MessageContent
  ]
});

const TARGET_USER_ID = '422691342771027972';

let userStatus = {
  found: false
};

// =========================
// READY
// =========================
client.once('clientReady', async () => {
  console.log(`✅ Bot online: ${client.user.tag}`);

  await checkUserStatus();

  const name =
    userStatus.user?.username ??
    userStatus.user?.globalName ??
    'Unknown User';

  client.user.setPresence({
    activities: [
      {
        name: `${name} 👀`,
        type: ActivityType.Watching
      }
    ],
    status: 'online'
  });

  setInterval(checkUserStatus, 10_000);
});

// =========================
// MESSAGE HANDLER
// =========================
client.on('messageCreate', async message => {
  if (message.author.bot) return;

  if (message.content.toLowerCase().includes('status')) {
    if (!userStatus.found) {
      return message.reply('User not found in any shared servers.');
    }

    message.reply(
      `**${userStatus.user.username}** is currently **${userStatus.presence.status}**`
    );
  }
});

// =========================
// CORE TRACKER
// =========================
async function checkUserStatus() {
  try {
    for (const guild of client.guilds.cache.values()) {
      try {
        const member = await guild.members.fetch(TARGET_USER_ID);
        if (!member) continue;

        const user = await member.user.fetch(true);

        userStatus = buildUserStatus(member, user);

        console.log(
          `Tracked: ${user.username} (${userStatus.presence.status})`
        );

        return;
      } catch {
        continue;
      }
    }

    userStatus = { found: false };
    console.log('User not found');

  } catch (err) {
    console.error('checkUserStatus error:', err);
  }
}

// =========================
// STATUS BUILDER (MAX DATA)
// =========================
function buildUserStatus(member, user) {
  return {
    found: true,

    // -------- USER --------
    user: {
      id: user.id,
      username: user.username,
      globalName: user.globalName,
      discriminator: user.discriminator,
      bot: user.bot,
      system: user.system,
      createdAt: user.createdAt,
      createdTimestamp: user.createdTimestamp,

      avatar: {
        hash: user.avatar,
        url: user.displayAvatarURL({ size: 512 }),
        animated: Boolean(user.avatar?.startsWith('a_')),
        defaultURL: user.defaultAvatarURL
      },

      banner: user.banner
        ? {
            hash: user.banner,
            url: user.bannerURL({ size: 1024 }),
            animated: user.banner.startsWith('a_')
          }
        : null,

      accentColor: user.accentColor,
      flags: user.flags?.toArray() ?? []
    },

    // -------- MEMBER --------
    member: {
      displayName: member.displayName,
      nickname: member.nickname,
      joinedAt: member.joinedAt,
      joinedTimestamp: member.joinedTimestamp,
      pending: member.pending,

      roles: member.roles.cache.map(role => ({
        id: role.id,
        name: role.name,
        color: role.hexColor,
        position: role.position,
        hoisted: role.hoist,
        managed: role.managed,
        mentionable: role.mentionable,
        icon: role.icon ? role.iconURL({ size: 128 }) : null
      })),

      permissions: member.permissions.toArray(),

      boosting: {
        isBoosting: Boolean(member.premiumSince),
        since: member.premiumSince,
        sinceTimestamp: member.premiumSinceTimestamp
      },

      moderation: {
        timedOut: member.isCommunicationDisabled(),
        until: member.communicationDisabledUntil,
        untilTimestamp:
          member.communicationDisabledUntilTimestamp,
        kickable: member.kickable,
        bannable: member.bannable,
        moderatable: member.moderatable
      }
    },

    // -------- PRESENCE --------
    presence: member.presence
      ? {
          status: member.presence.status,
          clientStatus: member.presence.clientStatus ?? null,

          activities: member.presence.activities.map(activity => ({
            name: activity.name,
            type: activity.type,
            details: activity.details,
            state: activity.state,
            emoji: activity.emoji,
            applicationId: activity.applicationId,
            createdAt: activity.createdAt,
            timestamps: activity.timestamps,
            assets: activity.assets
              ? {
                  largeImage: activity.assets.largeImageURL(),
                  largeText: activity.assets.largeText,
                  smallImage: activity.assets.smallImageURL(),
                  smallText: activity.assets.smallText
                }
              : null
          }))
        }
      : {
          status: 'offline',
          clientStatus: null,
          activities: []
        },

    // -------- VOICE --------
    voice: member.voice.channel
      ? {
          channelId: member.voice.channelId,
          channelName: member.voice.channel.name,
          guildId: member.guild.id,
          muted: member.voice.selfMute,
          deafened: member.voice.selfDeaf,
          serverMute: member.voice.serverMute,
          serverDeaf: member.voice.serverDeaf,
          streaming: member.voice.streaming,
          video: member.voice.video,
          sessionId: member.voice.sessionId,
          requestToSpeakTimestamp:
            member.voice.requestToSpeakTimestamp
        }
      : null,

    // -------- META --------
    meta: {
      fetchedAt: new Date(),
      guildId: member.guild.id
    }
  };
}

// =========================
// EXPORTS
// =========================
function getUserStatus() {
  return userStatus;
}

function startBot() {
  const token = process.env.DISCORD_BOT_TOKEN;
  if (!token) {
    console.error('❌ Missing DISCORD_BOT_TOKEN');
    process.exit(1);
  }

  client.login(token).catch(err => {
    console.error('❌ Login failed:', err);
    process.exit(1);
  });
}

module.exports = {
  client,
  startBot,
  getUserStatus
};
