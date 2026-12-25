import 'dotenv/config';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';
import { PrismaClient } from '../src/generated/equipments/client.js';

const url = new URL(process.env.EQUIPMENTS_DATABASE_URL!);
const adapter = new PrismaMariaDb({
  host: url.hostname,
  port: Number(url.port || 3306),
  user: decodeURIComponent(url.username),
  password: decodeURIComponent(url.password),
  database: url.pathname.replace(/^\//, ''),
  connectionLimit: 5,
});

const prisma = new PrismaClient({ adapter });

const equipmentsSeed = [
  { id: 1, name: 'กล้อง DSLR Canon EOS 90D', category: 'camera', pricePerDay: '450.00', stock: 3 },
  { id: 2, name: 'เลนส์ 50mm f/1.8', category: 'lens', pricePerDay: '150.00', stock: 5 },
  { id: 3, name: 'ขาตั้งกล้อง Manfrotto', category: 'tripod', pricePerDay: '100.00', stock: 4 },
  { id: 4, name: 'ไมค์ไร้สาย DJI Mic 2', category: 'audio', pricePerDay: '250.00', stock: 2 },
  { id: 5, name: 'ไฟ LED Godox SL60W', category: 'lighting', pricePerDay: '200.00', stock: 4 },
  { id: 6, name: 'Gimbal DJI RS 3', category: 'stabilizer', pricePerDay: '300.00', stock: 2 },
  { id: 7, name: 'จอมอนิเตอร์ Atomos Ninja V', category: 'monitor', pricePerDay: '350.00', stock: 1 },
  { id: 8, name: 'เครื่องบันทึกเสียง Zoom H6', category: 'audio', pricePerDay: '180.00', stock: 3 },
  { id: 9, name: 'โดรน DJI Mini 4 Pro', category: 'drone', pricePerDay: '600.00', stock: 1 },
  { id: 10, name: 'แบตเตอรี่ V-Mount 99Wh', category: 'power', pricePerDay: '120.00', stock: 6 },
];

async function main() {
  await prisma.$transaction(
    equipmentsSeed.map((item) =>
      prisma.equipment.upsert({
        where: { id: item.id },
        update: {
          name: item.name,
          category: item.category,
          pricePerDay: item.pricePerDay,
          stock: item.stock,
        },
        create: item,
      }),
    ),
  );
  console.log('Seeded 10 equipments successfully.');
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });