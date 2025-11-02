// Sistema de mantenimiento para Karen Proyect Movil
// Empyrea Cloud - 2025

let handler = async (m, { conn, usedPrefix, command, args, isOwner }) => {
  
  if (!isOwner) {
    return m.reply('🚫 Solo el propietario puede usar este comando.')
  }

  const subcommand = args[0]?.toLowerCase()

  switch (subcommand) {
    case 'on':
    case 'enable':
      global.db.data.settings[conn.user.jid].maintenanceMode = true
      global.db.data.settings[conn.user.jid].maintenanceMessage = args.slice(1).join(' ') || 
        '🔧 Karen Proyect Movil está en mantenimiento. El bot estará disponible pronto.'
      
      await conn.reply(m.chat, '🔧 Modo mantenimiento ACTIVADO\n\n' + 
        'ℹ️ Solo los owners podrán usar el bot.', m)
      break

    case 'off':
    case 'disable':
      global.db.data.settings[conn.user.jid].maintenanceMode = false
      delete global.db.data.settings[conn.user.jid].maintenanceMessage
      
      await conn.reply(m.chat, '✅ Modo mantenimiento DESACTIVADO\n\n' + 
        'ℹ️ Todos los usuarios pueden usar el bot nuevamente.', m)
      break

    case 'status':
      const isActive = global.db.data.settings[conn.user.jid].maintenanceMode || false
      const message = global.db.data.settings[conn.user.jid].maintenanceMessage || 'Sin mensaje personalizado'
      
      await conn.reply(m.chat, `📊 Estado del modo mantenimiento:\n\n` +
        `• Estado: ${isActive ? '🔧 ACTIVO' : '✅ INACTIVO'}\n` +
        `• Mensaje: ${message}`, m)
      break

    case 'message':
    case 'msg':
      if (!args.slice(1).length) {
        return conn.reply(m.chat, `📝 Uso correcto:\n${usedPrefix + command} message <nuevo mensaje>`, m)
      }
      
      global.db.data.settings[conn.user.jid].maintenanceMessage = args.slice(1).join(' ')
      await conn.reply(m.chat, '✅ Mensaje de mantenimiento actualizado.', m)
      break

    default:
      await conn.reply(m.chat, 
        `🔧 *SISTEMA DE MANTENIMIENTO - KAREN PROYECT MOVIL*\n\n` +
        `📋 *Comandos disponibles:*\n\n` +
        `• \`${usedPrefix + command} on\` - Activar mantenimiento\n` +
        `• \`${usedPrefix + command} off\` - Desactivar mantenimiento\n` +
        `• \`${usedPrefix + command} status\` - Ver estado\n` +
        `• \`${usedPrefix + command} message <texto>\` - Cambiar mensaje\n\n` +
        `⚠️ *Nota:* En modo mantenimiento solo los owners pueden usar el bot.`, m)
      break
  }
}

handler.help = ['maintenance']
handler.tags = ['owner']
handler.command = ['maintenance', 'mantenimiento']
handler.owner = true

export default handler