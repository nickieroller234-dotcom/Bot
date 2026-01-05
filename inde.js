const { Client, LocalAuth } = require('whatsapp-web.js');
const qrcode = require('qrcode-terminal');

const client = new Client({
    authStrategy: new LocalAuth(),
    puppeteer: {
        headless: true,
        args: [
            '--no-sandbox',
            '--disable-setuid-sandbox',
            '--disable-dev-shm-usage',
            '--disable-accelerated-2d-canvas',
            '--no-first-run',
            '--no-zygote',
            '--single-process',
            '--disable-gpu'
        ]
    }
});

client.on('qr', (qr) => {
    console.log('--- DAF BOT SETUP ---');
    qrcode.generate(qr, {small: true});
});

client.on('ready', () => {
    console.log('DAF Bot is Online!');
});

client.on('message', async (msg) => {
    const chat = await msg.getChat();
    
    // Auto-reply for Private Messages (Offline mode)
    if (!chat.isGroup) {
        msg.reply("👋 Hello! DAF Bot here. My owner is currently away. I'm busy protecting groups right now!");
        return;
    }

    const authorId = msg.author || msg.from;
    const messageContent = msg.body.toLowerCase();
    const groupParticipants = chat.participants;
    const sender = groupParticipants.find(p => p.id._serialized === authorId);
    const isAdmin = sender ? (sender.isAdmin || sender.isSuperAdmin) : false;

    // !help Command
    if (msg.body === '!help') {
        msg.reply(`*DAF BOT COMMANDS*\n\n*Admin:*\n• !mute / !unmute\n• !kick (reply to user)\n• !tagall\n\n*Public:*\n• !status\n• !help\n\n*Protection:*\nLinks from non-admins are auto-deleted.`);
    }

    // Link Protector
    const urlRegex = /(https?:\/\/[^\s]+)/g;
    if (urlRegex.test(messageContent) && !isAdmin) {
        try { await msg.delete(true); } catch (e) {}
    }

    // Mute/Unmute
    if (msg.body === '!mute' && isAdmin) {
        await chat.setMessagesAdminsOnly(true);
        msg.reply('🤐 Muted.');
    }
    if (msg.body === '!unmute' && isAdmin) {
        await chat.setMessagesAdminsOnly(false);
        msg.reply('🔊 Unmuted.');
    }

    // Kick
    if (msg.body.startsWith('!kick') && isAdmin) {
        const quotedMsg = await msg.getQuotedMessage();
        if (quotedMsg) await chat.removeParticipants([quotedMsg.author]);
    }

    // Tag All
    if (msg.body === '!tagall' && isAdmin) {
        let mentions = [];
        let text = "📢 *Attention:* \n\n";
        for (let participant of chat.participants) {
            const contact = await client.getContactById(participant.id._serialized);
            mentions.push(contact);
            text += `@${participant.id.user} `;
        }
        await chat.sendMessage(text, { mentions });
    }
});

client.on('group_join', async (notification) => {
    const chat = await notification.getChat();
    chat.sendMessage(`Welcome! I am DAF. I moderate this group.`);
});

client.initialize();
