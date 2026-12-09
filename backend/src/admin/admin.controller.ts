import { Body, Controller, Delete, Get, Param, Patch, Post, Query, UseGuards } from '@nestjs/common';
import { AdminService, Actor } from './admin.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { StaffGuard } from '../common/guards/staff.guard';
import { SuperAdminGuard } from '../common/guards/super-admin.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { CreateAdminUserDto, ResetPasswordAdminDto, UpdateAdminUserDto } from './dto/admin-user.dto';

/**
 * Admins (role "admin") can view everything and enable/disable normal users.
 * Super admins can do everything, including create, edit, reset passwords, change roles and delete.
 */
@Controller('admin')
@UseGuards(JwtAuthGuard, StaffGuard)
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('overview')
  overview() {
    return this.adminService.overview();
  }

  @Get('audit')
  audit(@Query() query: { page?: string; limit?: string; action?: string; search?: string }) {
    return this.adminService.audit(query);
  }

  @Get('users/stats')
  stats() {
    return this.adminService.stats();
  }

  @Get('users')
  list(@Query() query: { search?: string; status?: string; page?: string; limit?: string }) {
    return this.adminService.list(query);
  }

  @Get('users/:id')
  detail(@Param('id') id: string) {
    return this.adminService.detail(id);
  }

  @Post('users')
  @UseGuards(SuperAdminGuard)
  create(@Body() dto: CreateAdminUserDto, @CurrentUser() actor: Actor) {
    return this.adminService.create(dto, actor);
  }

  @Patch('users/:id')
  update(@Param('id') id: string, @Body() dto: UpdateAdminUserDto, @CurrentUser() actor: Actor) {
    return this.adminService.update(id, dto, actor);
  }

  @Post('users/:id/reset-password')
  @UseGuards(SuperAdminGuard)
  resetPassword(@Param('id') id: string, @Body() dto: ResetPasswordAdminDto, @CurrentUser() actor: Actor) {
    return this.adminService.resetPassword(id, dto.password, actor);
  }

  @Delete('users/:id')
  @UseGuards(SuperAdminGuard)
  remove(@Param('id') id: string, @CurrentUser() actor: Actor) {
    return this.adminService.remove(id, actor);
  }
}
