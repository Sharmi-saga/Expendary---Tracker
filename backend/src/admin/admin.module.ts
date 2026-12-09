import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { AdminController } from './admin.controller';
import { AdminService } from './admin.service';
import { User, UserSchema } from '../users/schemas/user.schema';
import { Account, AccountSchema } from '../accounts/schemas/account.schema';
import { Category, CategorySchema } from '../categories/schemas/category.schema';
import { Transaction, TransactionSchema } from '../transactions/schemas/transaction.schema';
import { Budget, BudgetSchema } from '../budgets/schemas/budget.schema';
import { Setting, SettingSchema } from '../settings/schemas/setting.schema';
import { AuditLog, AuditLogSchema } from '../audit/schemas/audit-log.schema';

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Account.name, schema: AccountSchema },
      { name: Category.name, schema: CategorySchema },
      { name: Transaction.name, schema: TransactionSchema },
      { name: Budget.name, schema: BudgetSchema },
      { name: Setting.name, schema: SettingSchema },
      { name: AuditLog.name, schema: AuditLogSchema },
    ]),
  ],
  controllers: [AdminController],
  providers: [AdminService],
})
export class AdminModule {}
