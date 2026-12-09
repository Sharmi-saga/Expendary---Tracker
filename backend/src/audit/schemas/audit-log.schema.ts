import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type AuditLogDocument = AuditLog & Document;

@Schema({ timestamps: { createdAt: true, updatedAt: false } })
export class AuditLog {
  @Prop({ type: Types.ObjectId, ref: 'User', index: true })
  actorId?: Types.ObjectId;

  @Prop({ default: '' })
  actorEmail: string;

  @Prop({ default: 'user' })
  actorRole: string;

  // login | user.create | user.update | user.enable | user.disable | user.role | user.reset_password | user.delete
  @Prop({ required: true, index: true })
  action: string;

  @Prop({ type: Types.ObjectId, index: true })
  targetId?: Types.ObjectId;

  @Prop()
  targetEmail?: string;

  @Prop()
  details?: string;
}

export const AuditLogSchema = SchemaFactory.createForClass(AuditLog);
AuditLogSchema.index({ createdAt: -1 });
