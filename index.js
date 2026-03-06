// index.js
require("dotenv").config({ path: "./.env" });
const { Client, GatewayIntentBits, Collection } = require("discord.js");
const fs = require("fs");
const path = require("path");

// Load environment variables
const { TOKEN } = process.env;
if (!TOKEN) {
    console.error("❌ TOKEN is missing in .env");
    process.exit(1);
}

// Create a Discord client
const client = new Client({ intents: [GatewayIntentBits.Guilds] });

// Setup commands collection
client.commands = new Collection();

// Load commands from the 'commands' folder
const commandsPath = path.join(__dirname, "commands");
if (fs.existsSync(commandsPath)) {
    const commandFiles = fs.readdirSync(commandsPath).filter(f => f.endsWith(".js"));
    for (const file of commandFiles) {
        const command = require(path.join(commandsPath, file));
        if (command.data && command.execute) {
            client.commands.set(command.data.name, command);
        } else {
            console.log(`⚠️ Skipping ${file} (missing data or execute function)`);
        }
    }
    console.log(`✅ Loaded ${client.commands.size} commands`);
} else {
    console.log("⚠️ No commands folder found, skipping commands loading");
}

// Load events from the 'events' folder
const eventsPath = path.join(__dirname, "events");
if (fs.existsSync(eventsPath)) {
    const eventFiles = fs.readdirSync(eventsPath).filter(f => f.endsWith(".js"));
    for (const file of eventFiles) {
        const event = require(path.join(eventsPath, file));
        if (event.once) {
            client.once(event.name, (...args) => event.execute(...args, client));
        } else {
            client.on(event.name, (...args) => event.execute(...args, client));
        }
    }
    console.log(`✅ Loaded ${eventFiles.length} events`);
} else {
    console.log("⚠️ No events folder found, skipping events loading");
}

// in index.js, around where you load events
const eventFiles = fs.readdirSync('./events').filter(file => file.endsWith('.js'));

for (const file of eventFiles) {
  const event = require(`./events/${file}`);
  if (event.once) {
    client.once(event.name, (...args) => event.execute(...args, client));
  } else {
    client.on(event.name, (...args) => event.execute(...args, client));
  }
}

// Handle interactions (slash commands)
client.on("interactionCreate", async (interaction) => {
    if (!interaction.isCommand()) return;

    const command = client.commands.get(interaction.commandName);
    if (!command) return;

    try {
        await command.execute(interaction);
    } catch (error) {
        console.error("❌ Error executing command:", error);
        if (interaction.replied || interaction.deferred) {
            await interaction.followUp({ content: "❌ Error executing command", ephemeral: true });
        } else {
            await interaction.reply({ content: "❌ Error executing command", ephemeral: true });
        }
    }
});

// Log ready state
client.once("ready", () => {
    console.log(`✅ ${client.user.tag} is online!`);
});

// Login to Discord
client.login(TOKEN);