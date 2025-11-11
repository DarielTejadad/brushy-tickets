const { Client, GatewayIntentBits, EmbedBuilder } = require('discord.js');
const client = new Client({ 
  intents: [
    GatewayIntentBits.Guilds, 
    GatewayIntentBits.GuildMembers
  ] 
});

client.on('ready', () => {
  console.log(`✅ Bot conectado como ${client.user.tag}`);
  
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
    const estado = interaction.options.getString('estado');
    const channel = interaction.channel;
    
    // IDs de tus roles
    const roles = {
      pendiente: '1437623936694095972',
      proceso: '1437623939332309154',
      terminado: '1437624191770955786',
      cancelado: '1437624196506193960'
    };
    
    try {
      // Obtener el usuario que abrió el ticket
      // Buscar en el nombre del canal o en el tema del canal
      const ticketUser = await getTicketUser(channel);
      
      if (!ticketUser) {
        await interaction.reply({
          content: '❌ No se pudo identificar al usuario del ticket.',
          ephemeral: true
        });
        return;
      }
      
      // Quitar todos los roles de estado al usuario del ticket
      for (let rolId of Object.values(roles)) {
        const rol = interaction.guild.roles.cache.get(rolId);
        if (rol && ticketUser.roles.cache.has(rolId)) {
          await ticketUser.roles.remove(rolId);
        }
      }
      
      // Asignar el nuevo rol al usuario del ticket
      const nuevoRol = interaction.guild.roles.cache.get(roles[estado]);
      await ticketUser.roles.add(nuevoRol);
      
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
      
    } catch (error) {
      console.error('Error:', error);
      await interaction.reply({
        content: '❌ Hubo un error al asignar el rol. Asegúrate de que el bot tenga permisos.',
        ephemeral: true
      });
    }
  }
});

// Función para obtener el usuario del ticket
async function getTicketUser(channel) {
  try {
    // Método 1: Buscar en el nombre del canal (formato: ticket-username-1234)
    const channelName = channel.name.toLowerCase();
    if (channelName.includes('ticket-')) {
      const username = channelName.split('-')[1];
      const member = channel.guild.members.cache.find(m => 
        m.user.username.toLowerCase() === username
      );
      if (member) return member;
    }
    
    // Método 2: Buscar en el tema del canal
    if (channel.topic) {
      const userIdMatch = channel.topic.match(/<@!?(\d+)>/);
      if (userIdMatch) {
        const userId = userIdMatch[1];
        return await channel.guild.members.fetch(userId);
      }
    }
    
    // Método 3: Buscar el primer mensaje del canal
    const messages = await channel.messages.fetch({ limit: 10 });
    const welcomeMessage = messages.find(msg => 
      msg.content.includes('bienvenido') || 
      msg.content.includes('ticket') ||
      msg.author.bot
    );
    
    if (welcomeMessage) {
      const mentions = welcomeMessage.mentions.users.first();
      if (mentions) {
        return await channel.guild.members.fetch(mentions.id);
      }
    }
    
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
      const ticketUser = await getTicketUser(channel);
      if (ticketUser) {
        const roles = {
          pendiente: '1437623936694095972',
          proceso: '1437623939332309154',
          terminado: '1437624191770955786',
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
