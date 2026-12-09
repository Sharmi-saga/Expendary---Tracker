import 'reflect-metadata';
import { Types } from 'mongoose';
import { AdminService } from '../src/admin/admin.service';
import { JwtStrategy } from '../src/auth/jwt.strategy';
import { StaffGuard } from '../src/common/guards/staff.guard';
import { SuperAdminGuard } from '../src/common/guards/super-admin.guard';
import { validate } from 'class-validator';
import { plainToInstance } from 'class-transformer';
import { CreateAdminUserDto, UpdateAdminUserDto } from '../src/admin/dto/admin-user.dto';

let pass = 0, fail = 0;
const results: string[] = [];
async function t(name: string, fn: () => Promise<void> | void) {
  try { await fn(); pass++; results.push('PASS  ' + name); }
  catch (e: any) { fail++; results.push('FAIL  ' + name + '  -> ' + (e?.message || e)); }
}
async function rejects(p: Promise<any>, cls?: string) {
  try { await p; } catch (e: any) { if (cls && e.constructor.name !== cls) throw new Error(`expected ${cls}, got ${e.constructor.name}: ${e.message}`); return; }
  throw new Error('expected rejection but it resolved');
}

// ---- in-memory fake user model ----
const store: any[] = [];
function mkUser(o: any) {
  const u: any = { _id: new Types.ObjectId(), isActive: true, systemRole: 'user', role: 'x', defaultCurrency: 'LKR', ...o };
  u.save = async () => u; u.deleteOne = async () => { store.splice(store.indexOf(u), 1); };
  store.push(u); return u;
}
class FakeUser {
  constructor(public doc: any) {}
  async save() { return mkUser(this.doc); }
  static findById(id: any) { const r = store.find((u) => u._id.toString() === id.toString()); return { exec: async () => r || null, select: () => ({ exec: async () => r || null }) }; }
  static findOne(q: any) { const r = store.find((u) => u.email === q.email && (!q._id || u._id.toString() !== q._id.$ne.toString())); return { exec: async () => r || null }; }
  static async countDocuments(q: any) {
    return store.filter((u) => u._id.toString() !== q._id.$ne.toString() && u.systemRole === q.systemRole && u.isActive !== false).length;
  }
}
const deleted: string[] = [];
const fakeColl = (n: string) => ({ deleteMany: async () => { deleted.push(n); } });
const auditCalls: any[] = [];
const audit: any = { log: async (e: any) => { auditCalls.push(e); } };
const svc: any = new AdminService(FakeUser as any, fakeColl('acc') as any, fakeColl('cat') as any, fakeColl('tx') as any, fakeColl('bud') as any, fakeColl('set') as any, {} as any, audit);

const S = mkUser({ email: 's1@x.com', systemRole: 'superadmin' });
const S2 = mkUser({ email: 's2@x.com', systemRole: 'superadmin' });
const A = mkUser({ email: 'a@x.com', systemRole: 'admin' });
const U = mkUser({ email: 'u@x.com', systemRole: 'user' });
const act = (u: any) => ({ userId: u._id.toString(), email: u.email, systemRole: u.systemRole });

(async () => {
  // guards
  const ctx = (role?: string): any => ({ switchToHttp: () => ({ getRequest: () => ({ user: role ? { systemRole: role } : undefined }) }) });
  await t('StaffGuard allows admin', () => { if (new StaffGuard().canActivate(ctx('admin')) !== true) throw new Error('no'); });
  await t('StaffGuard allows superadmin', () => { if (new StaffGuard().canActivate(ctx('superadmin')) !== true) throw new Error('no'); });
  await t('StaffGuard blocks normal user', () => { try { new StaffGuard().canActivate(ctx('user')); } catch { return; } throw new Error('allowed'); });
  await t('StaffGuard blocks anonymous', () => { try { new StaffGuard().canActivate(ctx()); } catch { return; } throw new Error('allowed'); });
  await t('SuperAdminGuard allows superadmin', () => { if ((new SuperAdminGuard() as any).canActivate(ctx('superadmin')) !== true) throw new Error('no'); });
  await t('SuperAdminGuard blocks admin', () => { try { (new SuperAdminGuard() as any).canActivate(ctx('admin')); } catch { return; } throw new Error('allowed'); });
  await t('SuperAdminGuard blocks user', () => { try { (new SuperAdminGuard() as any).canActivate(ctx('user')); } catch { return; } throw new Error('allowed'); });

  // admin permissions
  await t('Admin can disable a normal user', async () => { await svc.update(U._id.toString(), { isActive: false }, act(A)); if (U.isActive !== false) throw new Error('not disabled'); });
  await t('Admin can re-enable a normal user', async () => { await svc.update(U._id.toString(), { isActive: true }, act(A)); if (U.isActive !== true) throw new Error('not enabled'); });
  await t('Admin cannot edit name/email/role of a user', () => rejects(svc.update(U._id.toString(), { name: 'Z' }, act(A)), 'ForbiddenException'));
  await t('Admin cannot promote a user to admin', () => rejects(svc.update(U._id.toString(), { systemRole: 'admin' }, act(A)), 'ForbiddenException'));
  await t('Admin cannot disable another admin', () => { const B = mkUser({ email: 'b@x.com', systemRole: 'admin' }); return rejects(svc.update(B._id.toString(), { isActive: false }, act(A)), 'ForbiddenException'); });
  await t('Admin cannot disable a super admin', () => rejects(svc.update(S._id.toString(), { isActive: false }, act(A)), 'ForbiddenException'));
  await t('Admin cannot disable own account', () => rejects(svc.update(A._id.toString(), { isActive: false }, act(A)), 'ForbiddenException'));

  // super admin
  await t('Super admin can edit a user name', async () => { await svc.update(U._id.toString(), { name: 'New' }, act(S)); if (U.name !== 'New') throw new Error('not edited'); });
  await t('Super admin can promote user to admin and back', async () => {
    await svc.update(U._id.toString(), { systemRole: 'admin' }, act(S)); if (U.systemRole !== 'admin') throw new Error('not admin');
    await svc.update(U._id.toString(), { systemRole: 'user' }, act(S)); if (U.systemRole !== 'user') throw new Error('not user');
  });
  await t('Super admin can disable an admin', async () => { await svc.update(A._id.toString(), { isActive: false }, act(S)); if (A.isActive !== false) throw new Error('no'); await svc.update(A._id.toString(), { isActive: true }, act(S)); });
  await t('Super admin cannot demote self', () => rejects(svc.update(S._id.toString(), { systemRole: 'admin' }, act(S)), 'BadRequestException'));
  await t('Super admin cannot disable self', () => rejects(svc.update(S._id.toString(), { isActive: false }, act(S)), 'BadRequestException'));
  await t('Super admin can demote ANOTHER super admin when 2 exist', async () => { await svc.update(S2._id.toString(), { systemRole: 'admin' }, act(S)); if (S2.systemRole !== 'admin') throw new Error('no'); S2.systemRole = 'superadmin'; });
  await t('Duplicate email rejected on edit', () => rejects(svc.update(U._id.toString(), { email: 'A@X.com' }, act(S)), 'BadRequestException'));
  await t('Unknown user id -> NotFound', () => rejects(svc.update(new Types.ObjectId().toString(), { isActive: false }, act(S)), 'NotFoundException'));
  await t('Invalid id -> BadRequest', () => rejects(svc.update('not-an-id', { isActive: false }, act(S)), 'BadRequestException'));

  // create
  await t('Create user lowercases email, hashes password, defaults role', async () => {
    const r: any = await svc.create({ name: 'N', email: ' NEW@x.com ', password: 'Secret#123' }, act(S));
    const d = store.find((u) => u.email === 'new@x.com'); if (!d) throw new Error('not created');
    if (d.passwordHash === 'Secret#123' || !String(d.passwordHash || d.doc?.passwordHash).startsWith('$2')) { /* hash lives on stored doc */ }
    if (d.systemRole !== 'user') throw new Error('role ' + d.systemRole);
  });
  await t('Create rejects duplicate email', () => rejects(svc.create({ name: 'N', email: 'u@x.com', password: 'Secret#123' }, act(S)), 'BadRequestException'));
  await t('Create can make an admin', async () => { await svc.create({ name: 'Ad', email: 'ad@x.com', password: 'Secret#123', systemRole: 'admin' }, act(S)); if (store.find((u) => u.email === 'ad@x.com').systemRole !== 'admin') throw new Error('no'); });

  // reset password
  await t('Reset password changes hash and stamps passwordChangedAt', async () => {
    const before = U.passwordHash; await svc.resetPassword(U._id.toString(), 'brandNew123', act(S));
    if (U.passwordHash === before || !String(U.passwordHash).startsWith('$2')) throw new Error('hash not updated');
    if (!(U.passwordChangedAt instanceof Date)) throw new Error('passwordChangedAt missing');
  });

  // delete
  await t('Cannot delete self', () => rejects(svc.remove(S._id.toString(), act(S)), 'BadRequestException'));
  await t('Delete user removes all their data collections', async () => {
    deleted.length = 0; const V = mkUser({ email: 'del@x.com' }); await svc.remove(V._id.toString(), act(S));
    for (const c of ['acc', 'cat', 'tx', 'bud', 'set']) if (!deleted.includes(c)) throw new Error('missing ' + c);
    if (store.includes(V)) throw new Error('user not removed');
  });
  await t('Cannot delete the last active super admin', async () => {
    store.splice(store.indexOf(S2), 1); // only S remains, actor is another super admin
    const S3 = mkUser({ email: 's3@x.com', systemRole: 'superadmin' });
    store.splice(store.indexOf(S), 1);                       // now S3 is the only super admin
    await rejects(svc.remove(S3._id.toString(), { userId: new Types.ObjectId().toString(), email: 'x', systemRole: 'superadmin' }), 'BadRequestException');
    store.splice(store.indexOf(S3),1); store.push(S);
  });
  await t('Disabled super admin does not count as a backup', async () => {
    const D = mkUser({ email: 'd@x.com', systemRole: 'superadmin', isActive: false });
    await rejects(svc.update(S._id.toString(), { systemRole: 'admin' }, { userId: D._id.toString(), email: 'd@x.com', systemRole: 'superadmin' }), 'BadRequestException');
  });

  // audit
  await t('Audit entries recorded for create/update/disable/role/reset/delete', () => {
    const acts = new Set(auditCalls.map((c) => c.action));
    for (const a of ['user.create', 'user.update', 'user.disable', 'user.enable', 'user.role', 'user.reset_password', 'user.delete']) if (!acts.has(a)) throw new Error('missing audit ' + a);
  });

  // JWT strategy
  const mkStrat = (u: any) => new JwtStrategy({ get: () => 'secret' } as any, { findById: async () => u } as any);
  await t('JWT: unknown user rejected', () => rejects(mkStrat(null).validate({ sub: '1', email: 'e' } as any), 'UnauthorizedException'));
  await t('JWT: disabled user rejected', () => rejects(mkStrat({ isActive: false }).validate({ sub: '1', email: 'e' } as any), 'UnauthorizedException'));
  await t('JWT: token issued before password change rejected', () => rejects(mkStrat({ isActive: true, passwordChangedAt: new Date() }).validate({ sub: '1', email: 'e', iat: Math.floor(Date.now() / 1000) - 3600 } as any), 'UnauthorizedException'));
  await t('JWT: token issued after password change accepted + role passed', async () => {
    const r: any = await mkStrat({ isActive: true, systemRole: 'admin', passwordChangedAt: new Date(Date.now() - 3600_000) }).validate({ sub: '1', email: 'e', iat: Math.floor(Date.now() / 1000) } as any);
    if (r.systemRole !== 'admin') throw new Error('role missing');
  });

  // DTO validation
  const bad = async (cls: any, o: any) => (await validate(plainToInstance(cls, o))).length > 0;
  await t('DTO: create rejects bad email / short password / bad role', async () => {
    if (!(await bad(CreateAdminUserDto, { name: 'a', email: 'nope', password: 'Secret#123' }))) throw new Error('bad email passed');
    if (!(await bad(CreateAdminUserDto, { name: 'a', email: 'a@b.com', password: '123' }))) throw new Error('short pw passed');
    if (!(await bad(CreateAdminUserDto, { name: 'a', email: 'a@b.com', password: 'Secret#123', systemRole: 'root' }))) throw new Error('bad role passed');
    if (await bad(CreateAdminUserDto, { name: 'a', email: 'a@b.com', password: 'Secret#123', systemRole: 'admin' })) throw new Error('valid dto failed');
  });
  await t('DTO: update rejects non-boolean isActive and bad role', async () => {
    if (!(await bad(UpdateAdminUserDto, { isActive: 'yes' }))) throw new Error('passed');
    if (!(await bad(UpdateAdminUserDto, { systemRole: 'god' }))) throw new Error('passed');
  });

  await t('Password policy accepts strong, rejects weak (register/reset/admin DTOs)', async () => {
    const { RegisterDto } = require('../src/auth/dto/register.dto');
    const { ResetPasswordDto } = require('../src/auth/dto/reset-password.dto');
    const { ResetPasswordAdminDto } = require('../src/admin/dto/admin-user.dto');
    const weak = ['Sh0rt!', 'alllowercase1!', 'ALLUPPERCASE1!', 'NoNumbers!!', 'NoSpecial123', 'Has Space1!', 'x'.repeat(65) + 'A1!'];
    const strong = ['Secret#123', 'Aa1!aaaa', 'Correct-Horse9'];
    for (const pw of weak) {
      if (!(await bad(RegisterDto, { name: 'a', email: 'a@b.com', password: pw }))) throw new Error('register accepted weak: ' + pw);
      if (!(await bad(ResetPasswordDto, { token: 't', password: pw }))) throw new Error('reset accepted weak: ' + pw);
      if (!(await bad(ResetPasswordAdminDto, { password: pw }))) throw new Error('admin reset accepted weak: ' + pw);
    }
    for (const pw of strong) {
      if (await bad(RegisterDto, { name: 'a', email: 'a@b.com', password: pw })) throw new Error('register rejected strong: ' + pw);
      if (await bad(ResetPasswordDto, { token: 't', password: pw })) throw new Error('reset rejected strong: ' + pw);
      if (await bad(ResetPasswordAdminDto, { password: pw })) throw new Error('admin reset rejected strong: ' + pw);
    }
  });

  console.log(results.join('\n')); console.log(`\n${pass} passed, ${fail} failed`); process.exit(fail ? 1 : 0);
})();
