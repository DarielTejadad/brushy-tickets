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
      name: 'estado',
      description: 'Asigna un estado al ticket actual',
      options: [{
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
      }]
    }
  ];
  
  client.application.commands.set(commands)
    .then(() => console.log('✅ Comandos registrados'))
    .catch(console.error);
});

client.on('interactionCreate', async (interaction) => {
  if (!interaction.isCommand()) return;
  
  if (interaction.commandName === 'estado') {
    const estado = interaction.options.getString('estado');
    const member = interaction.member;
    
    // IDs de tus roles
    const roles = {
      pendiente: '1437623936694095972',
      proceso: '1437623939332309154',
      terminado: '1437624191770955786',
      cancelado: '1437624196506193960'
    };
    
    try {
      // Quitar todos los roles de estado
      for (let rolId of Object.values(roles)) {
        const rol = interaction.guild.roles.cache.get(rolId);
        if (rol && member.roles.cache.has(rolId)) {
          await member.roles.remove(rolId);
        }
      }
      
      // Asignar el nuevo rol
      const nuevoRol = interaction.guild.roles.cache.get(roles[estado]);
      await member.roles.add(nuevoRol);
      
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

client.login(process.env.TOKEN);
