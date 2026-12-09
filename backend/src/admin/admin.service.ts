import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model, Types } from 'mongoose';
import * as bcrypt from 'bcryptjs';
import { User, UserDocument } from '../users/schemas/user.schema';
import { Account } from '../accounts/schemas/account.schema';
import { Category } from '../categories/schemas/category.schema';
import { Transaction } from '../transactions/schemas/transaction.schema';
import { Budget } from '../budgets/schemas/budget.schema';
import { Setting } from '../settings/schemas/setting.schema';
import { AuditLog, AuditLogDocument } from '../audit/schemas/audit-log.schema';
import { AuditService } from '../audit/audit.service';
import { CreateAdminUserDto, UpdateAdminUserDto } from './dto/admin-user.dto';

export interface Actor {
  userId: string;
  email: string;
  systemRole: string;
}

const HIDDEN = '-passwordHash -resetToken -resetTokenExpires';
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Last n months (oldest first) as { key: 'YYYY-MM', label: 'Jan 26', start: Date } */
function lastMonths(n: number) {
  const now = new Date();
  const out: { key: string; label: string; start: Date }[] = [];
  for (let i = n - 1; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    out.push({
      key: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`,
      label: `${MONTHS[d.getMonth()]} ${String(d.getFullYear()).slice(2)}`,
      start: d,
    });
  }
  return out;
}

@Injectable()
export class AdminService {
  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(Account.name) private accountModel: Model<any>,
    @InjectModel(Category.name) private categoryModel: Model<any>,
    @InjectModel(Transaction.name) private transactionModel: Model<any>,
    @InjectModel(Budget.name) private budgetModel: Model<any>,
    @InjectModel(Setting.name) private settingModel: Model<any>,
    @InjectModel(AuditLog.name) private auditModel: Model<AuditLogDocument>,
    private audit_: AuditService,
  ) {}

  // ---------- helpers ----------
  private oid(id: string) {
    if (!Types.ObjectId.isValid(id)) throw new BadRequestException('Invalid user id');
    return new Types.ObjectId(id);
  }

  private async getOrFail(id: string) {
    const user = await this.userModel.findById(this.oid(id)).exec();
    if (!user) throw new NotFoundException('User not found');
    return user;
  }

  private log(actor: Actor, action: string, target?: { _id: any; email: string }, details?: string) {
    return this.audit_.log({
      actorId: actor.userId,
      actorEmail: actor.email,
      actorRole: actor.systemRole,
      action,
      targetId: target?._id?.toString(),
      targetEmail: target?.email,
      details,
    });
  }

  /** Stops the system being left with no active super admin. */
  private async assertNotLastSuperAdmin(user: UserDocument) {
    if (user.systemRole !== 'superadmin') return;
    const others = await this.userModel.countDocuments({
      _id: { $ne: user._id },
      systemRole: 'superadmin',
      isActive: { $ne: false },
    });
    if (others === 0) {
      throw new BadRequestException('You cannot remove or disable the last active super admin');
    }
  }

  // ---------- overview (dashboard) ----------
  async stats() {
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
    const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const days30 = new Date(Date.now() - 30 * 24 * 3600 * 1000);
    const [total, disabled, staff, newThisMonth, newLastMonth, activeLast30, neverLoggedIn] = await Promise.all([
      this.userModel.countDocuments({}),
      this.userModel.countDocuments({ isActive: false }),
      this.userModel.countDocuments({ systemRole: { $in: ['admin', 'superadmin'] } }),
      this.userModel.countDocuments({ createdAt: { $gte: monthStart } }),
      this.userModel.countDocuments({ createdAt: { $gte: lastMonthStart, $lt: monthStart } }),
      this.userModel.countDocuments({ lastLoginAt: { $gte: days30 } }),
      this.userModel.countDocuments({ lastLoginAt: { $exists: false } }),
    ]);
    return {
      total,
      active: total - disabled,
      disabled,
      admins: staff,
      newThisMonth,
      newLastMonth,
      activeLast30,
      neverLoggedIn,
    };
  }

  async overview() {
    const months12 = lastMonths(12);
    const months6 = lastMonths(6);
    const accountsColl = this.accountModel.collection.name;

    const [
      stats,
      signupAgg,
      usersBeforeRange,
      totalsCounts,
      moneyAgg,
      txMonthAgg,
      topUsersAgg,
      recentSignups,
      recentLogins,
      currencyMix,
      roleAgg,
      recentActivity,
    ] = await Promise.all([
      this.stats(),
      this.userModel.aggregate([
        { $match: { createdAt: { $gte: months12[0].start } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$createdAt' } }, n: { $sum: 1 } } },
      ]),
      this.userModel.countDocuments({ createdAt: { $lt: months12[0].start } }),
      Promise.all([
        this.accountModel.countDocuments({}),
        this.transactionModel.countDocuments({}),
        this.budgetModel.countDocuments({}),
        this.categoryModel.countDocuments({}),
      ]),
      this.transactionModel.aggregate([
        { $lookup: { from: accountsColl, localField: 'accountId', foreignField: '_id', as: 'acc' } },
        { $unwind: { path: '$acc', preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: { currency: { $ifNull: ['$acc.currency', 'LKR'] }, type: '$type' },
            total: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
      ]),
      this.transactionModel.aggregate([
        { $match: { date: { $gte: months6[0].start } } },
        {
          $group: {
            _id: { m: { $dateToString: { format: '%Y-%m', date: '$date' } }, type: '$type' },
            total: { $sum: '$amount' },
            count: { $sum: 1 },
          },
        },
      ]),
      this.transactionModel.aggregate([
        { $group: { _id: '$userId', transactions: { $sum: 1 } } },
        { $sort: { transactions: -1 } },
        { $limit: 5 },
      ]),
      this.userModel.find({}).select(HIDDEN).sort({ createdAt: -1 }).limit(6).lean().exec(),
      this.userModel
        .find({ lastLoginAt: { $exists: true } })
        .select(HIDDEN)
        .sort({ lastLoginAt: -1 })
        .limit(6)
        .lean()
        .exec(),
      this.userModel.aggregate([
        { $group: { _id: '$defaultCurrency', users: { $sum: 1 } } },
        { $sort: { users: -1 } },
      ]),
      this.userModel.aggregate([{ $group: { _id: '$systemRole', n: { $sum: 1 } } }]),
      this.auditModel.find({}).sort({ createdAt: -1 }).limit(8).lean().exec(),
    ]);

    // signups per month (with running total)
    const signupMap = new Map<string, number>(signupAgg.map((r: any) => [r._id, r.n]));
    let running = usersBeforeRange;
    const signups = months12.map((m) => {
      const n = signupMap.get(m.key) || 0;
      running += n;
      return { month: m.label, newUsers: n, totalUsers: running };
    });

    // money by currency
    const byCur = new Map<string, any>();
    for (const r of moneyAgg) {
      const cur = r._id.currency || 'LKR';
      const row = byCur.get(cur) || { currency: cur, income: 0, expense: 0, transfer: 0, count: 0 };
      if (r._id.type === 'Income') row.income += r.total;
      else if (r._id.type === 'Expense') row.expense += r.total;
      else row.transfer += r.total;
      row.count += r.count;
      byCur.set(cur, row);
    }
    const moneyByCurrency = [...byCur.values()].sort((a, b) => b.count - a.count);

    // transactions per month
    const txMap = new Map<string, any>();
    for (const r of txMonthAgg) {
      const row = txMap.get(r._id.m) || { income: 0, expense: 0, count: 0 };
      if (r._id.type === 'Income') row.income += r.total;
      if (r._id.type === 'Expense') row.expense += r.total;
      row.count += r.count;
      txMap.set(r._id.m, row);
    }
    const transactionsByMonth = months6.map((m) => {
      const r = txMap.get(m.key) || { income: 0, expense: 0, count: 0 };
      return { month: m.label, income: r.income, expense: r.expense, count: r.count };
    });

    // top users by transactions
    const topIds = topUsersAgg.map((t: any) => t._id);
    const topUserDocs = await this.userModel.find({ _id: { $in: topIds } }).select('name email').lean().exec();
    const topUsers = topUsersAgg.map((t: any) => {
      const u: any = topUserDocs.find((d: any) => d._id.toString() === t._id?.toString());
      return { id: t._id, name: u?.name || 'Deleted user', email: u?.email || '', transactions: t.transactions };
    });

    return {
      stats,
      totals: {
        accounts: totalsCounts[0],
        transactions: totalsCounts[1],
        budgets: totalsCounts[2],
        categories: totalsCounts[3],
      },
      signups,
      transactionsByMonth,
      moneyByCurrency,
      currencyMix: currencyMix.map((c: any) => ({ currency: c._id || 'LKR', users: c.users })),
      roles: roleAgg.map((r: any) => ({ role: r._id || 'user', count: r.n })),
      topUsers,
      recentSignups,
      recentLogins,
      recentActivity,
    };
  }

  // ---------- audit log ----------
  async audit(q: { page?: string; limit?: string; action?: string; search?: string }) {
    const page = Math.max(1, parseInt(q.page || '1', 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(q.limit || '20', 10) || 20));
    const filter: Record<string, any> = {};
    if (q.action) filter.action = q.action;
    if (q.search?.trim()) {
      const rx = new RegExp(q.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ actorEmail: rx }, { targetEmail: rx }, { details: rx }];
    }
    const [data, total] = await Promise.all([
      this.auditModel.find(filter).sort({ createdAt: -1 }).skip((page - 1) * limit).limit(limit).lean().exec(),
      this.auditModel.countDocuments(filter),
    ]);
    return { data, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
  }

  // ---------- users ----------
  async list(q: { search?: string; status?: string; page?: string; limit?: string }) {
    const page = Math.max(1, parseInt(q.page || '1', 10) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(q.limit || '10', 10) || 10));
    const filter: Record<string, any> = {};

    if (q.search?.trim()) {
      const rx = new RegExp(q.search.trim().replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
      filter.$or = [{ name: rx }, { email: rx }];
    }
    if (q.status === 'active') filter.isActive = { $ne: false };
    if (q.status === 'disabled') filter.isActive = false;
    if (q.status === 'admin') filter.systemRole = { $in: ['admin', 'superadmin'] };

    const [users, total] = await Promise.all([
      this.userModel
        .find(filter)
        .select(HIDDEN)
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean()
        .exec(),
      this.userModel.countDocuments(filter),
    ]);

    const data = await Promise.all(
      users.map(async (u: any) => ({
        ...u,
        isActive: u.isActive !== false,
        systemRole: u.systemRole || 'user',
        accountCount: await this.accountModel.countDocuments({ userId: u._id }),
        transactionCount: await this.transactionModel.countDocuments({ userId: u._id }),
      })),
    );

    return { data, total, page, limit, totalPages: Math.max(1, Math.ceil(total / limit)) };
  }

  async detail(id: string) {
    const userId = this.oid(id);
    const user: any = await this.userModel.findById(userId).select(HIDDEN).lean().exec();
    if (!user) throw new NotFoundException('User not found');

    const [accounts, flowAgg, recentTransactions, budgetCount, categoryCount, loginHistory, activity] =
      await Promise.all([
        this.accountModel.find({ userId }).sort({ createdAt: 1 }).lean().exec(),
        this.transactionModel.aggregate([
          { $match: { userId } },
          { $group: { _id: { a: '$accountId', t: '$type' }, total: { $sum: '$amount' }, count: { $sum: 1 } } },
        ]),
        this.transactionModel
          .find({ userId })
          .sort({ date: -1 })
          .limit(10)
          .populate('accountId', 'name currency')
          .populate('categoryId', 'name')
          .lean()
          .exec(),
        this.budgetModel.countDocuments({ userId }),
        this.categoryModel.countDocuments({ userId }),
        this.auditModel.find({ actorId: userId, action: 'login' }).sort({ createdAt: -1 }).limit(10).lean().exec(),
        this.auditModel.find({ targetId: userId }).sort({ createdAt: -1 }).limit(10).lean().exec(),
      ]);

    let income = 0;
    let expense = 0;
    let txCount = 0;
    const perAccount = new Map<string, { income: number; expense: number; count: number }>();
    for (const r of flowAgg) {
      const k = r._id.a?.toString();
      const row = perAccount.get(k) || { income: 0, expense: 0, count: 0 };
      if (r._id.t === 'Income') {
        row.income += r.total;
        income += r.total;
      }
      if (r._id.t === 'Expense') {
        row.expense += r.total;
        expense += r.total;
      }
      row.count += r.count;
      txCount += r.count;
      perAccount.set(k, row);
    }

    return {
      user: { ...user, isActive: user.isActive !== false, systemRole: user.systemRole || 'user' },
      summary: { income, expense, net: income - expense, transactions: txCount, budgets: budgetCount, categories: categoryCount },
      accounts: accounts.map((a: any) => {
        const f = perAccount.get(a._id.toString()) || { income: 0, expense: 0, count: 0 };
        return { ...a, income: f.income, expense: f.expense, balance: f.income - f.expense, transactionCount: f.count };
      }),
      recentTransactions,
      loginHistory,
      activity,
    };
  }

  async create(dto: CreateAdminUserDto, actor: Actor) {
    const email = dto.email.toLowerCase().trim();
    if (await this.userModel.findOne({ email }).exec()) {
      throw new BadRequestException('Email is already registered');
    }
    const passwordHash = await bcrypt.hash(dto.password, await bcrypt.genSalt(10));
    const user = await new this.userModel({
      name: dto.name,
      email,
      passwordHash,
      role: dto.role || 'Founder / CEO',
      defaultCurrency: dto.defaultCurrency || 'LKR',
      systemRole: dto.systemRole || 'user',
      isActive: true,
    }).save();
    await this.log(actor, 'user.create', user, `Created as ${user.systemRole}`);
    return this.userModel.findById(user._id).select(HIDDEN).exec();
  }

  async update(id: string, dto: UpdateAdminUserDto, actor: Actor) {
    const user = await this.getOrFail(id);
    const isSelf = user._id.toString() === actor.userId;
    const isSuper = actor.systemRole === 'superadmin';

    // Plain admins may only enable/disable normal users.
    if (!isSuper) {
      const keys = Object.keys(dto).filter((k) => (dto as any)[k] !== undefined);
      if (keys.some((k) => k !== 'isActive')) {
        throw new ForbiddenException('Only a super admin can edit user details or roles');
      }
      if (user.systemRole !== 'user') {
        throw new ForbiddenException('Only a super admin can change an admin account');
      }
    }

    if (dto.email) {
      const email = dto.email.toLowerCase().trim();
      const clash = await this.userModel.findOne({ email, _id: { $ne: user._id } }).exec();
      if (clash) throw new BadRequestException('Email is already in use');
      dto.email = email;
    }

    const losingSuper = dto.systemRole !== undefined && dto.systemRole !== 'superadmin';
    const disabling = dto.isActive === false;
    if (isSelf && (losingSuper || disabling)) {
      throw new BadRequestException('You cannot disable or demote your own account');
    }
    if ((losingSuper || disabling) && user.systemRole === 'superadmin') {
      await this.assertNotLastSuperAdmin(user);
    }

    const before = { role: user.systemRole, active: user.isActive !== false };
    Object.assign(user, dto);
    await user.save();

    if (dto.isActive !== undefined && dto.isActive !== before.active) {
      await this.log(actor, dto.isActive ? 'user.enable' : 'user.disable', user);
    }
    if (dto.systemRole !== undefined && dto.systemRole !== before.role) {
      await this.log(actor, 'user.role', user, `${before.role} -> ${dto.systemRole}`);
    }
    const otherKeys = Object.keys(dto).filter((k) => !['isActive', 'systemRole'].includes(k));
    if (otherKeys.length) {
      await this.log(actor, 'user.update', user, `Edited: ${otherKeys.join(', ')}`);
    }
    return this.userModel.findById(user._id).select(HIDDEN).exec();
  }

  async resetPassword(id: string, password: string, actor: Actor) {
    const user = await this.getOrFail(id);
    user.passwordHash = await bcrypt.hash(password, await bcrypt.genSalt(10));
    user.resetToken = undefined;
    user.resetTokenExpires = undefined;
    user.passwordChangedAt = new Date();
    await user.save();
    await this.log(actor, 'user.reset_password', user);
    return { message: `Password reset for ${user.email}` };
  }

  async remove(id: string, actor: Actor) {
    const user = await this.getOrFail(id);
    if (user._id.toString() === actor.userId) {
      throw new BadRequestException('You cannot delete your own account');
    }
    await this.assertNotLastSuperAdmin(user);

    const userId = user._id;
    await Promise.all([
      this.transactionModel.deleteMany({ userId }),
      this.budgetModel.deleteMany({ userId }),
      this.accountModel.deleteMany({ userId }),
      this.categoryModel.deleteMany({ userId }),
      this.settingModel.deleteMany({ userId }),
    ]);
    await user.deleteOne();
    await this.log(actor, 'user.delete', user, 'Deleted user and all of their data');
    return { message: `Deleted ${user.email} and all of their data` };
  }
}
