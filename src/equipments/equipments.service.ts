import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/equipments/client.js';
import { EquipmentsPrismaService } from '../prisma/equipments-prisma.service.js';

export type EquipmentQuery = {
  page?: number;
  limit?: number;
  category?: string;
  q?: string;
};

export type CreateEquipmentInput = {
  name: string;
  assetCode?: string | null;
  category?: string;
  pricePerDay: number;
  stock?: number;
};

export type UpdateEquipmentInput = Partial<CreateEquipmentInput>;

@Injectable()
export class EquipmentsService {
  constructor(private readonly prisma: EquipmentsPrismaService) {}

  private serialize(item: {
    id: number;
    name: string;
    assetCode: string | null;
    category: string;
    pricePerDay: Prisma.Decimal;
    stock: number;
    createdAt: Date;
  }) {
    return {
      ...item,
      pricePerDay: Number(item.pricePerDay),
    };
  }

  private handlePrismaError(error: unknown): never {
    if (error instanceof HttpException) {
      throw error;
    }

    if (error instanceof Prisma.PrismaClientKnownRequestError) {
      if (error.code === 'P2002') {
        const target = Array.isArray(error.meta?.target)
          ? error.meta.target.join(',')
          : String(error.meta?.target ?? '');
        const field = target.includes('assetCode') ? 'assetCode' : 'id';

        throw new ConflictException({
          statusCode: 409,
          message: 'ข้อมูลซ้ำกับที่มีอยู่ในระบบ',
          errors: [
            {
              field,
              message:
                field === 'assetCode'
                  ? 'รหัสครุภัณฑ์ (assetCode) นี้ถูกใช้ไปแล้ว'
                  : 'ข้อมูลซ้ำกับที่มีอยู่ในระบบ',
            },
          ],
        });
      }

      if (error.code === 'P2025') {
        throw new NotFoundException({
          statusCode: 404,
          message: 'ไม่พบข้อมูลอุปกรณ์ที่ต้องการ',
        });
      }
    }

    throw error;
  }

  async findAll(
    pageOrQuery: number | EquipmentQuery = 1,
    limitArg = 10,
    categoryArg?: string,
  ) {
    const query: EquipmentQuery =
      typeof pageOrQuery === 'object' && pageOrQuery !== null
        ? pageOrQuery
        : { page: pageOrQuery, limit: limitArg, category: categoryArg };

    const page = Math.max(1, Number(query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(query.limit) || 10));
    const skip = (page - 1) * limit;

    const where: Prisma.EquipmentWhereInput = {};

    if (query.category) {
      where.category = query.category;
    }

    if (query.q?.trim()) {
      const q = query.q.trim();
      where.OR = [
        { name: { contains: q } },
        { assetCode: { contains: q } },
        { category: { contains: q } },
      ];
    }

    const [items, total] = await Promise.all([
      this.prisma.equipment.findMany({
        where,
        skip,
        take: limit,
        orderBy: { id: 'asc' },
      }),
      this.prisma.equipment.count({ where }),
    ]);

    return {
      data: items.map((item) => this.serialize(item)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async search(q?: string) {
    const keyword = q?.trim() ?? '';
    const items = await this.prisma.equipment.findMany({
      where: keyword
        ? {
            OR: [
              { name: { contains: keyword } },
              { assetCode: { contains: keyword } },
              { category: { contains: keyword } },
            ],
          }
        : undefined,
      orderBy: { id: 'asc' },
    });

    return items.map((item) => this.serialize(item));
  }

  async findOne(id: number) {
    const item = await this.prisma.equipment.findUnique({ where: { id } });
    if (!item) {
      throw new NotFoundException({
        statusCode: 404,
        message: `ไม่พบอุปกรณ์รหัส ${id}`,
      });
    }
    return this.serialize(item);
  }

  async create(input: CreateEquipmentInput) {
    try {
      const created = await this.prisma.equipment.create({
        data: {
          name: input.name.trim(),
          assetCode: input.assetCode ? input.assetCode.trim() : null,
          category: (input.category ?? 'general').trim(),
          pricePerDay: new Prisma.Decimal(input.pricePerDay.toFixed(2)),
          stock: input.stock ?? 0,
        },
      });
      return this.serialize(created);
    } catch (error) {
      this.handlePrismaError(error);
    }
  }

  async update(id: number, input: UpdateEquipmentInput) {
    await this.findOne(id);

    const data: Prisma.EquipmentUpdateInput = {};
    if (input.name !== undefined) data.name = input.name.trim();
    if (input.assetCode !== undefined) {
      data.assetCode = input.assetCode ? input.assetCode.trim() : null;
    }
    if (input.category !== undefined) data.category = input.category.trim();
    if (input.pricePerDay !== undefined) {
      data.pricePerDay = new Prisma.Decimal(input.pricePerDay.toFixed(2));
    }
    if (input.stock !== undefined) data.stock = input.stock;

    try {
      const updated = await this.prisma.equipment.update({
        where: { id },
        data,
      });
      return this.serialize(updated);
    } catch (error) {
      this.handlePrismaError(error);
    }
  }

  async remove(id: number) {
    try {
      await this.prisma.equipment.delete({ where: { id } });
    } catch (error) {
      this.handlePrismaError(error);
    }
  }

  async borrow(id: number) {
    const updated = await this.prisma.equipment.updateMany({
      where: {
        id,
        stock: { gt: 0 },
      },
      data: {
        stock: { decrement: 1 },
      },
    });

    if (updated.count === 0) {
      const exists = await this.prisma.equipment.findUnique({
        where: { id },
        select: { id: true, stock: true },
      });

      if (!exists) {
        throw new NotFoundException({
          statusCode: 404,
          message: `ไม่พบอุปกรณ์รหัส ${id}`,
        });
      }

      throw new BadRequestException({
        statusCode: 400,
        message: 'ไม่สามารถยืมอุปกรณ์ได้เนื่องจากสต็อกเป็น 0',
        errors: [
          {
            field: 'stock',
            message: 'อุปกรณ์หมดสต็อก ไม่สามารถยืมได้',
          },
        ],
      });
    }

    return this.findOne(id);
  }
}