import prisma from '../config/database';
import { NotFoundError } from '../utils/errors';
import { ReportType, ExportFormat, ExportStatus } from '@prisma/client';
import { reportGenerationQueue } from '../jobs/queue';

export class ReportService {
  async createReport(
    organizationId: string,
    createdBy: string,
    data: {
      name: string;
      description?: string;
      reportType: ReportType;
      filters?: any;
      metrics?: any;
      schedule?: any;
      isPublic?: boolean;
    }
  ) {
    return await prisma.savedReport.create({
      data: {
        organizationId,
        createdBy,
        ...data,
      },
    });
  }

  async listReports(organizationId: string, userId?: string) {
    return await prisma.savedReport.findMany({
      where: {
        organizationId,
        OR: [{ isPublic: true }, { createdBy: userId }],
      },
      include: {
        creator: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
        _count: {
          select: {
            exports: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getReport(reportId: string, organizationId: string) {
    const report = await prisma.savedReport.findFirst({
      where: { id: reportId, organizationId },
      include: {
        creator: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            email: true,
          },
        },
      },
    });

    if (!report) {
      throw new NotFoundError('Report not found');
    }

    return report;
  }

  async updateReport(reportId: string, organizationId: string, data: any) {
    const report = await prisma.savedReport.findFirst({
      where: { id: reportId, organizationId },
    });

    if (!report) {
      throw new NotFoundError('Report not found');
    }

    return await prisma.savedReport.update({
      where: { id: reportId },
      data,
    });
  }

  async deleteReport(reportId: string, organizationId: string) {
    const report = await prisma.savedReport.findFirst({
      where: { id: reportId, organizationId },
    });

    if (!report) {
      throw new NotFoundError('Report not found');
    }

    await prisma.savedReport.delete({
      where: { id: reportId },
    });
  }

  async exportReport(
    reportId: string,
    organizationId: string,
    exportedBy: string,
    format: ExportFormat
  ) {
    const report = await this.getReport(reportId, organizationId);

    // Create export record
    const exportRecord = await prisma.reportExport.create({
      data: {
        reportId,
        exportedBy,
        format,
        status: ExportStatus.PENDING,
      },
    });

    // Queue export job
    await reportGenerationQueue.add({
      exportId: exportRecord.id,
      reportId,
      format,
    });

    return exportRecord;
  }

  async listExports(reportId: string, organizationId: string) {
    const report = await prisma.savedReport.findFirst({
      where: { id: reportId, organizationId },
    });

    if (!report) {
      throw new NotFoundError('Report not found');
    }

    return await prisma.reportExport.findMany({
      where: { reportId },
      include: {
        exporter: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async getScheduledReports(organizationId: string) {
    return await prisma.savedReport.findMany({
      where: {
        organizationId,
        schedule: { not: null },
      },
      include: {
        creator: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
          },
        },
      },
    });
  }

  async scheduleReport(reportId: string, organizationId: string, schedule: any) {
    const report = await this.getReport(reportId, organizationId);

    return await prisma.savedReport.update({
      where: { id: reportId },
      data: { schedule },
    });
  }

  async removeSchedule(reportId: string, organizationId: string) {
    const report = await this.getReport(reportId, organizationId);

    return await prisma.savedReport.update({
      where: { id: reportId },
      data: { schedule: null },
    });
  }
}

export default new ReportService();

