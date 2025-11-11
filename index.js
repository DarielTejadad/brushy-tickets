const { Client, GatewayIntentBits, EmbedBuilder } = require('discord.js');
const client = new Client({ 
  intents: [
    GatewayIntentBits.Guilds, 
    GatewayIntentBits.GuildMembers
  ] 
});

client.on('ready', () => {
  console.log(`✅ Bot conectado como ${client.user.tag}`);
  console.log(`🔍 Bot ID: ${client.user.id}`);
  console.log(`🏠 Servidores: ${client.guilds.cache.size}`);
  
  // Registrar comando slash
  const commands = [
    {
      name: 'ticket',
      description: 'Gestiona el estado del ticket actual',
      options: [
        {
          name: 'estado',
          description: 'Selecciona el estado del ticket',
          type: 3, // STRING
          required: true,
          choices: [
            { name: 'pendiente', value: 'pendiente' },
            { name: 'en proceso', value: 'proceso' },
            { name: 'terminado', value: 'terminado' },
            { name: 'cancelado', value: 'cancelado' }
          ]
        }
      ]
    }
  ];
  
  client.application.commands.set(commands)
    .then(() => console.log('✅ Comandos registrados'))
    .catch(console.error);
});

client.on('interactionCreate', async (interaction) => {
  if (!interaction.isCommand()) return;
  
  if (interaction.commandName === 'ticket') {
    try {
      const estado = interaction.options.getString('estado');
      const channel = interaction.channel;
      
      // IDs de tus roles
      const roles = {
        pendiente: '1437623936694095972',
        proceso: '1437623939332309154',
        terminado: '1437624169490550845',
        cancelado: '1437624196506193960'
      };
      
      console.log(`🎫 Usuario ${interaction.user.tag} intenta cambiar estado a: ${estado}`);
      
      // Obtener el usuario que abrió el ticket
      const ticketUser = await getTicketUser(channel);
      
      if (!ticketUser) {
        console.log('❌ No se pudo identificar al usuario del ticket');
        await interaction.reply({
          content: '❌ No se pudo identificar al usuario del ticket.',
          ephemeral: true
        });
        return;
      }
      
      console.log(`✅ Usuario del ticket identificado: ${ticketUser.user.tag}`);
      
      // Verificar que el bot puede gestionar roles
      const botMember = interaction.guild.members.cache.get(client.user.id);
      const botHighestRole = botMember.roles.highest;
      
      for (let rolId of Object.values(roles)) {
        const rol = interaction.guild.roles.cache.get(rolId);
        if (rol) {
          if (rol.position >= botHighestRole.position) {
            console.log(`❌ El rol ${rol.name} está por encima del rol del bot`);
            await interaction.reply({
              content: `❌ El rol **${rol.name}** está por encima del rol del bot. Ajusta la jerarquía de roles.`,
              ephemeral: true
            });
            return;
          }
        }
      }
      
      // Quitar todos los roles de estado al usuario del ticket
      console.log('🔄 Quitando roles de estado...');
      for (let rolId of Object.values(roles)) {
        const rol = interaction.guild.roles.cache.get(rolId);
        if (rol && ticketUser.roles.cache.has(rolId)) {
          await ticketUser.roles.remove(rolId);
          console.log(`✅ Rol removido: ${rol.name}`);
        }
      }
      
      // Asignar el nuevo rol al usuario del ticket
      const nuevoRol = interaction.guild.roles.cache.get(roles[estado]);
      if (!nuevoRol) {
        console.log(`❌ No se encontró el rol para el estado: ${estado}`);
        await interaction.reply({
          content: `❌ No se encontró el rol para el estado: ${estado}`,
          ephemeral: true
        });
        return;
      }
      
      await ticketUser.roles.add(nuevoRol);
      console.log(`✅ Rol asignado: ${nuevoRol.name}`);
      
      // Mensajes de confirmación
      const mensajes = {
        pendiente: '⏳ El ticket ahora está **pendiente** de revisión.',
        proceso: '🔄 El ticket está **en proceso** de resolución.',
        terminado: '✅ El ticket ha sido **terminado** correctamente.',
        cancelado: '❌ El ticket ha sido **cancelado**.'
      };
      
      const embed = new EmbedBuilder()
        .setTitle('🎫 Estado del Ticket Actualizado')
        .setDescription(mensajes[estado])
        .addFields(
          { name: 'Usuario del ticket', value: `${ticketUser}`, inline: true },
          { name: 'Actualizado por', value: `${interaction.user}`, inline: true }
        )
        .setColor(0x3498db)
        .setFooter({ text: 'Brushy Tickets | Sistema de Soporte' });
      
      await interaction.reply({ embeds: [embed] });
      console.log(`✅ Estado actualizado exitosamente`);
      
    } catch (error) {
      console.error('Error completo:', error);
      
      let errorMessage = '❌ Hubo un error al asignar el rol.';
      
      if (error.code === 50013) {
        errorMessage = '❌ El bot no tiene permisos suficientes para gestionar este rol.';
      } else if (error.code === 10011) {
        errorMessage = '❌ No se encontró el rol especificado.';
      } else if (error.code === 50001) {
        errorMessage = '❌ El bot no tiene acceso a este rol.';
      }
      
      await interaction.reply({
        content: errorMessage,
        ephemeral: true
      });
    }
  }
});

// Función para obtener el usuario del ticket
async function getTicketUser(channel) {
  try {
    console.log(`🔍 Buscando usuario en canal: ${channel.name}`);
    
    // Método 1: Buscar en el nombre del canal (formato: ticket-username-1234)
    const channelName = channel.name.toLowerCase();
    if (channelName.includes('ticket-')) {
      const parts = channelName.split('-');
      if (parts.length >= 2) {
        const username = parts[1];
        console.log(`🔍 Buscando usuario con nombre: ${username}`);
        
        const member = channel.guild.members.cache.find(m => 
          m.user.username.toLowerCase() === username
        );
        
        if (member) {
          console.log(`✅ Usuario encontrado por nombre: ${member.user.tag}`);
          return member;
        }
      }
    }
    
    // Método 2: Buscar en el tema del canal
    if (channel.topic) {
      console.log(`🔍 Buscando en topic del canal: ${channel.topic}`);
      const userIdMatch = channel.topic.match(/<@!?(\d+)>/);
      if (userIdMatch) {
        const userId = userIdMatch[1];
        const member = await channel.guild.members.fetch(userId);
        if (member) {
          console.log(`✅ Usuario encontrado por topic: ${member.user.tag}`);
          return member;
        }
      }
    }
    
    // Método 3: Buscar el primer mensaje del canal
    console.log(`🔍 Buscando en mensajes del canal...`);
    const messages = await channel.messages.fetch({ limit: 10 });
    const welcomeMessage = messages.find(msg => 
      msg.content.includes('bienvenido') || 
      msg.content.includes('ticket') ||
      msg.author.bot
    );
    
    if (welcomeMessage) {
      const mentions = welcomeMessage.mentions.users.first();
      if (mentions) {
        const member = await channel.guild.members.fetch(mentions.id);
        if (member) {
          console.log(`✅ Usuario encontrado por mensaje: ${member.user.tag}`);
          return member;
        }
      }
    }
    
    console.log(`❌ No se encontró usuario del ticket`);
    return null;
  } catch (error) {
    console.error('Error al obtener usuario del ticket:', error);
    return null;
  }
}

// Escuchar cuando se cierra un ticket para quitar roles
client.on('channelDelete', async (channel) => {
  if (channel.name.includes('ticket-')) {
    try {
      console.log(`🗑️ Ticket cerrado: ${channel.name}`);
      const ticketUser = await getTicketUser(channel);
      if (ticketUser) {
        const roles = {
          pendiente: '1437623936694095972',
          proceso: '1437623939332309154',
          terminado: '1437624169490550845',
          cancelado: '1437624196506193960'
        };
        
        // Quitar todos los roles de estado
        for (let rolId of Object.values(roles)) {
          const rol = channel.guild.roles.cache.get(rolId);
          if (rol && ticketUser.roles.cache.has(rolId)) {
            await ticketUser.roles.remove(rolId);
          }
        }
        
        console.log(`✅ Roles removidos de ${ticketUser.user.tag} al cerrar ticket`);
      }
    } catch (error) {
      console.error('Error al remover roles al cerrar ticket:', error);
    }
  }
});

client.login(process.env.TOKEN);
