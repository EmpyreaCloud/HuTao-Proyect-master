// Sistema de matrimonio para Karen Proyect Movil
// Actualizado y limpio - Empyrea Cloud

import fs from 'fs'
import path from 'path'

const marriagesFile = path.resolve('./src/database/casados.json')
let proposals = {}

function loadMarriages() {
  if (fs.existsSync(marriagesFile)) {
    const data = fs.readFileSync(marriagesFile, 'utf8')
    return JSON.parse(data)
  } else {
    return {}
  }
}

function saveMarriages(marriages) {
  // Crear directorio si no existe
  const dir = path.dirname(marriagesFile)
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
  fs.writeFileSync(marriagesFile, JSON.stringify(marriages, null, 2))
}

let marriages = loadMarriages()

function isKarenProyect() {
  try {
    const packageJson = JSON.parse(fs.readFileSync('./package.json', 'utf-8'))
    
    // Verificar que sea Karen Proyect Movil
    if (packageJson.name !== 'Karen-Proyect-Movil') return false
    if (!packageJson.repository?.url?.includes('Karen-Multi-Plataformas')) return false
    
    return true
  } catch (error) {
    console.error('Error al verificar proyecto:', error)
    return true // Permitir por defecto si hay error
  }
}

let handler = async (m, { conn, command, usedPrefix, args }) => {
  
  const isMarry = /^(marry)$/i.test(command)
  const isDivorce = /^(divorce)$/i.test(command)

  async function errorHandler(error) {
    await m.reply('❗️ Ocurrió un error.')
    console.log(error)
  }

  switch (true) {
    case isMarry:
      let user = global.db.data.users[m.sender]
      
      if (user.age < 18) {
        await m.reply('✧ Debes ser mayor de 18 años para casarte.')
        return
      }

      let sender = m.sender

      if (marriages[sender]) {
        await conn.reply(m.chat, 
          `❤️‍🔥 Ya estás casado/a con *@${marriages[sender].split('@')[0]}*\n> Puedes divorciarte usando el comando: *${usedPrefix}divorce*`, 
          m, { mentions: [marriages[sender]] })
        return
      }

      if (!m.mentionedJid || m.mentionedJid.length === 0) {
        await conn.reply(m.chat, 
          `❤️‍🔥 Debes mencionar a alguien para aceptar o proponer matrimonio.\n• Ejemplo:: *${usedPrefix + command} @${conn.user.jid.split('@')[0]}*`, 
          m, { mentions: [conn.user.jid] })
        return
      }

      let target = m.mentionedJid[0]

      if (marriages[target]) {
        await conn.reply(m.chat, 
          `🦋 @${target.split('@')[0]} ya está casado/a con: *@${marriages[target].split('@')[0]}*\n> Puedes proponer matrimonio a otra persona.`, 
          m, { mentions: [target, marriages[target]] })
        return
      }

      if (sender === target) {
        await m.reply('✧ ¡No puedes proponerte matrimonio a ti mismo!')
        return
      }

      // Si ya hay una propuesta del objetivo hacia el remitente, aceptar
      if (proposals[target] && proposals[target] === sender) {
        delete proposals[target]
        
        let senderName = conn.getName(sender)
        let targetName = conn.getName(target)
        
        marriages[sender] = target
        marriages[target] = sender
        saveMarriages(marriages)
        
        await conn.reply(m.chat, 
          `:･ﾟ✧ ¡Se han Casado! :･ﾟ✧\n\n> » *Esposo/a @${sender.split('@')[0]}* y *@${target.split('@')[0]}*\n\n\`\`\`Disfruten el día de casados\`\`\``, 
          m, { mentions: [sender, target] })
      } else {
        // Crear nueva propuesta
        let mentionedUser = m.mentionedJid && m.mentionedJid[0] ? m.mentionedJid[0] : 
                          m.fromMe ? conn.user.jid : m.sender
        
        proposals[sender] = target
        
        await conn.reply(m.chat, 
          `@${mentionedUser.split('@')[0]} te ha propuesto matrimonio, ¿aceptas?\n🦋 Aceptar:: *${usedPrefix + command} @${sender.split('@')[0]}*`, 
          m, { mentions: [sender, mentionedUser] })
      }
      break

    case isDivorce:
      let divorceUser = m.sender

      if (!marriages[divorceUser]) {
        await m.reply('✧ Tú no estás casado/a con nadie.')
        return
      }

      let exPartner = marriages[divorceUser]
      delete marriages[divorceUser]
      delete marriages[exPartner]
      saveMarriages(marriages)

      let userName = conn.getName(divorceUser)
      let exName = conn.getName(exPartner)

      await conn.reply(m.chat, 
        `🦋 @${divorceUser.split('@')[0]} y @${exPartner.split('@')[0]} se han divorciado 😿💔.`, 
        m, { mentions: [divorceUser, exPartner] })
      break
  }
}

handler.help = ['marry']
handler.tags = ['fun', 'group']
handler.command = ['marry', 'divorce']
handler.group = true

export default handler
