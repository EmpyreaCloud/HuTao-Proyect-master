// Sistema de Backup Automático para Karen Proyect Movil
// Empyrea Cloud - 2025

import fs from 'fs'
import path from 'path'
import { exec } from 'child_process'

let handler = async (m, { conn, usedPrefix, command, args, isOwner }) => {
  
  if (!isOwner) {
    return m.reply('🚫 Solo el propietario puede usar este comando.')
  }

  const subcommand = args[0]?.toLowerCase()

  switch (subcommand) {
    case 'create':
    case 'backup':
      await createBackup(m, conn)
      break

    case 'restore':
      if (!args[1]) {
        return conn.reply(m.chat, `📝 Uso: ${usedPrefix + command} restore <nombre_archivo>`, m)
      }
      await restoreBackup(m, conn, args[1])
      break

    case 'list':
      await listBackups(m, conn)
      break

    case 'auto':
      const action = args[1]?.toLowerCase()
      if (action === 'on') {
        global.db.data.settings[conn.user.jid].autoBackup = true
        await conn.reply(m.chat, '✅ Backup automático ACTIVADO\n\n' +
          'ℹ️ Se creará un backup cada 6 horas.', m)
      } else if (action === 'off') {
        global.db.data.settings[conn.user.jid].autoBackup = false
        await conn.reply(m.chat, '❌ Backup automático DESACTIVADO', m)
      } else {
        const isActive = global.db.data.settings[conn.user.jid].autoBackup || false
        await conn.reply(m.chat, `📊 Backup automático: ${isActive ? '✅ ACTIVO' : '❌ INACTIVO'}`, m)
      }
      break

    case 'clean':
      await cleanOldBackups(m, conn)
      break

    default:
      await conn.reply(m.chat, 
        `💾 *SISTEMA DE BACKUP - KAREN PROYECT MOVIL*\n\n` +
        `📋 *Comandos disponibles:*\n\n` +
        `• \`${usedPrefix + command} create\` - Crear backup manual\n` +
        `• \`${usedPrefix + command} list\` - Listar backups\n` +
        `• \`${usedPrefix + command} restore <archivo>\` - Restaurar backup\n` +
        `• \`${usedPrefix + command} auto on/off\` - Backup automático\n` +
        `• \`${usedPrefix + command} clean\` - Limpiar backups antiguos\n\n` +
        `📁 Los backups se guardan en: \`./backups/\``, m)
      break
  }
}

async function createBackup(m, conn) {
  try {
    const backupDir = './backups'
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true })
    }

    const timestamp = new Date().toISOString().replace(/[:.]/g, '-')
    const backupName = `karen-backup-${timestamp}.json`
    const backupPath = path.join(backupDir, backupName)

    // Crear backup de la base de datos
    const backupData = {
      timestamp: new Date().toISOString(),
      version: 'V2.3',
      data: global.db.data,
      settings: {
        botname: global.botname,
        author: global.author,
        packname: global.packname
      }
    }

    fs.writeFileSync(backupPath, JSON.stringify(backupData, null, 2))

    await conn.reply(m.chat, 
      `✅ *BACKUP CREADO EXITOSAMENTE*\n\n` +
      `📁 Archivo: \`${backupName}\`\n` +
      `📊 Tamaño: ${(fs.statSync(backupPath).size / 1024 / 1024).toFixed(2)} MB\n` +
      `🕒 Fecha: ${new Date().toLocaleString('es-ES')}`, m)

  } catch (error) {
    console.error('Error creating backup:', error)
    await m.reply('❌ Error al crear el backup: ' + error.message)
  }
}

async function restoreBackup(m, conn, filename) {
  try {
    const backupPath = path.join('./backups', filename)
    
    if (!fs.existsSync(backupPath)) {
      return conn.reply(m.chat, '❌ Archivo de backup no encontrado.', m)
    }

    const backupData = JSON.parse(fs.readFileSync(backupPath, 'utf8'))
    
    // Crear backup de seguridad actual antes de restaurar
    await createBackup(m, conn)
    
    // Restaurar datos
    global.db.data = backupData.data
    await global.db.write()

    await conn.reply(m.chat, 
      `✅ *BACKUP RESTAURADO EXITOSAMENTE*\n\n` +
      `📁 Archivo: \`${filename}\`\n` +
      `🕒 Backup del: ${new Date(backupData.timestamp).toLocaleString('es-ES')}\n\n` +
      `⚠️ Se creó un backup de seguridad antes de la restauración.`, m)

  } catch (error) {
    console.error('Error restoring backup:', error)
    await m.reply('❌ Error al restaurar el backup: ' + error.message)
  }
}

async function listBackups(m, conn) {
  try {
    const backupDir = './backups'
    if (!fs.existsSync(backupDir)) {
      return conn.reply(m.chat, '📂 No hay backups disponibles.', m)
    }

    const files = fs.readdirSync(backupDir)
      .filter(file => file.endsWith('.json'))
      .map(file => {
        const filePath = path.join(backupDir, file)
        const stats = fs.statSync(filePath)
        return {
          name: file,
          size: (stats.size / 1024 / 1024).toFixed(2),
          date: stats.mtime
        }
      })
      .sort((a, b) => b.date - a.date)

    if (files.length === 0) {
      return conn.reply(m.chat, '📂 No hay backups disponibles.', m)
    }

    let message = `📦 *LISTA DE BACKUPS DISPONIBLES*\n\n`
    files.forEach((file, index) => {
      message += `${index + 1}. \`${file.name}\`\n`
      message += `   📊 ${file.size} MB - 🕒 ${file.date.toLocaleString('es-ES')}\n\n`
    })

    message += `💡 *Usar:* \`.backup restore <nombre_archivo>\``

    await conn.reply(m.chat, message, m)

  } catch (error) {
    console.error('Error listing backups:', error)
    await m.reply('❌ Error al listar backups: ' + error.message)
  }
}

async function cleanOldBackups(m, conn) {
  try {
    const backupDir = './backups'
    if (!fs.existsSync(backupDir)) {
      return conn.reply(m.chat, '📂 No hay backups para limpiar.', m)
    }

    const files = fs.readdirSync(backupDir)
      .filter(file => file.endsWith('.json'))
      .map(file => {
        const filePath = path.join(backupDir, file)
        const stats = fs.statSync(filePath)
        return { name: file, path: filePath, date: stats.mtime }
      })
      .sort((a, b) => b.date - a.date)

    // Mantener solo los últimos 10 backups
    const toDelete = files.slice(10)
    
    if (toDelete.length === 0) {
      return conn.reply(m.chat, '✅ No hay backups antiguos para limpiar.', m)
    }

    toDelete.forEach(file => {
      fs.unlinkSync(file.path)
    })

    await conn.reply(m.chat, 
      `🗑️ *LIMPIEZA COMPLETADA*\n\n` +
      `📊 Archivos eliminados: ${toDelete.length}\n` +
      `📁 Backups restantes: ${files.length - toDelete.length}`, m)

  } catch (error) {
    console.error('Error cleaning backups:', error)
    await m.reply('❌ Error al limpiar backups: ' + error.message)
  }
}

handler.help = ['backup']
handler.tags = ['owner']
handler.command = ['backup', 'respaldo']
handler.owner = true

export default handler