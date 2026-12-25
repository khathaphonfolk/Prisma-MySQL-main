import { z } from 'zod';

const optionalIsbnSchema = z.preprocess((val) => {
  if (val === undefined) return undefined;
  if (val === null) return null;
  if (typeof val === 'string') {
    const trimmed = val.trim();
    return trimmed === '' ? null : trimmed;
  }
  return val;
}, z.string().max(17).nullable().optional());

export const CreateBookSchema = z.object({
  title: z.string().trim().min(1).max(150),
  author: z.string().trim().min(1).max(100),
  category: z.string().trim().min(1).max(30),
  price: z.coerce.number().finite().nonnegative(),
  year: z.coerce.number().int().min(1000).max(9999),
  isbn: optionalIsbnSchema,
  stock: z.coerce.number().int().min(0).default(0),
});

export const UpdateBookSchema = CreateBookSchema.partial();

export const QueryBooksSchema = z.object({
  category: z.string().trim().min(1).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(10),
});

export const SearchBooksSchema = z.object({
  q: z.string().trim().min(1),
});

export type CreateBookDto = z.infer<typeof CreateBookSchema>;
export type UpdateBookDto = z.infer<typeof UpdateBookSchema>;
export type QueryBooksDto = z.infer<typeof QueryBooksSchema>;
export type SearchBooksDto = z.infer<typeof SearchBooksSchema>;