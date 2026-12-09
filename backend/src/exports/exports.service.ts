import { Injectable } from '@nestjs/common';
import * as PDFDocument from 'pdfkit';
import * as ExcelJS from 'exceljs';
import { ReportsService } from '../reports/reports.service';
import { TransactionsService } from '../transactions/transactions.service';

@Injectable()
export class ExportsService {
  constructor(
    private readonly reportsService: ReportsService,
    private readonly transactionsService: TransactionsService,
  ) {}

  async generatePdf(
    userId: string,
    query: { month?: string; accountId?: string; startDate?: string; endDate?: string; label?: string; currency?: string },
  ): Promise<Buffer> {
    const period = query.month || 'September 2026';
    const cur = (query.currency || 'LKR').toUpperCase().slice(0, 5);
    const fmtD = (d?: string) => {
      if (!d) return '';
      const dt = new Date(d + 'T00:00:00');
      return isNaN(dt.getTime()) ? d : dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
    };
    const periodLabel =
      query.startDate && query.endDate
        ? query.startDate === query.endDate
          ? fmtD(query.startDate)
          : `${fmtD(query.startDate)} - ${fmtD(query.endDate)}`
        : query.label || period;

    const range = { month: period, startDate: query.startDate, endDate: query.endDate };
    const summary = await this.reportsService.getSummary(userId, { ...range, accountId: query.accountId });
    const breakdown = await this.reportsService.getExpenseBreakdown(userId, { ...range, accountId: query.accountId });
    const accounts = await this.reportsService.getAccountSummary(userId, range);
    const selectedYear = query.startDate ? new Date(query.startDate).getFullYear() : new Date().getFullYear();
    const monthly = await this.reportsService.getMonthlySummary(userId, String(selectedYear));

    const NAVY = '#102440';
    const ORANGE = '#FF783D';
    const MIST = '#EEF3FA';
    const money = (n: number) => `${cur} ${Number(n || 0).toLocaleString()}`;

    return new Promise((resolve, reject) => {
      const doc = new PDFDocument({ margin: 40, size: 'A4', bufferPages: true });
      const buffers: Buffer[] = [];
      doc.on('data', (buffer) => buffers.push(buffer));
      doc.on('end', () => resolve(Buffer.concat(buffers)));
      doc.on('error', (err) => reject(err));

      // Header band
      doc.rect(0, 0, 595, 110).fill(NAVY);
      doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(24).text('Expendary', 40, 30);
      doc.fillColor(ORANGE).font('Helvetica-Bold').fontSize(9).text('TRACK. PLAN. SAVE.', 40, 60, { characterSpacing: 2 });
      doc.fillColor('#FFFFFF').font('Helvetica').fontSize(12).text('Financial Performance Report', 40, 80);
      doc.fillColor('#CBD5E1').fontSize(10).text(periodLabel, 300, 82, { width: 255, align: 'right' });
      doc.font('Helvetica-Oblique').fontSize(9).fillColor('#64748B')
        .text('"Discipline today. A bigger tomorrow."', 40, 122);
      doc.font('Helvetica');

      // Summary metrics
      doc.roundedRect(40, 145, 515, 76, 8).fillAndStroke(MIST, '#DCE8F7');
      doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(10).text('SUMMARY', 55, 155);
      doc.font('Helvetica').fillColor('#334155').fontSize(10)
        .text(`Total Income: ${money(summary.totalIncome)}`, 55, 175)
        .text(`Total Expenses: ${money(summary.totalExpenses)}`, 215, 175)
        .text(`Net Remaining: ${money(summary.netRemaining)}`, 380, 175)
        .text(`Avg Spend / Day: ${money(summary.averageSpend)}`, 55, 196)
        .text(`Monthly Target: ${money(summary.monthlyTarget)}`, 215, 196)
        .text(`Target Achieved: ${summary.targetAchieved}%`, 380, 196);

      let y = 245;
      const ensure = (h: number) => {
        if (y + h > 790) {
          doc.addPage();
          y = 40;
        }
      };
      const title = (t: string) => {
        ensure(60);
        doc.fillColor(NAVY).font('Helvetica-Bold').fontSize(13).text(t, 40, y);
        doc.font('Helvetica');
        y += 22;
      };
      const header = (cols: Array<[string, number]>) => {
        doc.rect(40, y, 515, 20).fill(NAVY);
        doc.fillColor('#FFFFFF').font('Helvetica-Bold').fontSize(9);
        cols.forEach(([t, x]) => doc.text(t, x, y + 6));
        doc.font('Helvetica');
        y += 20;
      };
      let zebra = false;
      const row = (cells: Array<[string, number]>, h = 18) => {
        ensure(h + 4);
        if (zebra) doc.rect(40, y, 515, h).fill('#F8FAFC');
        zebra = !zebra;
        doc.fillColor('#334155').fontSize(9);
        cells.forEach(([t, x]) => doc.text(t, x, y + 5, { lineBreak: false }));
        y += h;
      };

      title('Expense Breakdown by Category');
      header([['Category', 50], ['Transactions', 220], ['Percentage', 340], [`Amount (${cur})`, 450]]);
      zebra = false;
      if (!breakdown.breakdown.length) row([['No expenses in this period', 50]]);
      breakdown.breakdown.forEach((i: any) =>
        row([[i.categoryName, 50], [String(i.count), 220], [`${i.percentage}%`, 340], [money(i.amount), 450]]),
      );

      y += 18;
      title('Account Performance Summary');
      header([['Account', 50], ['Type', 180], ['Income', 265], ['Expenses', 355], ['Net Balance', 450]]);
      zebra = false;
      if (!accounts.length) row([['No accounts', 50]]);
      accounts.forEach((a: any) =>
        row([[a.name, 50], [a.type, 180], [money(a.income), 265], [money(a.expenses), 355], [money(a.netRemaining), 450]]),
      );

      y += 18;
      title(`${selectedYear} Monthly Summary`);
      header([['Month', 50], [`Income (${cur})`, 160], [`Expenses (${cur})`, 260], ['Net Remaining', 365], ['Budget Used', 465]]);
      zebra = false;
      monthly.forEach((m: any) =>
        row(
          [[m.month, 50], [Number(m.income).toLocaleString(), 160], [Number(m.expenses).toLocaleString(), 260], [Number(m.netRemaining).toLocaleString(), 365], [String(m.budgetUsed), 465]],
          16,
        ),
      );

      // Footer on every page
      const range2 = doc.bufferedPageRange();
      for (let i = 0; i < range2.count; i++) {
        doc.switchToPage(range2.start + i);
        doc.page.margins.bottom = 0;
        doc.fillColor('#94A3B8').fontSize(8).text(
          `Generated ${new Date().toLocaleDateString('en-GB')}  |  Expendary  |  Page ${i + 1} of ${range2.count}`,
          40, 812, { width: 515, align: 'center', lineBreak: false },
        );
      }
      doc.end();
    });
  }

  async generateExcel(userId: string, query: { month?: string; accountId?: string; startDate?: string; endDate?: string }): Promise<Buffer> {
    const period = query.month || 'September 2026';
    const summary = await this.reportsService.getSummary(userId, {
      month: period,
      accountId: query.accountId,
      startDate: query.startDate,
      endDate: query.endDate,
    });
    const breakdown = await this.reportsService.getExpenseBreakdown(userId, {
      month: period,
      accountId: query.accountId,
      startDate: query.startDate,
      endDate: query.endDate,
    });
    const accounts = await this.reportsService.getAccountSummary(userId, {
      month: period,
      startDate: query.startDate,
      endDate: query.endDate,
    });
    const selectedYear = query.startDate ? new Date(query.startDate).getFullYear() : new Date().getFullYear();
    const monthly = await this.reportsService.getMonthlySummary(userId, String(selectedYear));
    const transactionsRes = await this.transactionsService.findAll(userId, {
      month: period,
      limit: '1000',
      startDate: query.startDate,
      endDate: query.endDate,
    });

    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'Finance Tracker';
    workbook.created = new Date();

    // Sheet 1: Summary
    const summarySheet = workbook.addWorksheet('Summary');
    summarySheet.columns = [
      { header: 'Metric', key: 'metric', width: 28 },
      { header: 'Value', key: 'value', width: 24 },
    ];
    summarySheet.addRows([
      { metric: 'Report Period', value: period },
      { metric: 'Total Income', value: summary.totalIncome },
      { metric: 'Total Expenses', value: summary.totalExpenses },
      { metric: 'Net Remaining', value: summary.netRemaining },
      { metric: 'Average Spend Per Day', value: summary.averageSpend },
      { metric: 'Monthly Target', value: summary.monthlyTarget },
      { metric: 'Target Achieved (%)', value: `${summary.targetAchieved}%` },
      { metric: 'Total Transfers', value: summary.totalTransfers },
    ]);

    // Sheet 2: Transactions
    const txSheet = workbook.addWorksheet('Transactions');
    txSheet.columns = [
      { header: 'Date', key: 'date', width: 15 },
      { header: 'Description', key: 'description', width: 28 },
      { header: 'Type', key: 'type', width: 12 },
      { header: 'Account', key: 'account', width: 18 },
      { header: 'Category', key: 'category', width: 20 },
      { header: 'Amount (LKR)', key: 'amount', width: 16 },
      { header: 'Notes', key: 'notes', width: 25 },
    ];
    transactionsRes.data.forEach((tx: any) => {
      txSheet.addRow({
        date: tx.date ? new Date(tx.date).toISOString().split('T')[0] : '',
        description: tx.description,
        type: tx.type,
        account: tx.accountId?.name || 'N/A',
        category: tx.categoryId?.name || (tx.type === 'Transfer' ? 'Transfer' : 'General'),
        amount: tx.amount,
        notes: tx.notes || '',
      });
    });

    // Sheet 3: Account Summary
    const accSheet = workbook.addWorksheet('Account Summary');
    accSheet.columns = [
      { header: 'Account Name', key: 'name', width: 20 },
      { header: 'Type', key: 'type', width: 15 },
      { header: 'Currency', key: 'currency', width: 12 },
      { header: 'Income', key: 'income', width: 16 },
      { header: 'Expenses', key: 'expenses', width: 16 },
      { header: 'Net Remaining', key: 'netRemaining', width: 16 },
      { header: 'Status', key: 'status', width: 15 },
    ];
    accounts.forEach((acc) => accSheet.addRow(acc));

    // Sheet 4: Monthly Summary
    const monthSheet = workbook.addWorksheet('Monthly Summary');
    monthSheet.columns = [
      { header: 'Month', key: 'month', width: 20 },
      { header: 'Income', key: 'income', width: 16 },
      { header: 'Expenses', key: 'expenses', width: 16 },
      { header: 'Net Remaining', key: 'netRemaining', width: 16 },
      { header: 'Budget Used', key: 'budgetUsed', width: 14 },
    ];
    monthly.forEach((m) => monthSheet.addRow(m));

    // Sheet 5: Expense Breakdown
    const expSheet = workbook.addWorksheet('Expense Breakdown');
    expSheet.columns = [
      { header: 'Category', key: 'categoryName', width: 24 },
      { header: 'Count', key: 'count', width: 12 },
      { header: 'Amount (LKR)', key: 'amount', width: 18 },
      { header: 'Percentage', key: 'percentage', width: 14 },
    ];
    breakdown.breakdown.forEach((b) => {
      expSheet.addRow({
        categoryName: b.categoryName,
        count: b.count,
        amount: b.amount,
        percentage: `${b.percentage}%`,
      });
    });

    const uint8Array = await workbook.xlsx.writeBuffer();
    return Buffer.from(uint8Array);
  }
}
