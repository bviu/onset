// deploy-commands.js
require('dotenv').config();
const { REST, Routes } = require('discord.js');
const fs = require('node:fs');
const path = require('node:path');

const commands = [];
const commandsPath = path.join(__dirname, 'commands');
const commandFiles = fs.readdirSync(commandsPath).filter(file => file.endsWith('.js'));

console.log('Scanning commands folder...');
for (const file of commandFiles) {
    const filePath = path.join(commandsPath, file);
    try {
        const command = require(filePath);
        if ('data' in command && 'execute' in command) {
            commands.push(command.data.toJSON());
            console.log(`[OK] Loaded: /${command.data.name}`);
        } else {
            console.log(`[SKIP] Invalid format in ${file} → missing data or execute`);
        }
    } catch (err) {
        console.error(`[ERROR] Failed to load ${file}:`);
        console.error(err);
    }
}

if (commands.length === 0) {
    console.error('No valid commands found. Check your /commands folder.');
    process.exit(1);
}

const rest = new REST({ version: '10' }).setToken(process.env.TOKEN);

(async () => {
    try {
        console.log(`\nDeploying ${commands.length} guild-specific commands...`);

        const data = await rest.put(
            Routes.applicationGuildCommands(process.env.CLIENT_ID, process.env.GUILD_ID),
            { body: commands }
        );

        console.log(`\nSUCCESS! Registered ${data.length} commands in guild ${process.env.GUILD_ID}`);
        console.log('They should appear in Discord within 5–60 seconds.');
        console.log('If they still dont show:');
        console.log('  • Restart the bot');
        console.log('  • Make sure bot has applications.commands scope & permission');
        console.log('  • Check .env has correct CLIENT_ID and GUILD_ID');
    } catch (error) {
        console.error('Deploy failed. Full error:');
        console.error(error);
        if (error.code === 50001) console.log('→ Bot missing access to the guild?');
        if (error.code === 401) console.log('→ Invalid or expired TOKEN');
        if (error.code === 50035) console.log('→ Invalid CLIENT_ID or GUILD_ID');
    }
})();