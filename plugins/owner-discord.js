// Plugin de integración Discord para Karen Multi-Plataformas Bot
// Comandos de WhatsApp para manejar la integración con Discord

const handler = async function(m, { conn, text, usedPrefix, command, isOwner, isROwner }) {
  
  // Solo owners pueden usar estos comandos
  if (!isOwner && !isROwner) {
    return m.reply('❌ Solo los propietarios pueden usar comandos de Discord');
  }

  const discord = global.discordBot;
  if (!discord) {
    return m.reply('❌ Módulo de Discord no está disponible');
  }

  const args = text ? text.trim().split(' ') : [];
  const action = args[0];

  try {
    switch (command) {
      case 'dbridge':
        await handleBridge(m, args, discord);
        break;
      case 'dstatus':
        await handleStatus(m, discord);
        break;
      case 'dnotify':
        await handleNotify(m, args, discord);
        break;
      case 'dconnect':
        await handleConnect(m, discord);
        break;
      case 'ddisconnect':
        await handleDisconnect(m, discord);
        break;
    }
  } catch (error) {
    console.error('Discord plugin error:', error);
    m.reply('❌ Error ejecutando comando de Discord');
  }
};

/**
 * Manejar comando de bridge
 */
async function handleBridge(m, args, discord) {
  const action = args[0];
  
  switch (action) {
    case 'add':
      const discordChannelId = args[1];
      if (!discordChannelId) {
        return m.reply(`❌ Uso: /dbridge add <discord_channel_id>
        
🔍 Para obtener el ID del canal:
1. Activa modo desarrollador en Discord
2. Click derecho en el canal
3. Copiar ID del canal`);
      }
      
      discord.bridgeChannels.set(m.chat, discordChannelId);
      
      await m.reply(`✅ *Puente creado exitosamente*

📱 *WhatsApp:* ${m.chat}
💬 *Discord:* ${discordChannelId}

🔄 Los mensajes ahora se sincronizarán entre plataformas`);
      
      // Notificar en Discord
      await discord.sendAdminNotification(
        '🌉 Nuevo Puente Creado',
        `WhatsApp chat \`${m.chat}\` conectado con Discord channel \`${discordChannelId}\``,
        0x2ECC71
      );
      break;
      
    case 'remove':
      if (discord.bridgeChannels.delete(m.chat)) {
        m.reply('✅ Puente eliminado para este chat');
        await discord.sendAdminNotification(
          '🗑️ Puente Eliminado',
          `Puente removido para WhatsApp chat \`${m.chat}\``,
          0xF39C12
        );
      } else {
        m.reply('❌ No hay puente configurado para este chat');
      }
      break;
      
    case 'list':
      const bridges = Array.from(discord.bridgeChannels.entries())
        .map(([wa, dc]) => `• WA: \`${wa}\` → DC: \`${dc}\``)
        .join('\\n') || 'Sin puentes configurados';
      
      m.reply(`🌉 *Puentes Activos*

${bridges}

💡 *Comandos disponibles:*
• \`/dbridge add <channel_id>\` - Crear puente
• \`/dbridge remove\` - Eliminar puente
• \`/dbridge list\` - Listar puentes`);
      break;
      
    default:
      m.reply(`🌉 *Discord Bridge*

*Comandos disponibles:*
• \`/dbridge add <discord_channel_id>\` - Crear puente
• \`/dbridge remove\` - Eliminar puente  
• \`/dbridge list\` - Listar puentes activos

*¿Qué es un puente?*
Conecta este chat de WhatsApp con un canal de Discord para sincronizar mensajes automáticamente.`);
  }
}

/**
 * Manejar estado del bot Discord
 */
async function handleStatus(m, discord) {
  const uptime = process.uptime();
  const hours = Math.floor(uptime / 3600);
  const minutes = Math.floor((uptime % 3600) / 60);
  
  const status = `🤖 *Estado del Bot Discord*

${discord.isConnected ? '✅ *Conectado*' : '❌ *Desconectado*'}

📊 *Estadísticas:*
• Tiempo activo: ${hours}h ${minutes}m
• Puentes activos: ${discord.bridgeChannels.size}
• Usuario Discord: ${discord.client?.user?.tag || 'N/A'}

🔧 *Configuración:*
• Canal bridge: ${discord.config.bridgeChannel || 'No configurado'}
• Canal admin: ${discord.config.adminChannel || 'No configurado'}
• Canal logs: ${discord.config.logChannel || 'No configurado'}`;

  await m.reply(status);
}

/**
 * Manejar notificaciones a Discord
 */
async function handleNotify(m, args, discord) {
  if (args.length < 2) {
    return m.reply(`📢 *Enviar Notificación a Discord*

*Uso:* \`/dnotify <tipo> <mensaje>\`

*Tipos disponibles:*
• \`info\` - Información general
• \`success\` - Éxito/confirmación  
• \`warning\` - Advertencia
• \`error\` - Error/problema

*Ejemplo:*
\`/dnotify info El bot está funcionando correctamente\``);
  }
  
  const type = args[0];
  const message = args.slice(1).join(' ');
  
  const validTypes = ['info', 'success', 'warning', 'error'];
  if (!validTypes.includes(type)) {
    return m.reply('❌ Tipo inválido. Usa: info, success, warning, error');
  }
  
  await discord.sendAdminNotification(
    `📢 Notificación desde WhatsApp`,
    message,
    type === 'info' ? 0x3498DB : 
    type === 'success' ? 0x2ECC71 :
    type === 'warning' ? 0xF39C12 : 0xE74C3C
  );
  
  m.reply(`✅ Notificación enviada a Discord (${type})`);
}

/**
 * Conectar Discord bot
 */
async function handleConnect(m, discord) {
  if (discord.isConnected) {
    return m.reply('✅ Discord ya está conectado');
  }
  
  m.reply('🔄 Conectando a Discord...');
  
  const success = await discord.initialize();
  if (success) {
    m.reply('✅ Discord conectado exitosamente');
  } else {
    m.reply('❌ Error conectando a Discord. Verifica el token y configuración');
  }
}

/**
 * Desconectar Discord bot
 */
async function handleDisconnect(m, discord) {
  if (!discord.isConnected) {
    return m.reply('❌ Discord ya está desconectado');
  }
  
  await discord.disconnect();
  m.reply('🔌 Discord desconectado');
}

handler.help = ['dbridge', 'dstatus', 'dnotify', 'dconnect', 'ddisconnect'];
handler.tags = ['owner'];
handler.command = /^(d|discord)(bridge|status|notify|connect|disconnect)$/i;
handler.rowner = true;

export default handler;