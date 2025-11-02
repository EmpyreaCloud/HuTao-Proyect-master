// Discord Bot Integration for Karen Multi-Plataformas Project
// Integración bidireccional WhatsApp ↔ Discord

import { Client, GatewayIntentBits, Events, EmbedBuilder, PermissionFlagsBits } from 'discord.js';
import { EventEmitter } from 'events';

class DiscordIntegration extends EventEmitter {
  constructor() {
    super();
    this.client = null;
    this.isConnected = false;
    this.bridgeChannels = new Map(); // WhatsApp chat ID -> Discord channel ID
    this.activeBridges = new Set(); // Solo grupos activos para bridge
    this.messageQueue = new Map(); // Control de spam/cooldown
    this.config = {
      token: global.discordToken || process.env.DISCORD_TOKEN || '',
      prefix: '!',
      bridgeChannel: global.discordMainChannel || process.env.DISCORD_BRIDGE_CHANNEL || '',
      adminChannel: global.discordAdminChannel || process.env.DISCORD_ADMIN_CHANNEL || '',
      logChannel: process.env.DISCORD_LOG_CHANNEL || '',
      cooldownTime: 3000, // 3 segundos entre mensajes por usuario
      // Configuración de logging desde settings.js
      debugMode: global.debugMode || false,
      verboseLogging: global.verboseLogging || false,
      showBridgeMessages: global.showBridgeMessages !== false,
      filterCommands: true, // Filtrar comandos del bot
      commandPrefixes: ['/', '.', '#', '!'], // Prefijos de comandos a filtrar
      debugMode: false // Modo debug reducido por defecto
    };
    
    // Cache para smart logging (prevenir spam de logs)
    this.logCache = new Map();
  }

  /**
   * Smart logging con cache para prevenir spam
   */
  smartLog(message) {
    const now = Date.now();
    const cacheKey = message;
    
    // Si ya se logueó este mensaje en los últimos 30 segundos, no repetir
    if (this.logCache.has(cacheKey)) {
      const lastLogged = this.logCache.get(cacheKey);
      if (now - lastLogged < 30000) { // 30 segundos
        return;
      }
    }
    
    // Limpiar cache viejo (más de 2 minutos)
    for (const [key, timestamp] of this.logCache.entries()) {
      if (now - timestamp > 120000) { // 2 minutos
        this.logCache.delete(key);
      }
    }
    
    // Limitar tamaño del cache
    if (this.logCache.size > 100) {
      const oldestKey = this.logCache.keys().next().value;
      this.logCache.delete(oldestKey);
    }
    
    this.logCache.set(cacheKey, now);
    console.log(message);
  }

  /**
   * Initialize Discord bot
   */
  async initialize() {
    if (!this.config.token || this.config.token.trim() === '') {
      console.log('ℹ️ Discord integration disabled (no token configured)');
      console.log('💡 To enable Discord: Set global.discordToken in settings.js');
      console.log('📖 See DISCORD_TOKEN_FIX.md for detailed instructions');
      return false;
    }

    // Verificar formato del token
    if (!this.config.token.includes('.')) {
      console.log('❌ Discord token format is invalid. Should be: BOT_ID.TIMESTAMP.SIGNATURE');
      console.log('💡 Get a valid token from: https://discord.com/developers/applications');
      return false;
    }

    this.client = new Client({
      intents: [
        GatewayIntentBits.Guilds,
        GatewayIntentBits.GuildMessages,
        GatewayIntentBits.MessageContent,
        GatewayIntentBits.GuildMembers
      ]
    });

    this.setupEvents();
    this.startCooldownCleanup(); // Inicializar limpieza automática
    
    try {
      await this.client.login(this.config.token);
      return true;
    } catch (error) {
      console.error('❌ Failed to connect to Discord:', error.message);
      
      // Ayuda específica para errores comunes
      if (error.message.includes('invalid token')) {
        console.log('');
        console.log('🔧 Solución del Token de Discord:');
        console.log('1. Ve a: https://discord.com/developers/applications');
        console.log('2. Selecciona tu aplicación');
        console.log('3. Ve a la sección "Bot"');
        console.log('4. Copia el token y actualiza global.discordToken en settings.js');
        console.log('5. Asegúrate de que el token tenga el formato: BOT_ID.TIMESTAMP.SIGNATURE');
        console.log('');
        console.log('📝 Token actual (parcial):', this.config.token.substring(0, 10) + '...');
      }
      
      return false;
    }
  }

  /**
   * Check if Discord bot is ready
   */
  isReady() {
    return this.client && this.client.readyAt && this.isConnected;
  }

  /**
   * Setup Discord event listeners
   */
  setupEvents() {
    this.client.once(Events.ClientReady, () => {
      console.log(`🤖 Discord bot connected as ${this.client.user.tag}`);
      this.isConnected = true;
      this.emit('discord-ready', this.client.user);
    });

    this.client.on(Events.MessageCreate, (message) => {
      if (message.author.bot) return;
      this.handleDiscordMessage(message);
    });

    this.client.on(Events.Error, (error) => {
      console.error('Discord error:', error);
      this.emit('discord-error', error);
    });
  }

  /**
   * Handle Discord messages (con respuesta bidireccional mejorada)
   */
  async handleDiscordMessage(message) {
    try {
      const { content, author, channel } = message;
      
      // Ignorar mensajes de bots
      if (author.bot) return;
      
      // Procesar comandos de Discord PRIMERO (antes de verificar bridges)
      if (content.startsWith(this.config.prefix)) {
        // Solo logear comandos importantes
        if (this.config.debugMode) this.smartLog(`🔧 Discord command: ${content}`);
        return this.handleDiscordCommand(message);
      }
      
      // Verificar si es un canal con bridge activo para otros mensajes
      const whatsappChatId = this.getWhatsAppChatId(channel.id);
      if (!whatsappChatId || !this.activeBridges.has(whatsappChatId)) {
        return; // Silenciar mensaje de "no bridge found"
      }

      // Reenviar mensaje a WhatsApp
      await this.forwardDiscordToWhatsApp(message, whatsappChatId);
      
    } catch (error) {
      console.error('Error handling Discord message:', error);
    }
  }

  /**
   * Reenviar mensaje de Discord a WhatsApp
   */
  async forwardDiscordToWhatsApp(message, whatsappChatId) {
    try {
      if (!global.conn) {
        if (this.config.verboseLogging) console.log('⚠️ WhatsApp connection not available');
        return;
      }

      const { content, author } = message;
      const discordUsername = author.displayName || author.username;
      
      // Formato del mensaje desde Discord
      const whatsappMessage = `💬 **${discordUsername}** (Discord)\n${content}`;
      
      await global.conn.sendMessage(whatsappChatId, { 
        text: whatsappMessage 
      });
      
      if (this.config.showBridgeMessages) this.smartLog(`✅ Discord -> WhatsApp: ${discordUsername}`);
      
    } catch (error) {
      console.error('Error forwarding Discord to WhatsApp:', error);
    }
  }

  /**
   * Handle Discord commands
   */
  async handleDiscordCommand(message) {
    const args = message.content.slice(this.config.prefix.length).trim().split(/ +/);
    const command = args.shift().toLowerCase();

    // Solo log en modo debug o para comandos importantes
    if (this.config.debugMode || ['bridge', 'status'].includes(command)) {
      if (this.config.debugMode) console.log(`🎮 Discord: ${command} by ${message.author.tag}`);
    }

    try {
      switch (command) {
        case 'ping':
          await message.reply('🏓 Pong! Karen Multi-Plataformas activa');
          break;
        case 'bridge':
          await this.handleBridgeCommand(message, args);
          break;
        case 'status':
          await this.handleStatusCommand(message);
          break;
        case 'users':
          await this.handleUsersCommand(message);
          break;
        case 'help':
          await this.handleHelpCommand(message);
          break;
        default:
          await message.reply('❓ Comando no reconocido. Usa `!help` para ver comandos disponibles');
      }
    } catch (error) {
      console.error('Discord command error:', error);
      message.reply('❌ Error executing command');
    }
  }

  /**
   * Send message from WhatsApp to Discord (con filtros mejorados)
   */
  async forwardWhatsAppToDiscord(m, conn) {
    try {
      // Verificar si Discord está listo y configurado
      if (!this.isReady()) return;
      
      // 1. FILTRO: Solo grupos con bridge activo
      if (!this.activeBridges.has(m.chat)) {
        return; // No reenviar si el grupo no está en bridge activo
      }

      // 2. FILTRO: Comandos del bot
      if (this.config.filterCommands && m.text) {
        const isCommand = this.config.commandPrefixes.some(prefix => m.text.startsWith(prefix));
        if (isCommand) {
          if (this.config.debugMode) this.smartLog(`🚫 Command filtered: ${m.text.substring(0, 20)}...`);
          return; // No reenviar comandos
        }
      }

      // 3. FILTRO: Cooldown anti-spam
      const userId = m.sender;
      const now = Date.now();
      const lastMessage = this.messageQueue.get(userId);
      
      if (lastMessage && (now - lastMessage) < this.config.cooldownTime) {
        if (this.config.verboseLogging) this.smartLog(`⏰ Cooldown active for ${m.pushName || userId.split('@')[0]}`);
        return; // Usuario en cooldown
      }
      
      this.messageQueue.set(userId, now);

      // 4. Obtener canal de Discord para este chat
      const channelId = this.bridgeChannels.get(m.chat) || global.discordMainChannel;
      if (!channelId) return;

      const channel = this.client.channels.cache.get(channelId);
      if (!channel) {
        if (this.config.verboseLogging) console.log(`⚠️ Discord channel ${channelId} not found`);
        return;
      }

      // 5. Crear mensaje mejorado
      const senderName = m.pushName || m.sender.split('@')[0];
      const chatName = m.chat.includes('@g.us') ? (await conn.getName(m.chat)) || 'Group Chat' : 'Private Chat';
      
      const embed = new EmbedBuilder()
        .setColor(0x25D366) // WhatsApp green
        .setAuthor({
          name: senderName,
          iconURL: 'https://cdn-icons-png.flaticon.com/512/733/733585.png'
        })
        .setDescription(m.text || '[Multimedia message]')
        .setFooter({
          text: `WhatsApp • ${chatName} • ID: ${m.chat.split('@')[0]}`,
          iconURL: 'https://cdn-icons-png.flaticon.com/512/733/733585.png'
        })
        .setTimestamp();

      await channel.send({ embeds: [embed] });
      if (this.config.showBridgeMessages) this.smartLog(`✅ WhatsApp -> Discord: ${senderName}`);
      
    } catch (error) {
      console.log(`❌ Error forwarding to Discord: ${error.message}`);
    }
  }

  /**
   * Send notification to Discord admin channel
   */
  async sendAdminNotification(title, description, color = 0xFFAA00) {
    if (!this.isConnected || !this.config.adminChannel) return;

    const channel = this.client.channels.cache.get(this.config.adminChannel);
    if (!channel) return;

    const embed = new EmbedBuilder()
      .setTitle(title)
      .setDescription(description)
      .setColor(color)
      .setTimestamp();

    await channel.send({ embeds: [embed] });
  }

  /**
   * Send log to Discord log channel
   */
  async sendLog(type, data) {
    if (!this.isConnected || !this.config.logChannel) return;

    const channel = this.client.channels.cache.get(this.config.logChannel);
    if (!channel) return;

    const colors = {
      info: 0x3498DB,
      success: 0x2ECC71,
      warning: 0xF39C12,
      error: 0xE74C3C
    };

    const embed = new EmbedBuilder()
      .setTitle(`📊 ${type.toUpperCase()} Log`)
      .setDescription(data.message)
      .setColor(colors[type] || 0x95A5A6)
      .addFields(
        { name: 'Type', value: type, inline: true },
        { name: 'Timestamp', value: new Date().toLocaleString(), inline: true }
      )
      .setTimestamp();

    if (data.user) {
      embed.addFields({ name: 'User', value: data.user, inline: true });
    }

    await channel.send({ embeds: [embed] });
  }

  /**
   * Bridge management commands
   */
  async handleBridgeCommand(message, args) {
    if (!message.member || !message.member.permissions.has(PermissionFlagsBits.Administrator)) {
      return message.reply('❌ Necesitas permisos de administrador para usar este comando');
    }

    const action = args[0];
    switch (action) {
      case 'add':
        const whatsappId = args[1];
        const groupName = args.slice(2).join(' ') || 'Unknown Group';
        if (!whatsappId) {
          return message.reply('Usage: !bridge add <whatsapp_chat_id> [group_name]');
        }
        
        this.bridgeChannels.set(whatsappId, message.channel.id);
        const result = this.addBridge(whatsappId, groupName, message.channel.id);
        
        if (result.success) {
          message.reply(`✅ Bridge activated: WhatsApp "${groupName}" ↔ Discord ${message.channel.name}`);
        } else {
          message.reply(`❌ ${result.message}`);
        }
        break;
      
      case 'remove':
        const chatId = args[1];
        const chatName = args.slice(2).join(' ') || 'Unknown Group';
        
        if (this.bridgeChannels.delete(chatId)) {
          const removeResult = this.removeBridge(chatId, chatName);
          message.reply(`✅ Bridge removed for WhatsApp chat "${chatName}"`);
        } else {
          message.reply(`❌ No bridge found for ${chatId}`);
        }
        break;
      
      case 'list':
        const bridges = Array.from(this.bridgeChannels.entries())
          .map(([wa, dc]) => {
            const isActive = this.activeBridges.has(wa) ? '🟢' : '🔴';
            return `${isActive} WhatsApp: \`${wa}\` → Discord: <#${dc}>`;
          })
          .join('\n') || 'No bridges configured';
        
        const embed = new EmbedBuilder()
          .setTitle('🌉 Bridge Status')
          .setDescription(bridges)
          .addFields([
            { name: 'Legend', value: '🟢 Active Bridge\n🔴 Inactive Bridge', inline: false },
            { name: 'Active Bridges', value: this.activeBridges.size.toString(), inline: true },
            { name: 'Total Bridges', value: this.bridgeChannels.size.toString(), inline: true }
          ])
          .setColor(0x5865F2);
        
        message.reply({ embeds: [embed] });
        break;
        
      case 'toggle':
        const toggleId = args[1];
        if (!toggleId) {
          return message.reply('Usage: !bridge toggle <whatsapp_chat_id>');
        }
        
        if (this.activeBridges.has(toggleId)) {
          const result = this.removeBridge(toggleId, 'Group');
          message.reply(`🔴 Bridge deactivated for ${toggleId}`);
        } else {
          const result = this.addBridge(toggleId, 'Group', message.channel.id);
          message.reply(`🟢 Bridge activated for ${toggleId}`);
        }
        break;
        
      default:
        message.reply('Usage: !bridge <add|remove|list|toggle> [options]');
    }
  }

  /**
   * Status command
   */
  async handleStatusCommand(message) {
    const uptime = process.uptime();
    const embed = new EmbedBuilder()
      .setTitle('🤖 Bot Status')
      .addFields(
        { name: 'Discord', value: this.isConnected ? '✅ Connected' : '❌ Disconnected', inline: true },
        { name: 'Uptime', value: `${Math.floor(uptime / 3600)}h ${Math.floor((uptime % 3600) / 60)}m`, inline: true },
        { name: 'Bridges', value: this.bridgeChannels.size.toString(), inline: true }
      )
      .setColor(this.isConnected ? 0x2ECC71 : 0xE74C3C)
      .setTimestamp();

    message.reply({ embeds: [embed] });
  }

  /**
   * Help command
   */
  async handleHelpCommand(message) {
    const embed = new EmbedBuilder()
      .setTitle('🤖 Karen Multi-Plataformas Discord Bot - Commands')
      .setDescription('Integration between WhatsApp and Discord')
      .addFields(
        { name: '!bridge add <chat_id>', value: 'Add WhatsApp bridge', inline: false },
        { name: '!bridge remove <chat_id>', value: 'Remove WhatsApp bridge', inline: false },
        { name: '!bridge list', value: 'List active bridges', inline: false },
        { name: '!status', value: 'Show bot status', inline: false },
        { name: '!users', value: 'Show user statistics', inline: false }
      )
      .setColor(0x5865F2)
      .setFooter({ text: 'Karen Multi-Plataformas Project • Discord Integration' });

    message.reply({ embeds: [embed] });
  }

  /**
   * Add bridge between Discord channel and WhatsApp group
   */
  addBridge(groupId, groupName, channelId) {
    if (this.activeBridges.has(groupId)) {
      return { success: false, message: `Bridge for group "${groupName}" already exists` };
    }

    this.activeBridges.add(groupId);
    if (this.config.showBridgeMessages) console.log(`✅ Bridge added: ${groupName} (${groupId}) -> Discord Channel ${channelId}`);
    return { success: true, message: `Bridge activated for group "${groupName}"` };
  }

  /**
   * Remove bridge between Discord channel and WhatsApp group
   */
  removeBridge(groupId, groupName) {
    if (!this.activeBridges.has(groupId)) {
      return { success: false, message: `No bridge exists for group "${groupName}"` };
    }

    this.activeBridges.delete(groupId);
    if (this.config.showBridgeMessages) console.log(`❌ Bridge removed: ${groupName} (${groupId})`);
    return { success: true, message: `Bridge deactivated for group "${groupName}"` };
  }

  /**
   * Get list of active bridges
   */
  getActiveBridges() {
    return Array.from(this.activeBridges);
  }

  /**
   * Check if channel is a bridge channel
   */
  isBridgeChannel(channelId) {
    return Array.from(this.bridgeChannels.values()).includes(channelId);
  }

  /**
   * Get WhatsApp chat ID for Discord channel
   */
  getWhatsAppChatId(discordChannelId) {
    for (const [whatsappId, discordId] of this.bridgeChannels.entries()) {
      if (discordId === discordChannelId) {
        return whatsappId;
      }
    }
    return null;
  }

  /**
   * Get Discord channel ID for WhatsApp chat
   */
  getDiscordChannelId(whatsappChatId) {
    return this.bridgeChannels.get(whatsappChatId);
  }

  /**
   * Clean old cooldowns to prevent memory leaks
   */
  cleanupCooldowns() {
    const now = Date.now();
    const cooldownTime = 30000; // 30 seconds

    for (const [key, timestamp] of this.messageQueue.entries()) {
      if (now - timestamp > cooldownTime) {
        this.messageQueue.delete(key);
      }
    }
  }

  /**
   * Start automatic cooldown cleanup
   */
  startCooldownCleanup() {
    // Clean cooldowns every 5 minutes
    setInterval(() => {
      this.cleanupCooldowns();
    }, 5 * 60 * 1000);
  }

  /**
   * Disconnect Discord bot
   */
  async disconnect() {
    if (this.client) {
      await this.client.destroy();
      this.isConnected = false;
      console.log('🔌 Discord bot disconnected');
    }
  }
}

export default DiscordIntegration;