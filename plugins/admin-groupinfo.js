/**
 * Plugin: Admin Group Info
 * Muestra información de grupos para configurar Discord bridges
 */

let handler = async (message, { conn, isOwner, isAdmin }) => {
  try {
    // Solo el owner puede usar este comando
    if (!isOwner) {
      return message.reply('❌ Solo el propietario del bot puede usar este comando.');
    }

    // Obtener todos los grupos
    const groups = Object.values(conn.chats).filter(chat => 
      chat.id.endsWith('@g.us') && chat.participants
    );

    if (groups.length === 0) {
      return message.reply('📊 No hay grupos disponibles en el bot.');
    }

    let responseText = '📋 **INFORMACIÓN DE GRUPOS**\n\n';
    responseText += '`Para configurar Discord bridge:`\n';
    responseText += '`!bridge add <GROUP_ID> [nombre]`\n\n';

    for (let i = 0; i < groups.length; i++) {
      const group = groups[i];
      const groupId = group.id;
      const groupName = group.subject || 'Sin nombre';
      const participantCount = group.participants?.length || 0;
      
      responseText += `**${i + 1}. ${groupName}**\n`;
      responseText += `📱 ID: \`${groupId}\`\n`;
      responseText += `👥 Participantes: ${participantCount}\n`;
      
      // Verificar si ya hay un bridge activo (si existe la integración)
      if (global.discordBot && global.discordBot.activeBridges?.has(groupId)) {
        responseText += `🟢 Bridge: ACTIVO\n`;
      } else {
        responseText += `🔴 Bridge: INACTIVO\n`;
      }
      
      responseText += `\n`;
    }

    responseText += '\n💡 **Tip:** Copia el ID del grupo que quieras conectar con Discord.';

    await message.reply(responseText);

  } catch (error) {
    console.error('Error en groupinfo:', error);
    await message.reply('❌ Ocurrió un error al obtener la información de grupos.');
  }
};

handler.help = ['groupinfo', 'grupos'];
handler.tags = ['owner'];
handler.command = /^(groupinfo|grupos|listgroups)$/i;
handler.owner = true;

export default handler;