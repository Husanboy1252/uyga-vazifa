import { Injectable, OnModuleInit } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { Bot, BotDocument } from 'src/schema/bot.schema';
import TelegramBot from 'node-telegram-bot-api';

@Injectable()
export class BotService implements OnModuleInit {
  private bot: TelegramBot;

  constructor(@InjectModel(Bot.name) private botModel: Model<BotDocument>) {
    this.bot = new TelegramBot(process.env.BOT_TOKEN as string, { polling: true });
  }

  onModuleInit() {
    this.bot.on('message', (msg) => this.handleMessages(msg));
  }

  private async handleMessages(msg: TelegramBot.Message) {
    const chatId = msg.chat.id;
    const text = msg.text?.trim(); // Ortiqcha bo'shliqlarni olib tashlaydi
    
    let user = await this.botModel.findOne({ ChatId: chatId });

    // 1. START BUYRUG'I
    if (text === '/start') {
      if (!user) {
        user = await this.botModel.create({
          ChatId: chatId,
          name: msg.from?.first_name ,
          step: 0,
          score: 0
        });
      } else {
        user.step = 0; // Qaytadan boshlasa stepni nolga tushiramiz
        await user.save();
      }
      
      return this.bot.sendMessage(chatId, `Salom fuqoro!`, {
        reply_markup: {
          keyboard: [[{ text: 'Masalalar' }]],
          resize_keyboard: true
        }
      });
    }

    // 2. MASALALAR TUGMASI (Probel olib tashlandi)
    else if (text === 'Masalalar') {
      if (!user) {
        user = await this.botModel.create({
          ChatId: chatId,
          name: msg.from?.first_name,
          step: 0,
          score: 0
        });
      }

      user.step = 1;
      user.score = 0;
      await user.save(); 

      return this.generateQuestion(chatId, user);
    }

    // 3. JAVOBLARNI TEKSHIRISH (Faqat user step 1 va 10 orasida bo'lsa)
    else if (user && user.step > 0 && user.step <= 10) {
      if (!text) return;

      const answer = parseInt(text);

      if (isNaN(answer)) {
        return this.bot.sendMessage(chatId, "Iltimos, javobni son ko'rinishida yuboring!");
      }

      if (answer === user.last_answer) {
        user.score += 1;
        await this.bot.sendMessage(chatId, "✅ To'g'ri!");
      } else {
        await this.bot.sendMessage(chatId, `❌ Noto'g'ri! Javob: ${user.last_answer}`);
      }

      if (user.step >= 10) {
        await this.bot.sendMessage(chatId, `Sinov tugadi! 🎉\nNatijangiz: 10 tadan ${user.score} ta.`);
        user.step = 0;
        await user.save();
      } else {
        user.step += 1;
        await user.save();
        return this.generateQuestion(chatId, user);
      }
    }
  }

  private async generateQuestion(chatId: number, user: any) {
    const n1 = Math.floor(Math.random() * 20) + 1;
    const n2 = Math.floor(Math.random() * 20) + 1;
    
    user.last_answer = n1 + n2;
    await user.save();
    
    await this.bot.sendMessage(chatId, `${user.step}-masala: ${n1} + ${n2} = ?`);
  }
}
