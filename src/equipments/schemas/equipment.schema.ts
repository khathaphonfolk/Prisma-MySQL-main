import { z } from 'zod';

export const EquipmentCategorySchema = z.enum([
  'laptop',
  'camera',
  'projector',
  'audio',
  'lens',
  'tripod',
  'general',
]);

export const EquipmentStatusSchema = z.enum([
  'available',
  'borrowed',
  'repair',
]);

const EquipmentBaseObjectSchema = z.object({
  name: z
    .string({ error: 'ต้องระบุชื่ออุปกรณ์' })
    .trim()
    .min(1, 'ต้องระบุชื่ออุปกรณ์')
    .max(120, 'ชื่ออุปกรณ์ยาวเกิน 120 อักขระ'),
  assetCode: z
    .string()
    .trim()
    .max(20, 'assetCode ยาวเกิน 20 อักขระ')
    .nullable()
    .optional(),
  category: EquipmentCategorySchema.optional(),
  pricePerDay: z
    .number({ error: 'pricePerDay ต้องเป็นตัวเลข' })
    .int('pricePerDay ต้องเป็นจำนวนเต็ม')
    .min(0, 'pricePerDay ต้องตั้งแต่ 0 ขึ้นไป')
    .max(5000, 'pricePerDay ต้องไม่เกิน 5000'),
  stock: z
    .number({ error: 'stock ต้องเป็นตัวเลข' })
    .int('stock ต้องเป็นจำนวนเต็ม')
    .min(0, 'stock ต้องตั้งแต่ 0 ขึ้นไป')
    .optional(),
});

export const CreateEquipmentSchema = EquipmentBaseObjectSchema;

export const UpdateEquipmentSchema = EquipmentBaseObjectSchema.partial();

export const EquipmentQuerySchema = z.object({
  page: z.coerce.number().int().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(100).optional(),
  category: EquipmentCategorySchema.optional(),
  q: z.string().trim().optional(),
});

export const SearchEquipmentsSchema = z.object({
  q: z.string().trim().optional(),
});

export type CreateEquipmentDto = z.infer<typeof CreateEquipmentSchema>;
export type UpdateEquipmentDto = z.infer<typeof UpdateEquipmentSchema>;
export type EquipmentQueryDto = z.infer<typeof EquipmentQuerySchema>;
export type SearchEquipmentsDto = z.infer<typeof SearchEquipmentsSchema>;
export const QueryEquipmentsSchema = EquipmentQuerySchema;
export type QueryEquipmentsDto = EquipmentQueryDto;