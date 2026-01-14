
require('dotenv').config();
const TelegramBot = require('node-telegram-bot-api');
const { instagramSave } = require('instagram-save'); 
const axios = require('axios');
const fs = require('fs');
const path = require('path');


const isValidUrl = require('./utils/isValidUrl');
const extractInstagramUrl = require('./utils/extractInstagramUrl');


if (!process.env.BOT_TOKEN) {
    console.error('❌ XATO: .env faylida BOT_TOKEN topilmadi!');
    console.log('📝 .env faylini tekshiring:');
    console.log('   BOT_TOKEN=bot_father_dan_olgan_tokeningiz');
    process.exit(1);
}

const BOT_TOKEN = process.env.BOT_TOKEN;
const bot = new TelegramBot(BOT_TOKEN, { polling: true });


const DOWNLOAD_DIR = path.join(__dirname, 'downloads');
if (!fs.existsSync(DOWNLOAD_DIR)) {
    fs.mkdirSync(DOWNLOAD_DIR, { recursive: true });
    console.log(`📁 Papka yaratildi: ${DOWNLOAD_DIR}`);
}


async function downloadVideo(videoUrl, outputPath) {
    const response = await axios({
        method: 'GET',
        url: videoUrl,
        responseType: 'stream',
        timeout: 60000, 
        headers: {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
    });

    const writer = fs.createWriteStream(outputPath);
    response.data.pipe(writer);

    return new Promise((resolve, reject) => {
        writer.on('finish', resolve);
        writer.on('error', reject);
    });
}


bot.onText(/\/start/, (msg) => {
    const chatId = msg.chat.id;
    bot.sendMessage(
        chatId,
        '👋 *Instagram Video Yuklovchi Bot*\n\n' +
        '📤 *Qanday ishlatiladi:*\n' +
        '1. Instagramdagi video postning havolasini nusxalang\n' +
        '2. Havolani shu yerga yuboring\n\n' +
        '✅ *Qoʻllab-quvvatlanadigan formatlar:*\n' +
        '• Reels video\n' +
        '• Oddiy post video\n' +
        '• IGTV video\n\n' +
        '⚠️ *Eslatma:* Faqat ochiq (public) postlar yuklanadi',
        { parse_mode: 'Markdown' }
    );
});


bot.onText(/\/help/, (msg) => {
    const chatId = msg.chat.id;
    bot.sendMessage(
        chatId,
        '🆘 *Yordam*\n\n' +
        '*Namuna havolalar:*\n' +
        '• https://www.instagram.com/reels/ABC123/\n' +
        '• https://www.instagram.com/p/XYZ456/\n' +
        '• https://www.instagram.com/tv/DEF789/\n\n' +
        '*Muammo boʻlsa:*\n' +
        '1. Havolani toʻgʻri nusxalaganingizga ishonch hosil qiling\n' +
        '2. Internet aloqasini tekshiring\n' +
        '3. Video mavjudligiga amin boʻling',
        { parse_mode: 'Markdown' }
    );
});


bot.on('message', async (msg) => {
    const chatId = msg.chat.id;
    const text = msg.text?.trim();

    
    if (!text) {
        return bot.sendMessage(chatId, '📝 Iltimos, Instagram video havolasini yuboring.');
    }

    
    if (text.startsWith('/')) {
        return;
    }

    
    if (!isValidUrl(text)) {
        return bot.sendMessage(
            chatId,
            '❌ *Notoʻgʻri format!*\nIltimos, toʻgʻri Instagram havolasi yuboring.',
            { parse_mode: 'Markdown' }
        );
    }

    
    const instaUrl = extractInstagramUrl(text);
    if (!instaUrl) {
        return bot.sendMessage(
            chatId,
            '❌ *Instagram havolasi emas!*\nFaqat Instagram (instagram.com) havolalari qabul qilinadi.',
            { parse_mode: 'Markdown' }
        );
    }

    console.log(`📩 Yangi soʻrov: ${instaUrl}`);

    
    try {
       
        const loadingMsg = await bot.sendMessage(
            chatId,
            '⏳ *Video maʼlumotlari olinmoqda...*',
            { parse_mode: 'Markdown' }
        );

       (instagram-save)
        let result;
        try {
            result = await instagramSave(instaUrl);
            console.log('Instagram API javobi:', JSON.stringify(result, null, 2));
        } catch (apiError) {
            console.error('Instagram API xatosi:', apiError);
            await bot.editMessageText(
                '❌ *Instagramdan maʼlumot olishda xatolik!*\n' +
                'Post mavjudligini tekshiring yoki keyinroq urinib koʻring.',
                {
                    chat_id: chatId,
                    message_id: loadingMsg.message_id,
                    parse_mode: 'Markdown'
                }
            );
            return;
        }

       
        if (!result || !result.medias || result.medias.length === 0) {
            await bot.editMessageText(
                '❌ *Video topilmadi!*\n' +
                'Bu postda video mavjud emas yoki post ochiq emas.',
                {
                    chat_id: chatId,
                    message_id: loadingMsg.message_id,
                    parse_mode: 'Markdown'
                }
            );
            return;
        }

        
        const video = result.medias[0];
        if (!video.url) {
            await bot.editMessageText(
                '❌ *Video manzili topilmadi!*',
                {
                    chat_id: chatId,
                    message_id: loadingMsg.message_id,
                    parse_mode: 'Markdown'
                }
            );
            return;
        }

        
        await bot.editMessageText(
            '📥 *Video yuklanmoqda...*\n' +
            `📊 Sifat: ${video.quality || 'yuqori'}\n` +
            `⏳ Iltimos, kuting...`,
            {
                chat_id: chatId,
                message_id: loadingMsg.message_id,
                parse_mode: 'Markdown'
            }
        );

       
        const baseName = `insta_${Date.now()}`;
        const videoPath = path.join(DOWNLOAD_DIR, `${baseName}.mp4`);

        try {
            await downloadVideo(video.url, videoPath);
        } catch (downloadError) {
            console.error('Video yuklash xatosi:', downloadError);
            await bot.editMessageText(
                '❌ *Video yuklashda xatolik!*\n' +
                'Internet aloqasini tekshiring yoki keyinroq urinib koʻring.',
                {
                    chat_id: chatId,
                    message_id: loadingMsg.message_id,
                    parse_mode: 'Markdown'
                }
            );
            return;
        }

        
        const stats = fs.statSync(videoPath);
        const fileSizeMB = (stats.size / (1024 * 1024)).toFixed(2);

         await bot.sendVideo(
            chatId,
            videoPath,
            {
                caption: `✅ *Instagramdan yuklandi!*\n` +
                        `📊 Hajmi: ${fileSizeMB} MB\n` +
                        `📅 ${new Date().toLocaleDateString('uz-UZ')}`,
                parse_mode: 'Markdown'
            }
        );

       
        await bot.deleteMessage(chatId, loadingMsg.message_id);

        
        fs.unlinkSync(videoPath);
        console.log(`✅ Video muvaffaqiyatli yuklandi: ${instaUrl}`);

    } catch (error) {
        console.error('❌ Umumiy xatolik:', error);
        
        
        let errorMessage = '❌ *Nomaʼlum xatolik yuz berdi!*\nIltimos, keyinroq urinib koʻring.';
        
        if (error.message.includes('timeout')) {
            errorMessage = '⏳ *Vaqt tugadi!*\nVideo juda katta yoki internet sekin.';
        } else if (error.message.includes('ENOTFOUND')) {
            errorMessage = '🌐 *Internet aloqasi yoʻq!*\nInternetingizni tekshiring.';
        }
        
        await bot.sendMessage(chatId, errorMessage, { parse_mode: 'Markdown' });
    }
});


process.on('SIGINT', () => {
    console.log('\n🛑 Bot toʻxtatilmoqda...');
    
    
    if (fs.existsSync(DOWNLOAD_DIR)) {
        try {
            const files = fs.readdirSync(DOWNLOAD_DIR);
            files.forEach(file => {
                const filePath = path.join(DOWNLOAD_DIR, file);
                if (file.endsWith('.mp4')) {
                    fs.unlinkSync(filePath);
                    console.log(`🗑️ Oʻchirildi: ${file}`);
                }
            });
        } catch (cleanError) {
            console.error('Fayllarni tozalashda xatolik:', cleanError);
        }
    }
    
    console.log('👋 Bot toʻxtatildi!');
    process.exit(0);
});


console.log('🚀 Bot ishga tushmoqda...');
console.log(`📁 Yuklash papkasi: ${DOWNLOAD_DIR}`);
console.log('⏳ Xabarlarni kutmoqda...\n');