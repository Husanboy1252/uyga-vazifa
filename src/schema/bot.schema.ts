import { Prop, Schema, SchemaFactory } from "@nestjs/mongoose";

export type BotDocument =Bot & Document

@Schema({timestamps: true, versionKey: false})
export class Bot {
     @Prop() 
    name: string;
@Prop({required: true})
ChatId: number;


  @Prop({ default: 0 })
  step: number;

  @Prop({ default: 0 })
  score: number; 

  @Prop()
  last_answer: number;
}

export const botSchema = SchemaFactory.createForClass(Bot)
