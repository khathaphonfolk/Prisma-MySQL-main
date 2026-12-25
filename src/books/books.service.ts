import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { CreateBookDto, UpdateBookDto } from './schemas/book.schema.js';

@Injectable()
export class BooksService {
  constructor(private readonly prisma: PrismaService) {}

  async findAll(category: string | undefined, page: number, limit: number) {
    const where: Prisma.BookWhereInput = category ? { category } : {};
    const skip = (page - 1) * limit;

    const [rows, total] = await Promise.all([
      this.prisma.book.findMany({
        where,
        orderBy: { id: 'asc' },
        skip,
        take: limit,
      }),
      this.prisma.book.count({ where }),
    ]);

    return {
      data: rows.map((b) => this.serializeBook(b)),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async search(q: string) {
    const rows = await this.prisma.book.findMany({
      where: {
        OR: [
          { title: { contains: q } },
          { author: { contains: q } },
          { isbn: { contains: q } },
        ],
      },
      orderBy: { id: 'asc' },
    });
    return rows.map((b) => this.serializeBook(b));
  }

  async findOne(id: number) {
    const book = await this.prisma.book.findUnique({ where: { id } });
    if (!book) {
      throw new NotFoundException(`ไม่พบหนังสือรหัส ${id}`);
    }
    return this.serializeBook(book);
  }

  async create(dto: CreateBookDto) {
    try {
      const created = await this.prisma.book.create({
        data: {
          title: dto.title,
          author: dto.author,
          category: dto.category,
          price: dto.price.toFixed(2),
          year: dto.year,
          isbn: dto.isbn ?? null,
          stock: dto.stock ?? 0,
        },
      });
      return this.serializeBook(created);
    } catch (err) {
      this.handlePrismaError(err);
    }
  }

  async update(id: number, dto: UpdateBookDto) {
    try {
      const updated = await this.prisma.book.update({
        where: { id },
        data: {
          ...(dto.title !== undefined ? { title: dto.title } : {}),
          ...(dto.author !== undefined ? { author: dto.author } : {}),
          ...(dto.category !== undefined ? { category: dto.category } : {}),
          ...(dto.price !== undefined ? { price: dto.price.toFixed(2) } : {}),
          ...(dto.year !== undefined ? { year: dto.year } : {}),
          ...(dto.isbn !== undefined ? { isbn: dto.isbn } : {}),
          ...(dto.stock !== undefined ? { stock: dto.stock } : {}),
        },
      });
      return this.serializeBook(updated);
    } catch (err) {
      this.handlePrismaError(err, id);
    }
  }

  async remove(id: number): Promise<void> {
    try {
      await this.prisma.book.delete({ where: { id } });
    } catch (err) {
      this.handlePrismaError(err, id);
    }
  }

  private serializeBook(book: Prisma.BookGetPayload<Record<string, never>>) {
    return {
      ...book,
      price: Number(book.price),
    };
  }

  private handlePrismaError(err: unknown, id?: number): never {
    if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === 'P2002') {
        throw new ConflictException('ISBN นี้มีอยู่ในระบบแล้ว');
      }
      if (err.code === 'P2025') {
        throw new NotFoundException(
          id !== undefined ? `ไม่พบหนังสือรหัส ${id}` : 'ไม่พบข้อมูลที่ต้องการ',
        );
      }
      if (err.code === 'P2000' || err.code === 'P2003') {
        throw new BadRequestException('ข้อมูลไม่ถูกต้องหรือไม่เป็นไปตามเงื่อนไขฐานข้อมูล');
      }
    }
    throw err;
  }
}