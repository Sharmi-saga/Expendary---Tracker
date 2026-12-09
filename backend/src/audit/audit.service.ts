import { Injectable, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import { AuditLog, AuditLogDocument } from './schemas/audit-log.schema';

export interface AuditEntry {
  actorId?: string;
  actorEmail?: string;
  actorRole?: string;
  action: string;
  targetId?: string;
  targetEmail?: string;
  details?: string;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(@InjectModel(AuditLog.name) private model: Model<AuditLogDocument>) {}

  /** Never throws: a failed audit write must not break the real action. */
  async log(entry: AuditEntry) {
    try {
      await this.model.create({
        actorId: entry.actorId && Types.ObjectId.isValid(entry.actorId) ? new Types.ObjectId(entry.actorId) : undefined,
        actorEmail: entry.actorEmail || '',
        actorRole: entry.actorRole || 'user',
        action: entry.action,
        targetId: entry.targetId && Types.ObjectId.isValid(entry.targetId) ? new Types.ObjectId(entry.targetId) : undefined,
        targetEmail: entry.targetEmail,
        details: entry.details,
      });
    } catch (e: any) {
      this.logger.warn(`Audit write failed: ${e?.message || e}`);
    }
  }
}
